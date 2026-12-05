import { createHash } from "crypto";
import { translateSearchQuery } from "../src/lib/ai/translateQuery";
import { cacheGet, cacheSet } from "@/lib/redis";

jest.mock("@/lib/redis", () => ({
  cacheGet: jest.fn(),
  cacheSet: jest.fn(),
}));

const mockedCacheGet = jest.mocked(cacheGet);
const mockedCacheSet = jest.mocked(cacheSet);

const QUERY = "mere pdf dikhao"; // Hinglish → needs translation
const EXPECTED_KEY =
  "storagevault:cache:translate:" +
  createHash("sha256").update(QUERY).digest("hex");

function mockGeminiReply(text: string) {
  (global.fetch as jest.Mock).mockResolvedValue({
    ok: true,
    json: async () => ({
      candidates: [{ content: { parts: [{ text }] } }],
    }),
  });
}

describe("translateSearchQuery Redis cache", () => {
  const OLD_KEY = process.env.GEMINI_API_KEY;

  beforeAll(() => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
  });

  afterAll(() => {
    if (OLD_KEY === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = OLD_KEY;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  it("cache hit returns the cached translation without calling Gemini", async () => {
    mockedCacheGet.mockResolvedValue(
      JSON.stringify({ translated: "show my pdfs", detectedLanguage: "Hinglish" })
    );

    const result = await translateSearchQuery(QUERY);

    expect(result).toEqual({ translated: "show my pdfs", detectedLanguage: "Hinglish" });
    expect(mockedCacheGet).toHaveBeenCalledWith(EXPECTED_KEY);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(mockedCacheSet).not.toHaveBeenCalled();
  });

  it("cache miss translates via Gemini and stores the result for 24h", async () => {
    mockedCacheGet.mockResolvedValue(null);
    mockGeminiReply("show my pdfs");

    const result = await translateSearchQuery(QUERY);

    expect(result).toEqual({ translated: "show my pdfs", detectedLanguage: "Hinglish" });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(mockedCacheSet).toHaveBeenCalledWith(
      EXPECTED_KEY,
      JSON.stringify({ translated: "show my pdfs", detectedLanguage: "Hinglish" }),
      86_400
    );
  });

  it("cache key is case-insensitive: casing variants share one entry", async () => {
    mockedCacheGet.mockResolvedValue(null);
    mockGeminiReply("show my pdfs");

    await translateSearchQuery("Mere PDF Dikhao");

    expect(mockedCacheGet).toHaveBeenCalledWith(EXPECTED_KEY);
    expect(mockedCacheSet).toHaveBeenCalledWith(
      EXPECTED_KEY,
      expect.any(String),
      86_400
    );
  });

  it("English queries touch neither the cache nor Gemini", async () => {
    const result = await translateSearchQuery("show my pdfs");

    expect(result).toBeNull();
    expect(mockedCacheGet).not.toHaveBeenCalled();
    expect(mockedCacheSet).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("a corrupt cache entry falls through to Gemini", async () => {
    mockedCacheGet.mockResolvedValue("not-json{{{");
    mockGeminiReply("show my pdfs");

    const result = await translateSearchQuery(QUERY);

    expect(result).toEqual({ translated: "show my pdfs", detectedLanguage: "Hinglish" });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(mockedCacheSet).toHaveBeenCalledWith(
      EXPECTED_KEY,
      expect.any(String),
      86_400
    );
  });

  it("a failed Gemini call is not cached and still falls back to null", async () => {
    mockedCacheGet.mockResolvedValue(null);
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false, json: async () => ({}) });

    const result = await translateSearchQuery(QUERY);

    expect(result).toBeNull();
    expect(mockedCacheSet).not.toHaveBeenCalled();
  });
});
