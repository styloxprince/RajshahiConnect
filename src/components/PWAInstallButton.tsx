import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="অ্যাপ ইনস্টল করুন"
        title="অ্যাপ ইনস্টল করুন"
        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#E7E4DF] bg-[#FAF9F7] px-2.5 text-[13px] font-semibold whitespace-nowrap text-[#18181B] transition-colors hover:border-[#C90016]/50 hover:bg-[#FFF7F7] hover:text-[#C90016] sm:px-3.5"
      >
        <Download className="h-4 w-4 shrink-0 text-[#C90016]" strokeWidth={2} />
        <span className="hidden lg:inline">ইনস্টল</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="হোম স্ক্রিনে যোগ করুন"
          title="হোম স্ক্রিনে যোগ করুন"
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#E7E4DF] bg-[#FAF9F7] px-2.5 text-[13px] font-semibold whitespace-nowrap text-[#18181B] transition-colors hover:border-[#C90016]/50 hover:bg-[#FFF7F7] hover:text-[#C90016] sm:px-3.5"
        >
          <Download className="h-4 w-4 shrink-0 text-[#C90016]" strokeWidth={2} />
          <span className="hidden lg:inline">ইনস্টল</span>
        </button>

        {showIOSGuide &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label="iPhone / iPad-এ ইনস্টল নির্দেশনা"
              onClick={() => setShowIOSGuide(false)}
            >
              <div
                className="w-full max-w-sm rounded-t-2xl border border-[#E7E4DF] bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[17px] font-bold text-[#18181B]">
                    হোম স্ক্রিনে যোগ করুন
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    aria-label="বন্ধ করুন"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F2EF]"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
                <ol className="mt-3 space-y-2 text-[14px] leading-[1.6] text-[#52525B]">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-[#18181B]">১.</span>
                    <span>
                      Safari টুলবারে <Share className="inline h-4 w-4 text-[#C90016]" />{' '}
                      <strong className="text-[#18181B]">Share</strong> বাটনে ট্যাপ করুন।
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-[#18181B]">২.</span>
                    <span>
                      নিচে স্ক্রল করে <strong className="text-[#18181B]">Add to Home Screen</strong> নির্বাচন করুন।
                    </span>
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="mt-5 inline-flex h-[42px] w-full items-center justify-center rounded-xl bg-[#C90016] text-[14px] font-semibold text-white hover:bg-[#A80012]"
                >
                  বুঝেছি
                </button>
              </div>
            </div>,
            document.body,
          )}
      </>
    );
  }

  return null;
}
