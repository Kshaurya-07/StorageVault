import { TelegramClient, Api, sessions, client as tgClient } from "telegram";
import { ConnectionTCPObfuscated } from "telegram/network";
import { Logger, LogLevel } from "telegram/extensions/Logger";
type StringSessionInstance = InstanceType<typeof sessions.StringSession>;
const { StringSession } = sessions;
const { CustomFile } = tgClient.uploads;
import {
  ITelegramService,
  SendCodeResult,
  SignInResult,
  UploadFileResult,
  DownloadResult,
} from "./telegramService";

/**
 * Races a promise against a timer so network operations can never hang
 * forever. The underlying promise keeps running (it cannot be cancelled),
 * but the caller gets a proper error instead of an infinite hang.
 */
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)),
      ms
    );
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

/**
 * Upload bound scaled by file size: 10s per MB, minimum 90s (small files
 * fail fast instead of hanging), maximum 15 minutes (large files get room).
 */
function uploadTimeoutMs(sizeBytes: number): number {
  const scaled = Math.ceil(sizeBytes / (1024 * 1024)) * 10_000;
  return Math.min(Math.max(scaled, 90_000), 15 * 60_000);
}

/**
 * Heuristic for "the MTProto connection itself is broken" (as opposed to a
 * bad request / bad file / Telegram-side rejection). Used to decide whether
 * one reconnect + retry is worth attempting. Deliberately broad on
 * connection vocabulary — a false positive only costs one extra attempt.
 */
function isConnectionError(err: any): boolean {
  const msg = String(err?.message || err?.errorMessage || err || "").toLowerCase();
  return (
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("connect") ||
    msg.includes("disconnect") ||
    msg.includes("not connected") ||
    msg.includes("connection") ||
    msg.includes("econn") ||
    msg.includes("network") ||
    msg.includes("socket") ||
    msg.includes("closed")
  );
}

/**
 * GramJsTelegramService: Real Telegram MTProto implementation.
 * Connects to Telegram's actual MTProto servers as a user client,
 * enabling direct, end-to-end access to the user's personal Saved Messages.
 */
export class GramJsTelegramService implements ITelegramService {
  private apiId: number;
  private apiHash: string;
  // Ephemeral in-memory client instances during authentication flow.
  // Keyed by `${userId}:${phoneNumber}` so one user's flow can never
  // overwrite, observe, or steal another user's pending login.
  private static pendingClients: Map<
    string,
    { client: TelegramClient; session: StringSessionInstance; createdAt: number }
  > = new Map();

  /** Pending login clients expire after 10 minutes (abandoned flows are evicted). */
  private static readonly PENDING_TTL_MS = 10 * 60 * 1000;

  constructor(apiId: number, apiHash: string) {
    this.apiId = apiId;
    this.apiHash = apiHash;
  }

  private static pendingKey(userId: string, phoneNumber: string): string {
    return `${userId}:${phoneNumber.replace(/\s+/g, "")}`;
  }

  /** Remove one pending entry, disconnecting its client. */
  private static async evictPending(key: string): Promise<void> {
    const pending = GramJsTelegramService.pendingClients.get(key);
    if (pending) {
      GramJsTelegramService.pendingClients.delete(key);
      try {
        await pending.client.disconnect();
      } catch {
        // Best effort — the entry is gone regardless.
      }
    }
  }

  /** Drop all expired pending entries (prevents FD/memory leak from abandoned flows). */
  private static async sweepExpiredPending(): Promise<void> {
    const now = Date.now();
    for (const [key, pending] of GramJsTelegramService.pendingClients) {
      if (now - pending.createdAt > GramJsTelegramService.PENDING_TTL_MS) {
        await GramJsTelegramService.evictPending(key);
      }
    }
  }

