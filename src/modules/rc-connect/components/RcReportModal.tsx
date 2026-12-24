import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { RC_REPORT_CATEGORIES } from '../constants';
import { submitReport } from '../services/rcSafetyService';
import type { RcReportCategory } from '../types';

interface RcReportModalProps {
  open: boolean;
  targetUid: string;
  targetName: string;
  refId?: string;
  onClose: () => void;
  onSubmitted?: () => void;
}

export function RcReportModal({
  open,
  targetUid,
  targetName,
  refId,
  onClose,
  onSubmitted,
}: RcReportModalProps) {
  const [category, setCategory] = useState<RcReportCategory>('harassment');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await submitReport({
        targetUid,
        category,
        reason,
        refId,
      });
      setDone(true);
      onSubmitted?.();
    } catch {
      setError('রিপোর্ট জমা দেওয়া যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full rounded-t-2xl bg-white p-5 md:max-w-md md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#EFECE8] pb-3">
          <h2 className="text-[16px] font-bold text-[#18181B]">
            রিপোর্ট করুন — {targetName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F2EF]"
            aria-label="বন্ধ করুন"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {done ? (
          <div className="space-y-4 pt-4">
            <p className="text-[14px] leading-[1.6] text-[#18181B]">
              আপনার রিপোর্টটি জমা হয়েছে। আমাদের টিম এটি পর্যালোচনা করবে।
            </p>
            <button
              type="button"
              onClick={onClose}
              className="h-[42px] w-full rounded-xl bg-[#C90016] text-[14px] font-semibold text-white hover:bg-[#A80012]"
            >
              ঠিক আছে
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="rc-report-cat"
                className="mb-1 block text-[13px] font-semibold text-[#18181B]"
              >
                কারণ
              </label>
              <select
                id="rc-report-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as RcReportCategory)}
                className="h-[42px] w-full rounded-lg border border-[#DFDBD5] bg-white px-3 text-[14px] focus:border-[#C90016] focus:outline-none"
              >
                {RC_REPORT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rc-report-reason"
                className="mb-1 block text-[13px] font-semibold text-[#18181B]"
              >
                বিস্তারিত (ঐচ্ছিক)
              </label>
              <textarea
                id="rc-report-reason"
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="সংক্ষেপে সমস্যাটি লিখুন..."
                className="w-full rounded-lg border border-[#DFDBD5] bg-white px-3 py-2 text-[14px] focus:border-[#C90016] focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-lg bg-[#FDF2F3] px-3 py-2 text-[12.5px] text-[#C90016]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-[42px] w-full rounded-xl bg-[#C90016] text-[14px] font-semibold text-white hover:bg-[#A80012] disabled:opacity-60"
            >
              {submitting ? 'জমা হচ্ছে...' : 'রিপোর্ট পাঠান'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
