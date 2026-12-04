"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import DataPillar3D from "@/components/3d/DataPillar3D";
import { StorageAnalyticsData } from "@/lib/types";
import { formatBytes } from "@/lib/fileCategories";
import {
  BarChart3,
  HardDrive,
  FolderOpen,
  Clock,
  TrendingUp,
  AlertCircle,
  Download,
} from "lucide-react";

export default function AnalyticsPage() {
  const [data, setData] = useState<StorageAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d) setData(d);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <>
        <Header title="StorageVault Analytics" />
        <main className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6">
          <div className="h-40 rounded-[14px] bg-[#121214] border border-[#222226] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 rounded-[14px] bg-[#121214] border border-[#222226] animate-pulse" />
            <div className="h-64 rounded-[14px] bg-[#121214] border border-[#222226] animate-pulse" />
          </div>
        </main>
      </>
    );
  }

  // Category palette — landing vermilion-ember to obsidian gradient
  const categories = [
    { key: "DOCUMENT", label: "Documents", barColor: "bg-[#ff4d1c]", text: "text-[#f2f0ee]" },
    { key: "IMAGE", label: "Images", barColor: "bg-[#ff7a35]", text: "text-[#f2f0ee]" },
    { key: "VIDEO", label: "Videos", barColor: "bg-[#c5400d]", text: "text-[#f2f0ee]" },
    { key: "AUDIO", label: "Audio", barColor: "bg-[#9a4a22]", text: "text-[#cfcfd4]" },
    { key: "ARCHIVE", label: "Archives", barColor: "bg-[#7d7d85]", text: "text-[#cfcfd4]" },
    { key: "OTHER", label: "Other", barColor: "bg-[#3b3b41]", text: "text-[#7d7d85]" },
  ] as const;

  return (
    <>
      <Header title="StorageVault Analytics" />

      <main className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8">
        {/* Banner with Clear Storage Label Notice */}
        <div className="p-5 rounded-[14px] bg-[#121214] border border-[#222226] flex items-start gap-3.5 text-xs">
          <AlertCircle className="w-4 h-4 text-[#ff4d1c] shrink-0 mt-0.5" />
          <div className="text-[#cfcfd4] leading-relaxed">
            <span className="font-medium text-[#f2f0ee]">Indexed Storage Statistics: </span>
            The metrics below reflect the files indexed and managed through your StorageVault account.
            Files are hosted in your personal Telegram Saved Messages. Up to 50 GB per file is supported (files over 2 GB are split into parts, since Telegram allows 2 GB per single file),
            and very heavy or automated use can lead to Telegram restricting the account.
          </div>
        </div>

        {/* 3D Isometric Volume Visualizer & Top KPI row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-[14px] bg-[#121214] border border-[#222226] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee]">
                Isometric Volume Matrix
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-[5px] bg-[#17171a] border border-[#222226] text-[#cfcfd4]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d1c]" />
                <span>DISTRIBUTION 3D</span>
              </span>
            </div>
            <DataPillar3D />
            <div className="flex items-center justify-between text-xs text-[#7d7d85] pt-2.5 border-t border-[#222226] font-mono">
              <span>Stored in your Telegram</span>
              <span>Per-file limit: 50 GB</span>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card rounded-[14px] p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[#7d7d85] font-mono text-[11px] uppercase tracking-[0.06em] mb-2">
                <span>Total Indexed</span>
                <HardDrive className="w-4 h-4 text-[#ff4d1c]" />
              </div>
              <div>
                <div className="text-3xl font-medium tracking-[-0.04em] text-[#f2f0ee]">
                  {data?.formattedTotalSize || "0 Bytes"}
                </div>
                <div className="text-xs text-[#7d7d85] mt-2 font-mono">
                  Saved Messages Storage
                </div>
              </div>
            </div>

            <div className="glass-card rounded-[14px] p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[#7d7d85] font-mono text-[11px] uppercase tracking-[0.06em] mb-2">
                <span>Total Files</span>
                <FolderOpen className="w-4 h-4 text-[#ff4d1c]" />
              </div>
              <div>
                <div className="text-3xl font-medium tracking-[-0.04em] text-[#f2f0ee]">
                  {data?.totalFiles ?? 0}
                </div>
                <div className="text-xs text-[#7d7d85] mt-2 font-mono">
                  PostgreSQL Metadata Index
                </div>
              </div>
            </div>

            <div className="glass-card rounded-[14px] p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[#7d7d85] font-mono text-[11px] uppercase tracking-[0.06em] mb-2">
                <span>Recent (7d)</span>
                <Clock className="w-4 h-4 text-[#ff4d1c]" />
              </div>
              <div>
                <div className="text-3xl font-medium tracking-[-0.04em] text-[#f2f0ee]">
                  {data?.recentUploadsCount ?? 0}
                </div>
                <div className="text-xs text-[#7d7d85] mt-2 font-mono">
                  New files synced
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Breakdown by Category Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card: File Count Distribution */}
          <div className="glass-panel p-6 rounded-[14px] space-y-4">
            <h3 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#ff4d1c]" />
              <span>File Count by Category</span>
            </h3>

            <div className="space-y-3 pt-2">
              {categories.map((cat) => {
                const count = data?.categoryCounts[cat.key] || 0;
                const total = data?.totalFiles || 1;
                const percentage = Math.round((count / total) * 100);

                return (
                  <div key={cat.key} className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-[#cfcfd4] font-mono">
                      <span className={cat.text}>{cat.label}</span>
                      <span>
                        {count} files ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#1b1b1f] overflow-hidden">
                      <div
                        className={`h-full ${cat.barColor} rounded-full transition-all duration-500`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card: Storage Size Distribution */}
          <div className="glass-panel p-6 rounded-[14px] space-y-4">
            <h3 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#ff4d1c]" />
              <span>Storage Size by Category</span>
            </h3>

            <div className="space-y-3 pt-2">
              {categories.map((cat) => {
                const bytes = data?.categorySizes[cat.key] || 0;
                const total = data?.totalSizeBytes || 1;
                const percentage = Math.round((bytes / total) * 100);

                return (
                  <div key={cat.key} className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-[#cfcfd4] font-mono">
                      <span className={cat.text}>{cat.label}</span>
                      <span>
                        {formatBytes(bytes)} ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#1b1b1f] overflow-hidden">
                      <div
                        className={`h-full ${cat.barColor} rounded-full transition-all duration-500`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Largest Files Table */}
        <div className="glass-panel p-6 rounded-[14px] space-y-4">
          <h3 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee] flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#ff4d1c]" />
            <span>Largest Files in StorageVault</span>
          </h3>

          {data?.largestFiles && data.largestFiles.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#222226] text-[#7d7d85] text-[11px] uppercase font-mono tracking-[0.06em]">
                    <th className="py-2.5 px-3">Filename</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Size</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.largestFiles.map((file) => (
                    <tr
                      key={file.id}
                      className="border-b border-[#222226] hover:bg-[#17171a] transition"
                    >
                      <td className="py-2.5 px-3 font-medium text-[#f2f0ee] max-w-xs truncate">
                        {file.displayFilename}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="text-[10px] px-2 py-0.5 rounded-[5px] bg-[#17171a] border border-[#2c2c32] text-[#cfcfd4] font-mono">
                          {file.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#cfcfd4]">
                        {formatBytes(file.fileSizeBytes)}
                      </td>
                      <td className="py-2.5 px-3 text-[#7d7d85] font-mono">
                        {new Date(file.uploadedAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <a
                          href={`/api/files/${file.id}/download`}
                          download={file.originalFilename}
                          className="inline-flex items-center gap-1 text-[#ff4d1c] hover:text-[#ff6a3d] font-medium"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Stream</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-[#7d7d85]">No files uploaded yet.</p>
          )}
        </div>
      </main>
    </>
  );
}
