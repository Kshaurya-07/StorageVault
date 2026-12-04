/**
 * Multilingual AI search: translate the user's query to English (server-side,
 * via Gemini) so files can be found no matter what language was typed —
 * Hindi (Devanagari), Hinglish (Roman), Tamil, Bengali, and so on.
 *
 * Best-effort by design: English queries skip the API call entirely;
 * if the key is missing or every model attempt fails, the caller falls
 * back to searching the raw query. Translation never blocks search.
 */

const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
];

const TRANSLATE_TIMEOUT_MS = 8_000;

// Common Hinglish (Roman Hindi) words — an ASCII-only query containing
// these is not English and should still be translated.
const HINGLISH_MARKERS = new Set([
  "mera", "meri", "mere", "mujhe", "mujhko", "tumhara", "tumhari",
  "dikhao", "dikhaye", "dikha", "batao", "bataye", "chahiye", "karo",
  "karna", "wala", "wali", "wale", "kaise", "kya", "hai", "hain",
  "ka", "ki", "ke", "se", "mein", "main", "aur", "bhi", "jo",
  "kahan", "kab", "kitna", "kitne", "bade", "bada", "badi", "chhota",
  "chhote", "naye", "purana", "purane", "dhoondo", "dhoondho",
  "nikalo", "kholo", "sab", "saare", "kuch", "yeh", "woh", "uske",
]);

export interface TranslatedQuery {
  translated: string;
  /** Best-effort label of what the user typed, e.g. "Hindi", "Hinglish". */
  detectedLanguage: string;
}

function looksNonEnglish(query: string): { needsTranslation: boolean; language: string } {
  // Any non-Latin script (Devanagari, Tamil, Bengali, Arabic, …) → translate.
  if (/[^\u0000-\u024F\s\d.,!?;:'"()\-_/\\@#%&*+=<>[\]{}|^~`$]/.test(query)) {
    return { needsTranslation: true, language: "another language" };
  }
  // Roman-script Hinglish → translate.
  const words = query.toLowerCase().split(/[\s.,!?;:'"()\-_/]+/).filter(Boolean);
  if (words.some((w) => HINGLISH_MARKERS.has(w))) {
    return { needsTranslation: true, language: "Hinglish" };
  }
  return { needsTranslation: false, language: "English" };
}

async function geminiTranslate(
  apiKey: string,
  model: string,
  query: string
): Promise<string | null> {
  const prompt =
    "Translate this file-search query to English. Keep file-type words " +
    "(pdf, video, notes, image), numbers, dates, and size units (MB, GB, KB) " +
    "unchanged. Reply with ONLY the translated query, no explanation, no quotes.\n\n" +
    `Query: ${query}`;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0, maxOutputTokens: 120 },
        }),
        signal: AbortSignal.timeout(TRANSLATE_TIMEOUT_MS),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const text: string | undefined =
      data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    const cleaned = text.trim().replace(/^["']|["']$/g, "").trim();
    return cleaned.length > 0 ? cleaned : null;
  } catch {
    return null;
  }
}

/**
 * Translate a search query to English when it is not already English.
 * Returns null when no translation is needed or when translation is
 * unavailable (missing key / all models failed) — the caller then
 * searches the raw query unchanged.
 */
export async function translateSearchQuery(
  query: string
): Promise<TranslatedQuery | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const { needsTranslation, language } = looksNonEnglish(trimmed);
  if (!needsTranslation) return null;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  for (const model of GEMINI_MODELS) {
    const translated = await geminiTranslate(apiKey, model, trimmed);
    if (translated && translated.toLowerCase() !== trimmed.toLowerCase()) {
      return { translated, detectedLanguage: language };
    }
    // If the model returned the query unchanged, it was probably already
    // English after all — stop trying other models.
    if (translated) return null;
  }
  return null;
}
