"use client";

import { useState } from "react";
import {
  X,
  Download,
  Calendar,
  HardDrive,
  FileText,
  Tag,
  Star,
  ExternalLink,
  ShieldCheck,
  Send,
} from "lucide-react";
import { FileMetadata } from "@/lib/types";
import { formatBytes, getCategoryBadgeColor } from "@/lib/fileCategories";

interface FilePreviewModalProps {
  file: FileMetadata | null;
  onClose: () => void;
  onToggleFavorite?: (id: string, current: boolean) => void;
}

export default function FilePreviewModal({
  file,
  onClose,
  onToggleFavorite,
}: FilePreviewModalProps) {
  if (!file) return null;

  const downloadUrl = `/api/files/${file.id}/download`;
  const inlineUrl = `${downloadUrl}?inline=true`;
  const badgeColors = getCategoryBadgeColor(file.category);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-3xl bg-[#121214] border border-[#222226] rounded-[14px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#222226] flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-[5px] border ${badgeColors.bg} ${badgeColors.text} ${badgeColors.border} font-mono`}
            >
              {file.category}
            </span>
            <h2 className="text-sm font-medium text-[#f2f0ee] truncate max-w-md">
              {file.displayFilename}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {onToggleFavorite && (
              <button
                onClick={() => onToggleFavorite(file.id, file.isFavorite)}
                className={`p-2 rounded-full border border-[#222226] transition ${
                  file.isFavorite
                    ? "text-[#ff4d1c] bg-[#1b1b1f] border-[#7a2a15]"
                    : "text-[#7d7d85] hover:text-[#f2f0ee] hover:bg-[#1b1b1f]"
                }`}
                title={file.isFavorite ? "Favorited" : "Add to favorites"}
              >
                <Star
                  className={`w-4 h-4 ${file.isFavorite ? "fill-[#ff4d1c]" : ""}`}
                />
              </button>
            )}
            <a
              href={downloadUrl}
              download={file.originalFilename}
              className="flex items-center justify-center gap-1.5 bg-[#ff4d1c] hover:bg-[#ff6a3d] text-white font-medium text-xs px-4 py-2 rounded-full transition min-h-[40px]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
            <button
              onClick={onClose}
              className="p-2 rounded-full text-[#7d7d85] hover:text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Preview Area */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col items-center justify-center min-h-[250px] bg-[#0a0a0b]">
          {file.category === "IMAGE" ? (
            <div className="max-h-[50vh] flex items-center justify-center overflow-hidden rounded-xl">
              <img
                src={inlineUrl}
                alt={file.displayFilename}
                className="max-h-[50vh] object-contain rounded-xl shadow-lg border border-[#222226]"
              />
            </div>
          ) : file.category === "AUDIO" ? (
            <div className="w-full max-w-md p-6 rounded-[14px] bg-[#121214] border border-[#222226] text-center">
              <div className="w-16 h-16 rounded-full bg-[#1b1b1f] border border-[#222226] text-[#ff4d1c] flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8" />
              </div>
              <h4 className="text-sm font-medium text-[#f2f0ee] mb-4">
                {file.displayFilename}
              </h4>
              <audio controls className="w-full" src={inlineUrl}>
                Your browser does not support audio playback.
              </audio>
            </div>
          ) : file.category === "VIDEO" ? (
            <div className="w-full max-h-[50vh] flex items-center justify-center">
              <video
                controls
                className="max-h-[50vh] w-full rounded-xl shadow-lg border border-[#222226]"
                src={inlineUrl}
              >
                Your browser does not support video playback.
              </video>
            </div>
          ) : (
            <div className="text-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-[#121214] border border-[#222226] text-[#ff4d1c] flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8" />
              </div>
              <h3 className="text-base font-medium text-[#f2f0ee] mb-1">
                {file.displayFilename}
              </h3>
              <p className="text-xs text-[#7d7d85] mb-6 font-mono">
                Streamed directly from your private Telegram Saved Messages
              </p>
              <a
                href={downloadUrl}
                download={file.originalFilename}
                className="inline-flex items-center justify-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] disabled:opacity-50 text-white font-medium text-xs px-6 py-3 rounded-full transition min-h-[44px]"
              >
                <Download className="w-4 h-4" />
                Download Document ({formatBytes(file.fileSizeBytes)})
              </a>
            </div>
          )}
        </div>

        {/* File Metadata Details Footer */}
        <div className="p-5 border-t border-[#222226] bg-[#0e0e10] text-xs">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
            <div>
              <span className="text-[10px] text-[#7d7d85] block uppercase font-medium">
                File Size
              </span>
              <span className="font-medium text-[#f2f0ee]">
                {formatBytes(file.fileSizeBytes)}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#7d7d85] block uppercase font-medium">
                MIME Type
              </span>
              <span className="font-medium text-[#f2f0ee] truncate block">
                {file.mimeType}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#7d7d85] block uppercase font-medium">
                Telegram Message ID
              </span>
              <span className="font-mono text-[#ff4d1c]">
                #{file.telegramMessageId || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#7d7d85] block uppercase font-medium">
                Uploaded On
              </span>
              <span className="font-medium text-[#f2f0ee]">
                {new Date(file.uploadedAt).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#222226] flex items-center justify-between text-xs text-[#7d7d85]">
            <div className="flex items-center gap-1.5 text-[#cfcfd4]">
              <ShieldCheck className="w-4 h-4 text-[#ff4d1c]" />
              <span>Files stored in your Telegram Saved Messages</span>
            </div>
            <span className="font-mono">Owner: Authenticated User Only</span>
          </div>
        </div>
      </div>
    </div>
  );
}