  /** Fetch a live pending entry, evicting it if expired. Returns null when absent/expired. */
  private static async takePending(
    userId: string,
    phoneNumber: string
  ): Promise<{ client: TelegramClient; session: StringSessionInstance } | null> {
    const key = GramJsTelegramService.pendingKey(userId, phoneNumber);
    const pending = GramJsTelegramService.pendingClients.get(key);
    if (!pending) return null;
    if (Date.now() - pending.createdAt > GramJsTelegramService.PENDING_TTL_MS) {
      await GramJsTelegramService.evictPending(key);
      return null;
    }
    return pending;
  }

  private async createClient(sessionString: string = ""): Promise<{
    client: TelegramClient;
    session: StringSessionInstance;
  }> {
    const session = new StringSession(sessionString);
    const client = new TelegramClient(session, this.apiId, this.apiHash, {
      connectionRetries: 3,
      // TRANSPORT (audit 2026-12-04): use obfuscated MTProto-over-TCP.
      // The previous "useWSS: true" fix did NOT switch transports in
      // Node.js — gramjs has no WebSocket connection class in its Node
      // build (network/connection/ only ships TCP classes), and useWSS
      // only flips the port 80 -> 443 in TelegramClient.connect().
      // The client was therefore still plain ConnectionTCPFull, which
      // Render's network path drops right after connect (client connects
      // then immediately disconnects; updates loop throws TIMEOUT
      // forever). ConnectionTCPObfuscated wraps MTProto in an
      // obfuscated stream (random-looking bytes, abridged framing),
      // which is what Telegram clients use to get past DPI/firewalls
      // that interfere with plain MTProto. This is a real transport
      // change; useWSS below only selects port 443.
      connection: ConnectionTCPObfuscated,
      useWSS: true,
      // Silence GramJS' built-in logger: it defaults to INFO and writes to
      // stdout (server logs), and its internal error paths print raw error
      // objects via console.error. Neither may ever carry session material
      // into logs — the app's own routes log only sanitized error messages.
      baseLogger: new Logger(LogLevel.NONE),
    });
    // connect() can hang indefinitely on flaky networks — bound it so a
    // stalled handshake surfaces as an error instead of hanging the request.
    // Fix 9(b): if connect fails/times out, the client object is orphaned
    // (the caller never receives it) but it may have connected or be
    // mid-handshake with its updates loop running. Disconnect it so it
    // can't leak and spam TIMEOUT errors forever.
    try {
      await withTimeout(client.connect(), 30_000, "Telegram connect");
    } catch (err) {
      await client.disconnect().catch(() => {});
      throw err;
    }
    return { client, session };
  }

  async sendCode(phoneNumber: string, userId: string): Promise<SendCodeResult> {
    const cleanPhone = phoneNumber.replace(/\s+/g, "");
    if (!userId) {
      throw new Error("A user scope is required to send a Telegram code.");
    }
    await GramJsTelegramService.sweepExpiredPending();
    const { client, session } = await this.createClient("");

    try {
      const res = await client.sendCode(
        {
          apiId: this.apiId,
          apiHash: this.apiHash,
        },
        cleanPhone
      );

      // Evict any stale entry for this user+phone before storing the new one.
      const key = GramJsTelegramService.pendingKey(userId, cleanPhone);
      await GramJsTelegramService.evictPending(key);
      GramJsTelegramService.pendingClients.set(key, {
        client,
        session,
        createdAt: Date.now(),
      });

      return {
        phoneCodeHash: res.phoneCodeHash,
        isCodeViaApp: res.isCodeViaApp || false,
      };
    } catch (err: any) {
      await client.disconnect();
      throw new Error(err.message || "Failed to send Telegram confirmation code");
    }
  }

