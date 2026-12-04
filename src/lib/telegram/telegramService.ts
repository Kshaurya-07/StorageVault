export interface SendCodeResult {
  phoneCodeHash: string;
  isCodeViaApp: boolean;
}

export interface SignInResult {
  needs2FA?: boolean;
  telegramUserId?: string;
  telegramUsername?: string;
  telegramFirstName?: string;
  sessionString?: string;
}

export interface UploadFileResult {
  telegramMessageId: number;
  telegramFileReference?: string;
  fileSizeBytes: number;
}

export interface DownloadResult {
  buffer: Buffer;
  mimeType?: string;
  size?: number;
}

export interface ITelegramService {
  /**
   * Sends a Telegram login code. `userId` scopes the pending MTProto client so
   * one user's flow can never overwrite or observe another's.
   */
  sendCode(phoneNumber: string, userId: string): Promise<SendCodeResult>;
  signIn(params: {
    phoneNumber: string;
    phoneCodeHash: string;
    phoneCode: string;
    userId: string;
  }): Promise<SignInResult>;
  signIn2FA(params: {
    password: string;
    phoneNumber?: string;
    phoneCodeHash?: string;
    userId: string;
  }): Promise<SignInResult>;
  uploadToSavedMessages(params: {
    sessionString: string;
    fileName: string;
    mimeType: string;
    /**
     * Small files can be passed in-memory (kept for backwards compatibility
     * and tests). Large files SHOULD be passed via `filePath` so the upload
     * streams from disk instead of being fully buffered in RAM.
     * At least one of `fileBuffer` / `filePath` is required.
     */
    fileBuffer?: Buffer;
    /** Absolute path of a temp file holding the upload bytes. */
    filePath?: string;
    /**
     * Exact byte count. Required when `filePath` is used (the service cannot
     * know the size otherwise); falls back to `fileBuffer.length` when omitted.
     */
    fileSizeBytes?: number;
  }): Promise<UploadFileResult>;
  downloadFromSavedMessages(params: {
    sessionString: string;
    messageId: number;
  }): Promise<DownloadResult>;
  /**
   * Streams a Saved Messages file as an async iterable of Buffer chunks.
   * Nothing is buffered: used for chunked-file download reassembly where a
   * whole file may be tens of GB. The caller must fully consume (or break
   * out of) the iterator so the implementation can release its connection.
   */
  downloadStreamFromSavedMessages(params: {
    sessionString: string;
    messageId: number;
  }): Promise<AsyncIterable<Buffer>>;
  deleteFromSavedMessages(params: {
    sessionString: string;
    messageId: number;
  }): Promise<boolean>;
  verifySession(sessionString: string): Promise<{
    valid: boolean;
    telegramUserId?: string;
    username?: string;
    firstName?: string;
  }>;
  /**
   * Best-effort server-side session revocation (Telegram auth.logOut).
   * Optional so mocks/tests can omit or no-op it.
   */
  revokeSession?(sessionString: string): Promise<void>;
}

/**
 * Returns the configured TelegramService implementation.
 * Defaults to MockTelegramService when TELEGRAM_MODE is "mock" or when API credentials are unset.
 */
export async function getTelegramService(): Promise<ITelegramService> {
  const mode = process.env.TELEGRAM_MODE?.toLowerCase();
  const apiId = process.env.TELEGRAM_API_ID;
  const apiHash = process.env.TELEGRAM_API_HASH;

  if (mode === "real" && apiId && apiHash && apiHash !== "your_telegram_api_hash_here") {
    const { GramJsTelegramService } = await import("./gramjsClient");
    return new GramJsTelegramService(parseInt(apiId, 10), apiHash);
  }

  // Fallback / default to high-fidelity Mock service.
  // WARN LOUDLY when the operator asked for "real" but the credentials are
  // missing/invalid: silently uploading into the mock would look like
  // success while nothing reaches Telegram. This is a config error, not
  // a mode — surface it in the logs so it can never hide.
  if (mode === "real") {
    console.warn(
      "[telegram] TELEGRAM_MODE=real but TELEGRAM_API_ID/HASH are missing or placeholder — falling back to MockTelegramService. Uploads will NOT reach Telegram."
    );
  }
  const { MockTelegramService } = await import("./mockTelegramService");
  return MockTelegramService.getInstance();
}
