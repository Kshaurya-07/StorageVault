"use client";

import { useEffect, useState } from "react";
import Header from "./Header";
import FileCard from "./FileCard";
import FileListRow from "./FileListRow";
import FilePreviewModal from "./FilePreviewModal";
import EmptyState from "./EmptyState";
import { FileGridSkeleton, FileTableSkeleton } from "./LoadingSkeleton";
import { FileCategory, FileMetadata } from "@/lib/types";
import {
  Grid,
  List,
  ArrowUpDown,
  Search,
  Filter,
  FilePlus,
  RefreshCw,
} from "lucide-react";

import Document3DPreview from "./3d/Document3DPreview";

interface FilesViewProps {
  title: string;
  category?: FileCategory;
  isFavorite?: boolean;
  isRecent?: boolean;
}

export default function FilesView({
  title,
  category,
  isFavorite,
  isRecent,
}: FilesViewProps) {
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"uploadedAt" | "size" | "name">("uploadedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [previewFile, setPreviewFile] = useState<FileMetadata | null>(null);

  const fetchFiles = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (category) params.set("category", category);
      if (isFavorite) params.set("favorite", "true");
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
      if (isRecent) {
        params.set("limit", "24");
      } else {
        params.set("limit", "100");
      }

      const res = await fetch(`/api/files?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setFiles(data.files || []);
      } else {
        setLoadError("Could not load your files. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setLoadError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, [category, isFavorite, sortBy, sortOrder]);

  // Keep the list live: refetch when the tab regains focus and when an
  // upload settles, so new files appear without a manual refresh.
  useEffect(() => {
    const onFocus = () => fetchFiles();
    window.addEventListener("focus", onFocus);
    window.addEventListener("vault:uploads-complete", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("vault:uploads-complete", onFocus);
    };
  }, [category, isFavorite, sortBy, sortOrder, searchQuery, isRecent]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFiles();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this file permanently from Telegram Saved Messages?")) {
      return;
    }
    try {
      const res = await fetch(`/api/files/${id}`, { method: "DELETE" });
      if (res.ok) {
        setFiles((prev) => prev.filter((f) => f.id !== id));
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
      if (res.ok) {
        if (isFavorite && current) {
          setFiles((prev) => prev.filter((f) => f.id !== id));
        } else {
          setFiles((prev) =>
            prev.map((f) => (f.id === id ? { ...f, isFavorite: !current } : f))
          );
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRename = async (id: string, newName: string) => {
    try {
      const res = await fetch(`/api/files/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayFilename: newName }),
      });
      if (res.ok) {
        setFiles((prev) =>
          prev.map((f) => (f.id === id ? { ...f, displayFilename: newName } : f))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      <Header
        title={title}
        onUploadSuccess={fetchFiles}
        onSearch={(q) => {
          setSearchQuery(q);
          fetchFiles();
        }}
      />

      <main className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6">
        {/* 3D Asset Header Block */}
        <div className="glass-panel p-5 sm:p-6 rounded-[14px] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#17171a] border border-[#222226] text-[#cfcfd4] text-[11px] font-mono uppercase tracking-[0.06em]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d1c]" />
              <span>Sovereign Cloud Directory</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-medium text-[#f2f0ee] tracking-[-0.04em]">
              {title}
            </h2>
            <p className="text-xs text-[#7d7d85] max-w-md leading-relaxed">
              Encrypted files stored in personal Telegram Saved Messages, indexed into isolated metadata partitions.
            </p>
          </div>
          <div className="w-full md:w-64 h-[120px] flex items-center justify-center">
            <Document3DPreview className="w-full h-full" />
          </div>
        </div>

        {/* Controls Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-4 rounded-[12px]">
          {/* In-page search */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex-1 max-w-sm flex items-center"
          >
            <Search className="w-4 h-4 text-[#7d7d85] absolute left-3.5" />
            <input
              type="text"
              placeholder={`Search in ${title}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#0e0e10] border border-[#222226] rounded-full pl-10 pr-10 py-2.5 text-sm text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setTimeout(fetchFiles, 50);
                }}
                className="absolute right-1 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#7d7d85] hover:text-[#f2f0ee] text-sm"
              >
                ✕
              </button>
            )}
          </form>

          {/* Sort & View Mode Switches */}
          <div className="flex items-center gap-3 self-end sm:self-auto font-mono">
            {/* Sort Selector */}
            <div className="flex items-center gap-1.5 text-xs text-[#cfcfd4]">
              <ArrowUpDown className="w-4 h-4 text-[#7d7d85]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-[#0e0e10] border border-[#222226] rounded-xl px-3 py-2 text-xs text-[#f2f0ee] focus:outline-none focus:border-[#ff4d1c] min-h-[40px]"
              >
                <option value="uploadedAt">Upload Date</option>
                <option value="size">File Size</option>
                <option value="name">Name</option>
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-[#222226] bg-[#0e0e10] hover:bg-[#1b1b1f] text-[#cfcfd4] transition text-sm font-medium"
                title={`Order: ${sortOrder.toUpperCase()}`}
              >
                {sortOrder === "asc" ? "↑" : "↓"}
              </button>
            </div>

            {/* Refresh */}
            <button
              onClick={fetchFiles}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-[#222226] bg-[#0e0e10] hover:bg-[#1b1b1f] text-[#7d7d85] hover:text-[#f2f0ee] transition"
              title="Refresh files"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>

            {/* Grid / List View Toggle */}
            <div className="flex items-center bg-[#0e0e10] p-1 rounded-xl border border-[#222226]">
              <button
                onClick={() => setViewMode("grid")}
                className={`min-w-[40px] min-h-[36px] flex items-center justify-center rounded-lg transition ${
                  viewMode === "grid"
                    ? "bg-[#ff4d1c] text-white font-medium shadow"
                    : "text-[#7d7d85] hover:text-[#f2f0ee]"
                }`}
                title="Grid view"
                aria-pressed={viewMode === "grid"}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`min-w-[40px] min-h-[36px] flex items-center justify-center rounded-lg transition ${
                  viewMode === "list"
                    ? "bg-[#ff4d1c] text-white font-medium shadow"
                    : "text-[#7d7d85] hover:text-[#f2f0ee]"
                }`}
                title="List view"
                aria-pressed={viewMode === "list"}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* File Content Area */}
        {loadError && !loading && (
          <div className="p-3.5 rounded-xl bg-[#121214] border border-[#7a2a15] flex items-center gap-2.5 text-xs text-[#f2f0ee] mb-4">
            <span className="flex-1">{loadError}</span>
            <button
              type="button"
              onClick={() => fetchFiles()}
              className="shrink-0 px-3 py-1.5 rounded-full bg-[#1b1b1f] border border-[#222226] text-xs font-medium text-[#f2f0ee] hover:bg-[#2a2a30] transition"
            >
              Try again
            </button>
          </div>
        )}
        {loading ? (
          viewMode === "grid" ? (
            <FileGridSkeleton />
          ) : (
            <FileTableSkeleton />
          )
        ) : files.length === 0 ? (
          <EmptyState
            title={`No files found in ${title}`}
            description={
              searchQuery
                ? `No files match "${searchQuery}". Try clearing filters.`
                : "Upload files to start managing your personal Telegram Saved Messages storage."
            }
          />
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {files.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                onPreview={(f) => setPreviewFile(f)}
                onDelete={handleDelete}
                onToggleFavorite={handleToggleFavorite}
                onRename={handleRename}
              />
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-[12px] overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#222226] bg-[#0e0e10] font-mono text-[11px] font-medium text-[#7d7d85] uppercase tracking-[0.06em]">
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Size</th>
                    <th className="py-3 px-4">Date Uploaded</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {files.map((file) => (
                    <FileListRow
                      key={file.id}
                      file={file}
                      onPreview={(f) => setPreviewFile(f)}
                      onDelete={handleDelete}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Preview Modal */}
      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onToggleFavorite={handleToggleFavorite}
      />
    </>
  );
}