  async signIn(params: {
    phoneNumber: string;
    phoneCodeHash: string;
    phoneCode: string;
    userId: string;
  }): Promise<SignInResult> {
    const { phoneNumber, phoneCodeHash, phoneCode, userId } = params;
    const cleanPhone = phoneNumber.replace(/\s+/g, "");
    const key = GramJsTelegramService.pendingKey(userId, cleanPhone);

    let pending = await GramJsTelegramService.takePending(userId, cleanPhone);
    if (!pending) {
      // No live pending client (e.g. server restarted): start a fresh one so
      // signIn can still proceed with the code hash the user received.
      const fresh = await this.createClient("");
      GramJsTelegramService.pendingClients.set(key, {
        ...fresh,
        createdAt: Date.now(),
      });
      pending = fresh;
    }
    const { client, session } = pending;

    try {
      await client.invoke(
        new Api.auth.SignIn({
          phoneNumber: cleanPhone,
          phoneCodeHash,
          phoneCode,
        })
      );

      const me: any = await client.getMe();
      const sessionString = session.save();
      // Success: disconnect AND evict the pending client. It must not stay
      // connected — its updates loop would keep throwing TIMEOUT every
      // ~39s forever (log spam + resource leak).
      await GramJsTelegramService.evictPending(key);

      return {
        needs2FA: false,
        telegramUserId: me?.id?.toString(),
        telegramUsername: me?.username,
        telegramFirstName: me?.firstName,
        sessionString,
      };
    } catch (err: any) {
      if (
        err.message?.includes("SESSION_PASSWORD_NEEDED") ||
        err.errorMessage === "SESSION_PASSWORD_NEEDED"
      ) {
        // 2FA needed: keep the pending client — signIn2FA needs it to
        // complete the login. It is evicted there on success.
        return {
          needs2FA: true,
        };
      }
      // Fix 9(b): code was wrong/expired/consumed — the user must request
      // a new code, so this pending client will never complete sign-in.
      // Evict it now instead of letting its updates loop throw TIMEOUT
      // every ~39s until the 10-minute TTL sweep.
      await GramJsTelegramService.evictPending(key);
      throw new Error(err.message || "Telegram verification code failed");
    }
  }

  async signIn2FA(params: {
    password: string;
    phoneNumber?: string;
    userId: string;
  }): Promise<SignInResult> {
    const cleanPhone = params.phoneNumber?.replace(/\s+/g, "") || "";
    const pending = await GramJsTelegramService.takePending(params.userId, cleanPhone);
    if (!pending) {
      throw new Error(
        "No pending Telegram login session found for 2FA verification (it may have expired — please request a new code)."
      );
    }
    const { client, session } = pending;

    try {
      await client.signInWithPassword({
        apiId: this.apiId,
        apiHash: this.apiHash,
      }, {
        password: async () => params.password,
        onError: (err: any) => {
          throw err;
        },
      });

      const me: any = await client.getMe();
      const sessionString = session.save();
      await GramJsTelegramService.evictPending(
        GramJsTelegramService.pendingKey(params.userId, cleanPhone)
      );

      return {
        needs2FA: false,
        telegramUserId: me?.id?.toString(),
        telegramUsername: me?.username,
        telegramFirstName: me?.firstName,
        sessionString,
      };
    } catch (err: any) {
      // Fix 9(b): if the failure is a broken connection (not a wrong
      // password), the pending client is unusable — evict it so its
      // updates loop doesn't leak. A wrong password keeps the client so
      // the user can retry without restarting the whole login flow.
      if (isConnectionError(err)) {
        await GramJsTelegramService.evictPending(
          GramJsTelegramService.pendingKey(params.userId, cleanPhone)
        );
      }
      throw new Error(err.message || "Invalid Telegram 2FA cloud password");
    }
  }

