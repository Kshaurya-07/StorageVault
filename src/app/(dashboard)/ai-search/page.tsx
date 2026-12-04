"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import FileCard from "@/components/FileCard";
import FilePreviewModal from "@/components/FilePreviewModal";
import EmptyState from "@/components/EmptyState";
import { FileGridSkeleton } from "@/components/LoadingSkeleton";
import NodeMesh3D from "@/components/3d/NodeMesh3D";
import { AiSearchResult, FileMetadata } from "@/lib/types";
import {
  Sparkles,
  Search,
  ShieldCheck,
  Tag,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

function AiSearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [result, setResult] = useState<AiSearchResult | null>(null);
  const [previewFile, setPreviewFile] = useState<FileMetadata | null>(null);

  const sampleQueries = [
    "Find my Java notes",
    "Show PDFs uploaded last week",
    "Find my Navratri posters",
    "Show videos larger than 100 MB",
    "Find my DBMS assignment",
    "Show files uploaded yesterday",
  ];

  const handleSearch = async (queryString: string) => {
    if (!queryString.trim()) return;
    setLoading(true);
    setSearchError(null);

    try {
      const res = await fetch("/api/ai/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: queryString.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        setResult(data);
      } else {
        const data = await res.json().catch(() => null);
        setSearchError(data?.error || "Search failed. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setSearchError("Could not reach the search service. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      handleSearch(initialQuery);
    }
  }, [initialQuery]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(query);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this file permanently from Telegram Saved Messages?")) {
      return;
    }
    try {
      const res = await fetch(`/api/files/${id}`, { method: "DELETE" });
      if (res.ok) {
        if (result) {
          setResult({
            ...result,
            matchedFiles: result.matchedFiles.filter((f) => f.id !== id),
          });
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleFavorite = async (id: string, current: boolean) => {
    try {
      const res = await fetch(`/api/files/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFavorite: !current }),
      });
      if (res.ok && result) {
        setResult({
          ...result,
          matchedFiles: result.matchedFiles.map((f) =>
            f.id === id ? { ...f, isFavorite: !current } : f
          ),
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      <Header title="AI File Search Assistant" />

      <main className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8">
        {/* Hero Search Box with 3D Neural Discovery Orb */}
        <div className="glass-panel p-6 sm:p-8 rounded-[14px] shadow-2xl relative overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center mb-6">
            <div className="md:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#17171a] border border-[#222226] text-[#cfcfd4] text-[11px] font-mono uppercase tracking-[0.06em]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d1c]" />
                <span>Zero-Retention Privacy-Safe AI</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-medium text-[#f2f0ee] tracking-[-0.04em]">
                Search Your StorageVault in Any Language
              </h2>
              <p className="text-xs sm:text-sm text-[#7d7d85] leading-relaxed max-w-xl">
                Query files by topic, temporal references, size range, or file categories —
                in English, Hindi, Hinglish, Tamil, or any language. The query is
                translated automatically and your files are found all the same.
                Queries are processed ephemerally into deterministic database filters and never retained.
              </p>
            </div>
            <div className="md:col-span-4 h-[160px] flex items-center justify-center">
              <NodeMesh3D isSearching={loading} className="w-full h-full" />
            </div>
          </div>

          {/* Search Input Form */}
          <form onSubmit={onSubmit} className="max-w-2xl mx-auto relative mb-5">
            <input
              type="text"
              placeholder="e.g. 'Find my Java notes' or 'मेरी Java notes दिखाओ'…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-[#0e0e10] border border-[#222226] focus:border-[#ff4d1c] rounded-full pl-5 pr-32 py-4 text-sm text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none shadow-xl transition"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] disabled:opacity-50 text-white font-medium text-xs px-5 py-2.5 rounded-full transition min-h-[42px]"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask AI</span>
                </>
              )}
            </button>
          </form>

          {/* Prompt pills */}
          <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-[#7d7d85] text-[11px] font-mono uppercase tracking-[0.06em]">
              Suggested:
            </span>
            {sampleQueries.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  handleSearch(sample);
                }}
                className="px-3 py-1.5 rounded-full bg-[#17171a] hover:bg-[#1b1b1f] text-[#cfcfd4] hover:text-[#f2f0ee] border border-[#222226] hover:border-[#ff4d1c] transition text-xs min-h-[34px]"
              >
                &quot;{sample}&quot;
              </button>
            ))}
          </div>
        </div>

        {/* Search error */}
        {searchError && (
          <div className="p-3.5 rounded-xl bg-[#121214] border border-[#7a2a15] flex items-center gap-2.5 text-xs text-[#f2f0ee]">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#ff4d1c]" />
            <span className="flex-1">{searchError}</span>
            <button
              type="button"
              onClick={() => query.trim() && handleSearch(query)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-[#1b1b1f] border border-[#222226] text-xs font-medium text-[#f2f0ee] hover:bg-[#2a2a30] transition"
            >
              Try again
            </button>
          </div>
        )}

        {/* Results Area */}
        {result && (
          <div className="space-y-6 animate-fade-in">
            {/* What the query was understood as (multilingual search) */}
            {result.translatedQuery && result.translatedQuery !== result.query && (
              <div className="p-3.5 rounded-[12px] bg-[#121214] border border-[#222226] flex items-center gap-2.5 text-xs text-[#cfcfd4]">
                <Sparkles className="w-4 h-4 shrink-0 text-[#ff4d1c]" />
                <span>
                  Searching for:{" "}
                  <span className="font-medium text-[#f2f0ee]">
                    “{result.translatedQuery}”
                  </span>
                  {result.detectedLanguage && (
                    <span className="text-[#7d7d85]">
                      {" "}
                      (translated from {result.detectedLanguage})
                    </span>
                  )}
                </span>
              </div>
            )}
            {/* Explanation & Filter Breakdown Bar */}
            <div className="p-4 rounded-[12px] bg-[#121214] border border-[#222226] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-[#f2f0ee] font-medium">
                <CheckCircle2 className="w-4 h-4 text-[#ff4d1c] shrink-0" />
                <span>{result.explanation}</span>
              </div>

              {/* Suggested Tags */}
              {result.suggestedTags && result.suggestedTags.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-[#7d7d85] flex items-center gap-1 font-mono">
                    <Tag className="w-3 h-3 text-[#ff4d1c]" /> Related:
                  </span>
                  {result.suggestedTags.map((t, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        const newQ = `Files tagged with ${t}`;
                        setQuery(newQ);
                        handleSearch(newQ);
                      }}
                      className="px-2 py-0.5 rounded-[5px] bg-[#1b1b1f] hover:border-[#ff4d1c] text-[#cfcfd4] text-[10px] font-mono border border-[#2c2c32] transition"
                    >
                      #{t}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Matched Files Grid */}
            {result.matchedFiles.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No Matching Files in Your StorageVault"
                description={`AI scanned your private files for "${result.query}" but found no matching records. Try broader keywords or different size/date constraints.`}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {result.matchedFiles.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    onPreview={(f) => setPreviewFile(f)}
                    onDelete={handleDelete}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && <FileGridSkeleton />}

        {/* Privacy Guarantee Footer Card */}
        <div className="p-4 rounded-[12px] bg-[#121214] border border-[#222226] flex items-center justify-between text-xs text-[#7d7d85]">
          <div className="flex items-center gap-2 text-[#cfcfd4]">
            <ShieldCheck className="w-4 h-4 text-[#ff4d1c]" />
            <span className="font-medium text-[#f2f0ee]">Strict AI Privacy Policy:</span>
            <span>Zero personal memory persistence. Zero model training. Owner-scoped only.</span>
          </div>
          <span className="hidden sm:inline font-mono text-[11px] text-[#7d7d85]">
            StorageVault AI Engine v1.0
          </span>
        </div>
      </main>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onToggleFavorite={handleToggleFavorite}
      />
    </>
  );
}

export default function AiSearchPage() {
  return (
    <Suspense fallback={<FileGridSkeleton />}>
      <AiSearchContent />
    </Suspense>
  );
}
