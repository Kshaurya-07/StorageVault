import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { executeAiSearch } from "@/lib/ai/aiSearchEngine";
import { translateSearchQuery } from "@/lib/ai/translateQuery";
import { checkRateLimit, rateLimitedResponse } from "@/lib/rateLimit";

/**
 * POST /api/ai/search
 * Privacy-First AI Search Engine for StorageVault.
 * Natural language queries e.g.:
 * - "Find my Java notes"
 * - "Show PDFs uploaded last week"
 * - "Show videos larger than 100 MB"
 * - "Find my Navratri posters"
 * Queries in any language (Hindi, Hinglish, Tamil, …) are translated to
 * English first (Gemini, server-side, best-effort) so the same files are
 * found — if translation is unavailable the raw query is searched as-is.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limit: 60 searches/10 min per user. Each search can trigger a
    // Google Gemini translation call plus DB queries, so the bucket is
    // tighter than plain reads — 6/min sustained is far above
    // interactive use while capping API-cost abuse.
    const searchLimit = await checkRateLimit(
      `ai:search:user:${session.userId}`,
      60,
      10 * 60 * 1000
    );
    if (!searchLimit.allowed) return rateLimitedResponse(searchLimit.retryAfterMs);

    const { query } = await req.json();
    if (!query || typeof query !== "string") {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    // Multilingual: translate non-English queries to English first.
    // Null when the query is already English or translation failed —
    // the engine then searches the raw query unchanged.
    let translation: { translated: string; detectedLanguage: string } | null = null;
    try {
      translation = await translateSearchQuery(query);
    } catch {
      translation = null;
    }

    const result = await executeAiSearch({
      userId: session.userId,
      query,
      translatedQuery: translation?.translated ?? null,
      detectedLanguage: translation?.detectedLanguage ?? null,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("AI search error:", error);
    return NextResponse.json({ error: "Failed to perform AI search" }, { status: 500 });
  }
}