  async uploadToSavedMessages(params: {
    sessionString: string;
    fileName: string;
    mimeType: string;
    fileBuffer?: Buffer;
    filePath?: string;
    fileSizeBytes?: number;
  }): Promise<UploadFileResult> {
    const { sessionString, fileBuffer, filePath, fileName } = params;

    const size =
      typeof params.fileSizeBytes === "number"
        ? params.fileSizeBytes
        : fileBuffer?.length;
    if (size === undefined || size < 0) {
      throw new Error("Upload requires fileBuffer or filePath with fileSizeBytes.");
    }

    // Fix 9(c): diagnostic stage logging. Filename + size only — never
    // session strings, file contents, or other sensitive values.
    const logPrefix = `[upload ${fileName} (${size} bytes)]`;

    const sendOnce = async (c: TelegramClient) => {
      // Fresh descriptor per attempt: a failed send may have partially
      // consumed the previous one.
      const customFile = new CustomFile(fileName, size, filePath ?? "", fileBuffer);
      const started = Date.now();
      console.log(`${logPrefix} sendFile starting`);
      const res: any = await withTimeout(
        c.sendFile("me", {
          file: customFile,
          caption: `StorageVault: ${fileName}`,
          forceDocument: true,
          // Parallel upload workers: each worker uploads file parts over
          // its own connection. workers: 1 uploads parts one-by-one
          // (slow — a 17MB file took minutes); 4 parallel workers
          // saturates the link and cuts upload time several-fold.
          workers: 4,
        }),
        uploadTimeoutMs(size),
        "Telegram upload"
      );
      console.log(`${logPrefix} sendFile done in ${Date.now() - started}ms`);
      return res;
    };

    // Fix 9(d): connect, then VERIFY the client reports connected.
    // createClient's connect() can resolve while the client is in fact
    // disconnected (flaky transport — the exact failure in the live
    // logs). One fresh client before giving up, never a loop.
    const connectVerified = async (): Promise<TelegramClient> => {
      console.log(`${logPrefix} Telegram connect starting`);
      const c = (await this.createClient(sessionString)).client;
      console.log(`${logPrefix} Telegram connect done (connected=${c.connected})`);
      if (!c.connected) {
        console.log(`${logPrefix} client not connected after connect — reconnecting once`);
        await c.disconnect().catch(() => {});
        const c2 = (await this.createClient(sessionString)).client;
        console.log(`${logPrefix} reconnect done (connected=${c2.connected})`);
        // BUG FIX: the old code returned c2 without checking it. If the
        // reconnect also failed, sendFile ran on a dead client and hung
        // inside GramJS' internal retry loop. Fail loudly instead.
        if (!c2.connected) {
          await c2.disconnect().catch(() => {});
          throw new Error(
            "Telegram client failed to connect after reconnect — the MTProto connection could not be established."
          );
        }
        return c2;
      }
      return c;
    };

    // One attempt = connect + send + disconnect. Each attempt owns and
    // cleans up its own client, so no client can leak.
    const attempt = async (): Promise<any> => {
      const c = await connectVerified();
      try {
        return await sendOnce(c);
      } finally {
        await c.disconnect().catch(() => {});
      }
    };

    let result: any;
    try {
      result = await attempt();
    } catch (err: any) {
      // Fix 9(d): ONE reconnect on connection errors only. The first
      // client may have died mid-upload (the exact failure in the live
      // logs); a fresh client gets one more chance. Non-connection
      // errors (bad file, Telegram rejection) are not retried.
      if (!isConnectionError(err)) {
        console.log(
          `${logPrefix} upload failed: ${err instanceof Error ? err.message : "unknown error"}`
        );
        throw new Error(`Telegram upload failed: ${err.message}`);
      }
      console.log(
        `${logPrefix} sendFile connection error (${err instanceof Error ? err.message : "unknown error"}) — reconnecting once`
      );
      try {
        result = await attempt();
      } catch (err2: any) {
        console.log(
          `${logPrefix} upload failed after reconnect: ${err2 instanceof Error ? err2.message : "unknown error"}`
        );
        throw new Error(`Telegram upload failed: ${err2.message}`);
      }
    }

    console.log(`${logPrefix} upload complete`);
    return {
      telegramMessageId: result.id,
      telegramFileReference: result.media?.document?.id?.toString(),
      fileSizeBytes: size,
    };
  }

  async downloadFromSavedMessages(params: {
    sessionString: string;
    messageId: number;
  }): Promise<DownloadResult> {
    const { sessionString, messageId } = params;
    const { client } = await this.createClient(sessionString);

    try {
      const messages: any = await client.getMessages("me", {
        ids: [messageId],
      });

      if (!messages || messages.length === 0 || !messages[0]?.media) {
        throw new Error(`Message ${messageId} not found in Saved Messages or has no media`);
      }

      const media = messages[0].media;
      const buffer = (await client.downloadMedia(media, {})) as Buffer;

      await client.disconnect();

      return {
        buffer,
        size: buffer.length,
        mimeType: media.document?.mimeType,
      };
    } catch (err: any) {
      await client.disconnect();
      throw new Error(`Telegram download failed: ${err.message}`);
    }
  }

