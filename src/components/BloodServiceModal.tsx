import { useEffect, useState } from 'react';
import { Droplets, X } from 'lucide-react';
import { BloodDonorForm } from './BloodDonorForm';
import { BloodDonorSearchList } from './BloodDonorSearchList';
import { BloodRequestForm } from './BloodRequestForm';
import { BloodRequestsList } from './BloodRequestsList';

export type BloodModalTab = 'donor' | 'request' | 'search' | 'requests';
export type BloodModalMode = 'full' | 'find-donors';

interface BloodServiceModalProps {
  open: boolean;
  initialTab?: BloodModalTab;
  mode?: BloodModalMode;
  onClose: () => void;
}

const TABS: { id: BloodModalTab; label: string }[] = [
  { id: 'donor', label: 'নিবন্ধন' },
  { id: 'request', label: 'অনুরোধ' },
  { id: 'search', label: 'ডোনার খুঁজুন' },
  { id: 'requests', label: 'তালিকা' },
];

export function BloodServiceModal({
  open,
  initialTab = 'donor',
  mode = 'full',
  onClose,
}: BloodServiceModalProps) {
  const [activeTab, setActiveTab] = useState<BloodModalTab>(initialTab);
  const isFindDonorsOnly = mode === 'find-donors';

  useEffect(() => {
    if (open) {
      setActiveTab(isFindDonorsOnly ? 'request' : initialTab);
    }
  }, [open, initialTab, isFindDonorsOnly]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] md:items-center md:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blood-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white md:max-w-xl md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact fixed header (+ tabs only in full Blood Donation view) */}
        <div className="shrink-0 border-b border-[#EFECE8] bg-white px-4 pt-2.5 pb-2.5 sm:px-5 sm:pt-3.5 sm:pb-3">
          <div className="mb-2 flex justify-center md:hidden" aria-hidden="true">
            <span className="h-1 w-9 rounded-full bg-[#DEDAD4]" />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F3] text-[#C90016]">
                <Droplets className="h-4 w-4" strokeWidth={2} />
              </span>
              <h2
                id="blood-modal-title"
                className="text-[17px] font-bold text-[#18181B]"
              >
                {isFindDonorsOnly ? 'রক্তদাতা খুঁজুন' : 'রক্তদান সেবা'}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#52525B] transition-colors hover:bg-[#F4F2EF] hover:text-[#18181B]"
              aria-label="বন্ধ করুন"
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>

          {!isFindDonorsOnly && (
            <div
              className="mt-2.5 grid grid-cols-4 gap-1 rounded-lg bg-[#F4F2EF] p-0.5"
              role="tablist"
              aria-label="রক্তদান সেবা নির্বাচন"
            >
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-[34px] rounded-md px-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors sm:text-[13px] ${
                    activeTab === tab.id
                      ? 'bg-white text-[#C90016] shadow-[0_1px_2px_rgba(24,24,27,0.06)]'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Compact scrollable body */}
        <div className="overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
          {isFindDonorsOnly ? (
            <BloodRequestForm />
          ) : (
            <>
              {activeTab === 'donor' && <BloodDonorForm />}
              {activeTab === 'request' && <BloodRequestForm />}
              {activeTab === 'search' && <BloodDonorSearchList />}
              {activeTab === 'requests' && <BloodRequestsList />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
