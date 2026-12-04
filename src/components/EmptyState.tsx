import { FolderOpen, LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({
  icon: Icon = FolderOpen,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-[14px] border border-dashed border-[#222226] bg-[#121214]">
      <div className="w-14 h-14 rounded-2xl bg-[#1b1b1f] border border-[#222226] flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-[#ff4d1c]" />
      </div>
      <h3 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee] mb-1">{title}</h3>
      <p className="text-xs text-[#7d7d85] max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="bg-[#ff4d1c] hover:bg-[#ff6a3d] disabled:opacity-50 text-white font-medium text-xs px-6 py-3 rounded-full transition min-h-[44px]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