  /**
   * Streaming download via gramjs `iterDownload`: yields the file in ~1MB
   * pieces without ever holding the whole file in RAM. The MTProto client is
   * disconnected when the iterator is exhausted or abandoned (try/finally on
   * the async generator).
   */
  async downloadStreamFromSavedMessages(params: {
    sessionString: string;
    messageId: number;
  }): Promise<AsyncIterable<Buffer>> {
    const { sessionString, messageId } = params;
    const { client } = await this.createClient(sessionString);

    let messages: any;
    try {
      messages = await client.getMessages("me", { ids: [messageId] });
    } catch (err: any) {
      await client.disconnect().catch(() => {});
      throw new Error(`Telegram download failed: ${err.message}`);
    }
    if (!messages || messages.length === 0 || !messages[0]?.media) {
      await client.disconnect().catch(() => {});
      throw new Error(`Message ${messageId} not found in Saved Messages or has no media`);
    }
    let media: any = messages[0].media;
    // Unwrap MessageMediaDocument -> Document (same as gramjs internals).
    const doc = media.document ? media.document : media;
    if (!doc || !doc.id || !doc.accessHash) {
      await client.disconnect().catch(() => {});
      throw new Error(`Message ${messageId} has no downloadable document`);
    }
    // Full-file location (empty thumbSize = the file itself, not a thumbnail),
    // mirroring gramjs' own _downloadDocument construction.
    const location = new Api.InputDocumentFileLocation({
      id: doc.id,
      accessHash: doc.accessHash,
      fileReference: doc.fileReference,
      thumbSize: "",
    });
    const fileSize = typeof doc.size === "bigint" ? doc.size : BigInt(doc.size || 0);

    async function* gen(): AsyncGenerator<Buffer> {
      try {
        for await (const chunk of client.iterDownload({
          file: location,
          fileSize,
          requestSize: 1024 * 1024, // 1MB pieces, matching gramjs' own default
        })) {
          yield Buffer.from(chunk as Buffer);
        }
      } finally {
        await client.disconnect().catch(() => {});
      }
    }
    return gen();
  }

  async deleteFromSavedMessages(params: {
    sessionString: string;
    messageId: number;
  }): Promise<boolean> {
    const { sessionString, messageId } = params;
    const { client } = await this.createClient(sessionString);

    try {
      await client.deleteMessages("me", [messageId], { revoke: true });
      await client.disconnect();
      return true;
    } catch (err: any) {
      await client.disconnect();
      throw new Error(`Telegram delete failed: ${err.message}`);
    }
  }

  async verifySession(sessionString: string): Promise<{
    valid: boolean;
    telegramUserId?: string;
    username?: string;
    firstName?: string;
  }> {
    // Fix 9(b): disconnect in a finally — the old code returned
    // {valid:false} on a getMe failure WITHOUT disconnecting, orphaning
    // the client (not in pendingClients, so no TTL sweep ever cleans it
    // up). Its updates loop then throws TIMEOUT forever.
    const { client } = await this.createClient(sessionString);
    try {
      const me: any = await client.getMe();
      return {
        valid: true,
        telegramUserId: me?.id?.toString(),
        username: me?.username,
        firstName: me?.firstName,
      };
    } catch {
      return { valid: false };
    } finally {
      await client.disconnect().catch(() => {});
    }
  }

  /**
   * Server-side session revocation: terminates the MTProto authorization on
   * Telegram's servers so a stolen session string stops working.
   */
  async revokeSession(sessionString: string): Promise<void> {
    const { client } = await this.createClient(sessionString);
    try {
      await client.invoke(new Api.auth.LogOut());
    } finally {
      try {
        await client.disconnect();
      } catch {
        // Best effort.
      }
    }
  }
}
