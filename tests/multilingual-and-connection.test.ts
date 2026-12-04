import {
  isTelegramConnected,
  hasPendingVerification,
} from "../src/lib/telegram/connectionStatus";
import { toE164, DEFAULT_COUNTRY } from "../src/lib/countryDialCodes";
import { parseNaturalLanguageQuery } from "../src/lib/ai/queryParser";

describe("Telegram connection status helper", () => {
  it("CONNECTED with a stored session is connected", () => {
    expect(
      isTelegramConnected({
        connectionStatus: "CONNECTED",
        encryptedSessionReference: "enc-session",
      })
    ).toBe(true);
  });

  it("a stored session stays connected while a re-link code is pending", () => {
    // Root cause of the dashboard showing "Not Linked": requesting a new
    // code used to flip CONNECTED back to PENDING_CODE. The session is
    // still usable, so the account must still read as connected.
    expect(
      isTelegramConnected({
        connectionStatus: "PENDING_CODE",
        encryptedSessionReference: "enc-session",
      })
    ).toBe(true);
  });

  it("DISCONNECTED is never connected, even with a leftover session", () => {
    expect(
      isTelegramConnected({
        connectionStatus: "DISCONNECTED",
        encryptedSessionReference: "enc-session",
      })
    ).toBe(false);
  });

  it("no record / no session is not connected", () => {
    expect(isTelegramConnected(null)).toBe(false);
    expect(isTelegramConnected(undefined)).toBe(false);
    expect(
      isTelegramConnected({
        connectionStatus: "CONNECTED",
        encryptedSessionReference: null,
      })
    ).toBe(false);
    expect(
      isTelegramConnected({
        connectionStatus: "PENDING_2FA",
        encryptedSessionReference: null,
      })
    ).toBe(false);
  });

  it("pending verification is true only for a live code hash", () => {
    expect(
      hasPendingVerification({
        phoneCodeHash: "hash",
        codeExpiresAt: new Date(Date.now() + 60_000),
      })
    ).toBe(true);
    expect(
      hasPendingVerification({
        phoneCodeHash: "hash",
        codeExpiresAt: new Date(Date.now() - 60_000),
      })
    ).toBe(false);
    expect(
      hasPendingVerification({ phoneCodeHash: null, codeExpiresAt: null })
    ).toBe(false);
  });
});

describe("Country dial codes / E.164", () => {
  it("defaults to India +91", () => {
    expect(DEFAULT_COUNTRY.iso).toBe("IN");
    expect(DEFAULT_COUNTRY.dial).toBe("91");
  });

  it("builds E.164, stripping trunk zeros and a doubled dial code", () => {
    expect(toE164("91", "9876543210")).toBe("+919876543210");
    expect(toE164("91", "09876543210")).toBe("+919876543210");
    expect(toE164("91", "919876543210")).toBe("+919876543210");
    expect(toE164("1", "415 555 2671")).toBe("+14155552671");
  });
});

describe("Multilingual search parsing", () => {
  it("parses the translated English query for filters", () => {
    // e.g. Hindi "50MB se bade pdf dikhao" -> "Show PDFs larger than 50 MB"
    const res = parseNaturalLanguageQuery("Show PDFs larger than 50 MB");
    expect(res.categories).toContain("DOCUMENT");
    expect(res.exactExtensions).toContain("pdf");
    expect(res.minSizeBytes).toBe(50 * 1024 * 1024);
  });

  it("keeps original-language keywords usable for filename matching", () => {
    const res = parseNaturalLanguageQuery("meri java notes");
    expect(res.keywords).toContain("java");
    expect(res.keywords).toContain("notes");
  });
});
