import React, { useState } from 'react';
import { Download, Smartphone, Share2, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'card'
            ? 'flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs transition shadow-xs cursor-pointer'
            : 'flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold text-xs transition shadow-2xs cursor-pointer shrink-0'
        }
        title="Pasang aplikasi SF PG2 di layar utama HP atau Laptop"
      >
        <Download className="w-3.5 h-3.5" />
        <span className={variant === 'header' ? 'hidden md:inline whitespace-nowrap' : 'whitespace-nowrap'}>
          {variant === 'card' ? 'Pasang Aplikasi (Install)' : 'Install App'}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'card'
              ? 'flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold text-xs transition shadow-xs cursor-pointer'
              : 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold text-xs transition shadow-2xs cursor-pointer shrink-0'
          }
          title="Cara pasang SF PG2 di iPhone / iPad"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span className={variant === 'header' ? 'hidden sm:inline whitespace-nowrap' : 'whitespace-nowrap'}>
            Pasang di iOS
          </span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Pasang SF PG2 di iPhone / iPad</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Buka langsung dari layar utama seperti aplikasi native</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2.5">
                  <Share2 className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>
                    1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah Safari.
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <PlusSquare className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>
                    2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 py-2.5 text-xs font-bold text-white transition cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
