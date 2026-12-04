/**
 * Single source of truth for "is this user's Telegram account connected?".
 *
 * A connection counts as connected when we hold a stored, encrypted
 * Telegram session AND the user has not explicitly disconnected. The raw
 * `connectionStatus` column alone is NOT enough: requesting a new login
 * code (re-linking) used to flip a live CONNECTED record back to
 * PENDING_CODE, which made the dashboard show "Not Linked" and blocked
 * uploads even though the old session was still perfectly usable. The
 * session is the truth; PENDING_CODE / PENDING_2FA only describe a
 * verification in progress.
 *
 * Every place that gates on Telegram (status endpoint, /api/auth/me,
 * upload, download, chunked uploads) must use this helper so the
 * dashboard and the upload path can never disagree.
 */
export interface TelegramConnectionLike {
  connectionStatus: string;
  encryptedSessionReference: string | null;
}

export function isTelegramConnected(
  conn: TelegramConnectionLike | null | undefined
): conn is TelegramConnectionLike {
  if (!conn) return false;
  if (conn.connectionStatus === "DISCONNECTED") return false;
  // A stored session means the account is linked. CONNECTED is the
  // normal case; PENDING_CODE means a re-link code is outstanding but
  // the previous session is still valid until the new one replaces it.
  return conn.encryptedSessionReference != null;
}

/** True when a fresh login code is outstanding (re-link in progress). */
export function hasPendingVerification(conn: {
  phoneCodeHash: string | null;
  codeExpiresAt: Date | null;
} | null | undefined): boolean {
  if (!conn?.phoneCodeHash) return false;
  if (conn.codeExpiresAt && conn.codeExpiresAt.getTime() < Date.now()) return false;
  return true;
}
