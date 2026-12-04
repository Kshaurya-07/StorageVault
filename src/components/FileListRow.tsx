"use client";

import {
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  Archive,
  File,
  Star,
  Download,
  Trash2,
  Eye,
} from "lucide-react";
import { FileMetadata } from "@/lib/types";
import {
  formatBytes,
  getCategoryBadgeColor,
  getCategoryIconClass,
  getCategoryTileClass,
} from "@/lib/fileCategories";

interface FileListRowProps {
  file: FileMetadata;
  onPreview: (file: FileMetadata) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string, current: boolean) => void;
}

export default function FileListRow({
  file,
  onPreview,
  onDelete,
  onToggleFavorite,
}: FileListRowProps) {
  const getCategoryIcon = (category: string) => {
    const color = getCategoryIconClass(
      category as "DOCUMENT" | "IMAGE" | "VIDEO" | "AUDIO" | "ARCHIVE" | "OTHER"
    );
    switch (category) {
      case "DOCUMENT":
        return <FileText className={`w-4 h-4 ${color}`} />;
      case "IMAGE":
        return <ImageIcon className={`w-4 h-4 ${color}`} />;
      case "VIDEO":
        return <Video className={`w-4 h-4 ${color}`} />;
      case "AUDIO":
        return <Music className={`w-4 h-4 ${color}`} />;
      case "ARCHIVE":
        return <Archive className={`w-4 h-4 ${color}`} />;
      default:
        return <File className={`w-4 h-4 ${color}`} />;
    }
  };

  const badgeColors = getCategoryBadgeColor(file.category);

  return (
    <tr className="border-b border-[#222226] hover:bg-[#17171a] transition group text-xs">
      <td className="py-3 px-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg border shrink-0 ${getCategoryTileClass(file.category)}`}>
            {getCategoryIcon(file.category)}
          </div>
          <div className="min-w-0">
            <span
              onClick={() => onPreview(file)}
              className="font-medium text-[#f2f0ee] hover:text-[#ff4d1c] cursor-pointer transition block truncate max-w-xs md:max-w-md"
              title={file.displayFilename}
            >
              {file.displayFilename}
            </span>
            {file.tags && file.tags.length > 0 && (
              <div className="flex gap-1 mt-0.5">
                {file.tags.map((t, idx) => (
                  <span key={idx} className="text-[9px] text-[#7d7d85] font-mono">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </td>

      <td className="py-3 px-4">
        <span
          className={`text-[10px] font-medium px-2 py-0.5 rounded-[5px] border ${badgeColors.bg} ${badgeColors.text} ${badgeColors.border} font-mono`}
        >
          {file.category}
        </span>
      </td>

      <td className="py-3 px-4 text-[#b4b4bb] font-mono">
        {formatBytes(file.fileSizeBytes)}
      </td>

      <td className="py-3 px-4 text-[#7d7d85] font-mono">
        {new Date(file.uploadedAt).toLocaleDateString()}
      </td>

      <td className="py-3 px-4 text-right">
        <div className="flex items-center justify-end gap-1.5 opacity-80 group-hover:opacity-100">
          <button
            onClick={() => onToggleFavorite(file.id, file.isFavorite)}
            className={`p-1.5 rounded-lg transition ${
              file.isFavorite ? "text-[#ff4d1c]" : "text-[#7d7d85] hover:text-[#f2f0ee]"
            }`}
            title="Favorite"
          >
            <Star className={`w-3.5 h-3.5 ${file.isFavorite ? "fill-[#ff4d1c]" : ""}`} />
          </button>

          <button
            onClick={() => onPreview(file)}
            className="p-1.5 rounded-lg text-[#7d7d85] hover:text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
            title="Preview"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          <a
            href={`/api/files/${file.id}/download`}
            download={file.displayFilename}
            className="p-1.5 rounded-lg text-[#7d7d85] hover:text-[#ff4d1c] hover:bg-[#1b1b1f] transition"
            title="Download"
          >
            <Download className="w-3.5 h-3.5" />
          </a>

          <button
            onClick={() => onDelete(file.id)}
            className="p-1.5 rounded-lg text-[#7d7d85] hover:text-[#ff4d1c] hover:bg-[#1b1b1f] transition"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
}
