"use client";

import { useState, useRef } from "react";
import {
  X,
  UploadCloud,
  File as FileIcon,
  CheckCircle,
  AlertCircle,
  Loader2,
  Tag,
  Send,
  RotateCcw,
  Ban,
  Layers,
  Minimize2,
} from "lucide-react";
import { formatBytes } from "@/lib/fileCategories";
import Link from "next/link";
import { useUploadQueue } from "./UploadQueueContext";

/**
 * Upload dialog — now a thin UI over the app-level UploadQueueProvider.
 * Closing/minimizing NEVER cancels uploads: they keep running in the
 * background and stay visible via the floating progress pill.
 */
export default function FileUploadModal() {
  const {
    isModalOpen,
    closeModal,
    items,
    tags,
    setTags,
    addFiles,
    startAll,
    cancelItem,
    retryItem,
    removeItem,
    clearFinished,
    activeCount,
    doneCount,
    telegramNotConnected,
    interrupted,
  } = useUploadQueue();

  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isModalOpen) return null;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  };

  const finishedCount = items.filter(
    (it) => it.status === "done" || it.status === "cancelled" || it.status === "error"
  ).length;

  // Files waiting to be started. The Start button must be enabled exactly
  // when there is something to start — the old condition disabled it
  // whenever ANY item was "queued" (activeCount includes queued), so a
  // freshly added file could never be started from this button.
  const hasStartable = items.some(
    (it) => it.status === "queued" || it.status === "error"
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-xl bg-[#121214] border border-[#222226] rounded-[14px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#222226] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1b1b1f] border border-[#222226] flex items-center justify-center">
              <UploadCloud className="w-4 h-4 text-[#ff4d1c]" />
            </div>
            <div>
              <h2 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee]">
                Upload to Saved Messages
              </h2>
              <p className="text-xs text-[#7d7d85]">
                Streams into your personal Telegram cloud · up to 50GB per file
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {activeCount > 0 && (
              <button
                onClick={closeModal}
                title="Minimize — uploads keep running in background"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#7d7d85] hover:text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
                aria-label="Minimize"
              >
                <Minimize2 className="w-5 h-5" />
              </button>
            )}
            <button
              onClick={closeModal}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#7d7d85] hover:text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {activeCount > 0 && (
            <div className="p-3 rounded-xl bg-[#0e0e10] border border-[#222226] flex items-center gap-2.5">
              <Loader2 className="w-4 h-4 animate-spin text-[#ff4d1c] shrink-0" />
              <p className="text-xs text-[#cfcfd4]">
                You can minimize this dialog — uploads keep running in the background.
              </p>
            </div>
          )}

          {telegramNotConnected && (
            <div className="p-3.5 rounded-xl bg-[#0e0e10] border border-[#7a2a15] flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#ff4d1c] shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-medium text-[#f2f0ee]">
                  Telegram Account Not Connected
                </span>
                <p className="text-[#7d7d85] mt-0.5">
                  StorageVault uses your personal Telegram Saved Messages as storage.
                  Please link your Telegram account before uploading.
                </p>
                <Link
                  href="/connect-telegram"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#ff4d1c] hover:underline"
                >
                  <Send className="w-3.5 h-3.5" />
                  Connect Telegram Now
                </Link>
              </div>
            </div>
          )}

          {interrupted.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[#0e0e10] border border-[#222226] flex items-start gap-3">
              <Layers className="w-5 h-5 text-[#ff4d1c] shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-medium text-[#f2f0ee]">
                  {interrupted.length} interrupted upload{interrupted.length > 1 ? "s" : ""} found
                </span>
                <p className="text-[#7d7d85] mt-0.5">
                  Re-select the same file{interrupted.length > 1 ? "s" : ""} and only the missing
                  parts will re-upload — e.g.{" "}
                  <span className="text-[#f2f0ee] font-medium">
                    {interrupted[0].fileName} ({interrupted[0].uploaded}/{interrupted[0].totalChunks} parts done)
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* Drag & Drop Zone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-[12px] p-8 text-center cursor-pointer transition-all ${
              dragActive
                ? "border-[#ff4d1c] bg-[#ff4d1c]/10 scale-[1.01]"
                : "border-[#222226] hover:border-[#34343b] bg-[#0e0e10]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
            <div className="w-12 h-12 rounded-xl bg-[#17171a] border border-[#222226] mx-auto flex items-center justify-center mb-3">
              <UploadCloud className="w-6 h-6 text-[#ff4d1c]" />
            </div>
            <p className="text-xs font-medium text-[#f2f0ee]">
              Drag and drop files here, or <span className="text-[#ff4d1c] underline">browse</span>
            </p>
            <p className="text-xs text-[#7d7d85] mt-1 font-mono">
              Multiple files at once · files over 2GB are auto-split into parts
            </p>
          </div>

          {/* Optional Tags input */}
          <div>
            <label className="text-xs font-medium text-[#cfcfd4] flex items-center gap-1.5 mb-1.5">
              <Tag className="w-3.5 h-3.5 text-[#ff4d1c]" />
              Add Tags (optional, comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g. work, project-alpha, receipt, 2026"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl px-3.5 py-2 text-xs text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c]"
            />
          </div>

          {/* Upload Queue */}
          {items.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-medium text-[#7d7d85] uppercase tracking-wider font-mono flex items-center justify-between">
                <span>
                  Upload Queue ({items.length})
                  {doneCount > 0 && <span className="text-[#ff4d1c]"> · {doneCount} done</span>}
                </span>
                <div className="flex items-center gap-3">
                  <span className="normal-case font-sans">3 parallel uploads</span>
                  {finishedCount > 0 && (
                    <button
                      onClick={clearFinished}
                      className="normal-case font-sans text-[#7d7d85] hover:text-[#f2f0ee] transition"
                    >
                      Clear finished
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="p-2.5 rounded-xl bg-[#0e0e10] border border-[#222226] text-xs"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <FileIcon className="w-4 h-4 text-[#ff4d1c] shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[#f2f0ee] font-medium truncate flex items-center gap-1.5">
                            <span className="truncate">{item.file.name}</span>
                            {item.chunked && (
                              <span className="shrink-0 text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#17171a] text-[#cfcfd4] border border-[#222226]">
                                {item.totalChunks} parts
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#7d7d85] font-mono">
                            {formatBytes(item.file.size)}
                            {item.chunked && item.status === "uploading" && (
                              <span> · part {Math.min(item.doneChunks + 1, item.totalChunks)}/{item.totalChunks}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Status / actions */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.status === "uploading" && (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ff4d1c]" />
                            <span className="text-[#f2f0ee] font-mono text-xs w-10 text-right">
                              {item.progress}%
                            </span>
                            <button
                              onClick={() => cancelItem(item)}
                              title="Cancel upload"
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#7d7d85] hover:text-[#ff4d1c] hover:bg-[#1b1b1f] transition"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {item.status === "queued" && (
                          <button
                            onClick={() => removeItem(item.key)}
                            title="Remove from queue"
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#7d7d85] hover:text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        {item.status === "done" && (
                          <CheckCircle className="w-4 h-4 text-[#ff4d1c]" />
                        )}
                        {item.status === "cancelled" && (
                          <>
                            <span className="text-[#7d7d85] text-[10px] font-mono">Cancelled</span>
                            <button
                              onClick={() => retryItem(item)}
                              title="Retry upload"
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#7d7d85] hover:text-[#ff4d1c] hover:bg-[#1b1b1f] transition"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {item.status === "error" && (
                          <>
                            <span
                              className="text-[#ff7a35] text-[10px] max-w-[140px] truncate"
                              title={item.error}
                            >
                              {item.error || "Failed"}
                            </span>
                            <button
                              onClick={() => retryItem(item)}
                              title="Retry upload"
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#7d7d85] hover:text-[#ff4d1c] hover:bg-[#1b1b1f] transition"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Progress bar */}
                    {(item.status === "uploading" || item.status === "done" || item.status === "error") && (
                      <div className="mt-2 h-1.5 rounded-full bg-[#1b1b1f] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            item.status === "done"
                              ? "bg-[#ff4d1c]"
                              : item.status === "error"
                                ? "bg-[#7d7d85]"
                                : "bg-[#ff4d1c]"
                          }`}
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-[#222226] bg-[#0e0e10] flex items-center justify-between">
          <span className="text-xs text-[#7d7d85] font-mono">
            {activeCount > 0
              ? `${activeCount} uploading…`
              : items.length > 0
                ? `${items.length} file(s) in queue`
                : "No files selected"}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={closeModal}
              className="px-4 py-2 rounded-full text-xs font-medium bg-[#1b1b1f] text-[#cfcfd4] hover:bg-[#2a2a30] hover:text-[#f2f0ee] transition min-h-[40px]"
            >
              {activeCount > 0 ? "Minimize" : "Close"}
            </button>
            <button
              onClick={startAll}
              disabled={!hasStartable}
              className="flex items-center justify-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] disabled:opacity-50 text-white font-medium text-xs px-5 py-2.5 rounded-full transition min-h-[42px]"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>
                {hasStartable
                  ? "Start Upload"
                  : activeCount > 0
                    ? "Uploading…"
                    : doneCount > 0 && doneCount === items.length
                      ? "All done"
                      : "Start Upload"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
