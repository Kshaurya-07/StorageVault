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
 * - TELEGRAM_MODE=real + valid API credentials -> GramJsTelegramService.
 * - TELEGRAM_MODE=real + missing/placeholder/invalid credentials -> THROWS.
 *   Falling back to the in-memory mock here used to make the site look
 *   healthy while nothing reached Telegram; a misconfigured production
 *   must fail its Telegram operations loudly instead. The throw happens
 *   inside this factory, which every caller awaits per request (no
 *   module-scope call exists), so app boot and unrelated routes
 *   (health, status, auth) are unaffected.
 * - Anything else (mode "mock", unset, or any other value) -> the
 *   high-fidelity MockTelegramService, for dev/test.
 */
export async function getTelegramService(): Promise<ITelegramService> {
  const mode = process.env.TELEGRAM_MODE?.toLowerCase();
  const apiId = process.env.TELEGRAM_API_ID;
  const apiHash = process.env.TELEGRAM_API_HASH;
  // Strict digits-only check: parseInt("123abc") silently returns 123, so a
  // malformed ID would pass validation and fail later inside GramJS instead
  // of producing the clear config error below.
  const apiIdNumber = apiId && /^\d+$/.test(apiId) ? parseInt(apiId, 10) : NaN;

  if (
    mode === "real" &&
    apiId &&
    apiHash &&
    apiHash !== "your_telegram_api_hash_here" &&
    Number.isInteger(apiIdNumber) &&
    apiIdNumber > 0
  ) {
    const { GramJsTelegramService } = await import("./gramjsClient");
    return new GramJsTelegramService(apiIdNumber, apiHash);
  }

  // Fail loudly when the operator asked for "real" but the credentials
  // are missing, placeholder, or not a valid API id: silently uploading
  // into the mock would look like success while nothing reaches
  // Telegram. This is a config error, not a mode — surface it in the
  // logs AND throw, so the Telegram operation fails instead of
  // pretending to succeed. Callers already await this factory inside
  // their own try/catch, so the throw becomes their generic error
  // response (and disconnect/delete keep working: they catch it in an
  // inner try/catch and continue locally).
  if (mode === "real") {
    const message =
      "TELEGRAM_MODE=real but TELEGRAM_API_ID/TELEGRAM_API_HASH are missing, placeholder, or invalid — refusing to fall back to MockTelegramService. Set real Telegram API credentials, or TELEGRAM_MODE=mock for local testing.";
    console.error(`[telegram] ${message}`);
    throw new Error(message);
  }

  // Default / mock: high-fidelity Mock service.
  const { MockTelegramService } = await import("./mockTelegramService");
  return MockTelegramService.getInstance();
}
