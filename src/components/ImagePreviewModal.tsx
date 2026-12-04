import React from 'react';
import { X, ZoomIn, Download, ExternalLink } from 'lucide-react';

interface ImagePreviewModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  title?: string;
  subtitle?: string;
  onClose: () => void;
}

export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  isOpen,
  imageUrl,
  title,
  subtitle,
  onClose,
}) => {
  if (!isOpen || !imageUrl) return null;

  return (
    <div 
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6 animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className="relative bg-slate-900 rounded-2xl sm:rounded-3xl max-w-4xl w-full max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl border border-slate-700 animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 bg-slate-950 flex items-center justify-between gap-2 border-b border-slate-800 text-white shrink-0">
          <div className="min-w-0">
            <h3 className="font-bold text-xs sm:text-sm text-slate-100 truncate">{title || 'Dokumentasi Foto Kerusakan Unit'}</h3>
            {subtitle && <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href={imageUrl}
              download="foto-kerusakan-sf-pg2.jpg"
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
              title="Unduh Foto"
            >
              <Download className="w-4 h-4" />
            </a>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Image body */}
        <div className="flex-1 overflow-auto p-2.5 sm:p-4 flex items-center justify-center bg-slate-950/50 min-h-[220px] sm:min-h-[300px]">
          <img
            src={imageUrl}
            alt={title || 'Foto Kerusakan'}
            className="max-h-[75dvh] w-auto max-w-full object-contain rounded-xl shadow-lg border border-slate-800"
          />
        </div>
      </div>
    </div>
  );
};
