import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2 } from 'lucide-react';
import { createBloodRequest } from '../services/bloodService';
import {
  BLOOD_GROUPS,
  getTodayIsoDate,
  normalizeBdMobile,
  validateBloodRequestForm,
  type BloodGroup,
  type BloodRequestSubmission,
} from '../utils/bloodValidation';

interface BloodRequestFormProps {
  onSubmitted?: (record: BloodRequestSubmission) => void;
}

const SUCCESS_VISIBLE_MS = 3500;
const SUCCESS_FADE_MS = 300;

export function BloodRequestForm({ onSubmitted }: BloodRequestFormProps) {
  const [patientName, setPatientName] = useState('');
  const [bloodGroup, setBloodGroup] = useState<string>('');
  const [hospitalLocation, setHospitalLocation] = useState('');
  const [requiredDate, setRequiredDate] = useState(getTodayIsoDate());
  const [bags, setBags] = useState(1);
  const [contactMobile, setContactMobile] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [successOpen, setSuccessOpen] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);
  const [progressActive, setProgressActive] = useState(false);

  const fadeTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const dismissSuccessPopup = () => {
    clearTimers();
    setSuccessVisible(false);
    closeTimerRef.current = window.setTimeout(() => {
      setSuccessOpen(false);
      setProgressActive(false);
    }, SUCCESS_FADE_MS);
  };

  const triggerSuccessPopup = () => {
    clearTimers();
    setSuccessOpen(true);
    setSuccessVisible(false);
    setProgressActive(false);

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setSuccessVisible(true);
        setProgressActive(true);
      });
    });

    fadeTimerRef.current = window.setTimeout(() => {
      setSuccessVisible(false);
    }, SUCCESS_VISIBLE_MS - SUCCESS_FADE_MS);

    closeTimerRef.current = window.setTimeout(() => {
      setSuccessOpen(false);
      setProgressActive(false);
    }, SUCCESS_VISIBLE_MS);
  };

  const clearError = (field: string) => {
    setSubmitError(null);
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const resetForm = () => {
    setPatientName('');
    setBloodGroup('');
    setHospitalLocation('');
    setRequiredDate(getTodayIsoDate());
    setBags(1);
    setContactMobile('');
    setErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validateBloodRequestForm({
      patientName,
      bloodGroup,
      hospitalLocation,
      requiredDate,
      bags,
      contactMobile,
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await createBloodRequest({
        patientName: patientName.trim(),
        bloodGroup: bloodGroup as BloodGroup,
        hospitalLocation: hospitalLocation.trim(),
        requiredDate,
        bags,
        contactMobile: normalizeBdMobile(contactMobile),
        isEmergency: false,
      });

      const record: BloodRequestSubmission = {
        patientName: patientName.trim(),
        bloodGroup: bloodGroup as BloodGroup,
        hospitalLocation: hospitalLocation.trim(),
        requiredDate,
        bags,
        contactMobile: normalizeBdMobile(contactMobile),
        submittedAt: new Date().toISOString(),
      };

      resetForm();
      triggerSuccessPopup();
      onSubmitted?.(record);
    } catch (err) {
      const message =
        err instanceof Error &&
        (err.message.includes('সেকেন্ড') || err.message.includes('আগেই'))
          ? err.message
          : 'অনুরোধ সংরক্ষণ করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      {/* 1. Patient Name + 6. Contact Mobile on desktop / compact stacked on mobile */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
        <div>
          <label
            htmlFor="req-patient-name"
            className="mb-1 block text-[13px] font-semibold text-[#18181B]"
          >
            রোগীর নাম <span className="text-[#C90016]">*</span>
          </label>
          <input
            id="req-patient-name"
            type="text"
            value={patientName}
            onChange={(e) => {
              setPatientName(e.target.value);
              clearError('patientName');
            }}
            placeholder="রোগীর নাম"
            aria-invalid={Boolean(errors.patientName)}
            className={`h-[40px] w-full rounded-lg border bg-white px-3 text-[14px] text-[#18181B] placeholder:text-[#71717A] transition-colors focus:outline-none ${
              errors.patientName
                ? 'border-[#C90016]'
                : 'border-[#DFDBD5] focus:border-[#C90016]'
            }`}
          />
          {errors.patientName && (
            <p role="alert" className="mt-0.5 text-[11.5px] text-[#C90016]">
              {errors.patientName}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="req-contact-mobile"
            className="mb-1 block text-[13px] font-semibold text-[#18181B]"
          >
            যোগাযোগের মোবাইল নম্বর <span className="text-[#C90016]">*</span>
          </label>
          <input
            id="req-contact-mobile"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={contactMobile}
            onChange={(e) => {
              setContactMobile(e.target.value);
              clearError('contactMobile');
            }}
            placeholder="017XXXXXXXX"
            aria-invalid={Boolean(errors.contactMobile)}
            className={`h-[40px] w-full rounded-lg border bg-white px-3 text-[14px] text-[#18181B] placeholder:text-[#71717A] tabular-nums transition-colors focus:outline-none ${
              errors.contactMobile
                ? 'border-[#C90016]'
                : 'border-[#DFDBD5] focus:border-[#C90016]'
            }`}
          />
          {errors.contactMobile && (
            <p role="alert" className="mt-0.5 text-[11.5px] text-[#C90016]">
              {errors.contactMobile}
            </p>
          )}
        </div>
      </div>

      {/* 2. Blood Group (4-col on mobile) */}
      <div>
        <span className="mb-1 block text-[13px] font-semibold text-[#18181B]">
          রক্তের গ্রুপ <span className="text-[#C90016]">*</span>
        </span>
        <div
          className="grid grid-cols-4 gap-1.5 sm:grid-cols-8 sm:gap-2"
          role="radiogroup"
          aria-label="প্রয়োজনীয় রক্তের গ্রুপ"
        >
          {BLOOD_GROUPS.map((group) => {
            const isSelected = bloodGroup === group;
            return (
              <button
                key={group}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setBloodGroup(group);
                  clearError('bloodGroup');
                }}
                className={`h-[38px] rounded-lg border text-[13.5px] font-bold transition-colors ${
                  isSelected
                    ? 'border-[#C90016] bg-[#C90016] text-white'
                    : 'border-[#DFDBD5] bg-white text-[#18181B] hover:border-[#C90016]/50 hover:bg-[#FFF7F7]'
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>
        {errors.bloodGroup && (
          <p role="alert" className="mt-0.5 text-[11.5px] text-[#C90016]">
            {errors.bloodGroup}
          </p>
        )}
      </div>

      {/* 3. Hospital / Location */}
      <div>
        <label
          htmlFor="req-hospital"
          className="mb-1 block text-[13px] font-semibold text-[#18181B]"
        >
          হাসপাতাল / স্থান <span className="text-[#C90016]">*</span>
        </label>
        <input
          id="req-hospital"
          type="text"
          value={hospitalLocation}
          onChange={(e) => {
            setHospitalLocation(e.target.value);
            clearError('hospitalLocation');
          }}
          placeholder="যেমন: রাজশাহী মেডিকেল কলেজ হাসপাতাল"
          aria-invalid={Boolean(errors.hospitalLocation)}
          className={`h-[40px] w-full rounded-lg border bg-white px-3 text-[14px] text-[#18181B] placeholder:text-[#71717A] transition-colors focus:outline-none ${
            errors.hospitalLocation
              ? 'border-[#C90016]'
              : 'border-[#DFDBD5] focus:border-[#C90016]'
          }`}
        />
        {errors.hospitalLocation && (
          <p role="alert" className="mt-0.5 text-[11.5px] text-[#C90016]">
            {errors.hospitalLocation}
          </p>
        )}
      </div>

      {/* 4. Required Date + 5. Number of Bags (side-by-side compact row) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <div>
          <label
            htmlFor="req-date"
            className="mb-1 block text-[13px] font-semibold text-[#18181B]"
          >
            প্রয়োজনীয় তারিখ <span className="text-[#C90016]">*</span>
          </label>
          <input
            id="req-date"
            type="date"
            min={getTodayIsoDate()}
            value={requiredDate}
            onChange={(e) => {
              setRequiredDate(e.target.value);
              clearError('requiredDate');
            }}
            aria-invalid={Boolean(errors.requiredDate)}
            className={`h-[40px] w-full rounded-lg border bg-white px-2.5 text-[13.5px] text-[#18181B] transition-colors focus:outline-none ${
              errors.requiredDate
                ? 'border-[#C90016]'
                : 'border-[#DFDBD5] focus:border-[#C90016]'
            }`}
          />
          {errors.requiredDate && (
            <p role="alert" className="mt-0.5 text-[11.5px] text-[#C90016]">
              {errors.requiredDate}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="req-bags"
            className="mb-1 block text-[13px] font-semibold text-[#18181B]"
          >
            ব্যাগের সংখ্যা <span className="text-[#C90016]">*</span>
          </label>
          <input
            id="req-bags"
            type="number"
            min={1}
            max={20}
            inputMode="numeric"
            value={bags}
            onChange={(e) => {
              const parsed = Number.parseInt(e.target.value, 10);
              setBags(Number.isNaN(parsed) ? 0 : parsed);
              clearError('bags');
            }}
            aria-invalid={Boolean(errors.bags)}
            className={`h-[40px] w-full rounded-lg border bg-white px-3 text-[14px] text-[#18181B] tabular-nums transition-colors focus:outline-none ${
              errors.bags
                ? 'border-[#C90016]'
                : 'border-[#DFDBD5] focus:border-[#C90016]'
            }`}
          />
          {errors.bags && (
            <p role="alert" className="mt-0.5 text-[11.5px] text-[#C90016]">
              {errors.bags}
            </p>
          )}
        </div>
      </div>

      {submitError && (
        <p role="alert" className="rounded-lg bg-[#FDF2F3] px-3 py-2 text-[12.5px] font-medium text-[#C90016]">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex h-[44px] w-full items-center justify-center rounded-xl bg-[#C90016] px-5 text-[14.5px] font-semibold text-white transition-colors duration-150 hover:bg-[#A80012] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? 'পাঠানো হচ্ছে...' : 'রক্তের অনুরোধ পাঠান'}
      </button>
    </form>

    {successOpen &&
      typeof document !== 'undefined' &&
      createPortal(
        <div
          className={`fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px] transition-opacity duration-300 ${
            successVisible ? 'opacity-100' : 'opacity-0'
          }`}
          role="status"
          aria-live="polite"
          aria-modal="true"
          onClick={dismissSuccessPopup}
        >
          <div
            className={`relative w-full max-w-sm overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white p-6 text-center shadow-2xl transition-all duration-300 ${
              successVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F0FDF4] text-[#15803D]">
              <CheckCircle2 className="h-6 w-6" strokeWidth={2.2} />
            </div>

            <h3 className="mt-3.5 text-[17px] leading-snug font-bold text-[#18181B]">
              অনুরোধ সফলভাবে জমা হয়েছে
            </h3>

            <p className="mt-2 text-[13.5px] leading-[1.6] text-[#52525B]">
              আপনার রক্তের অনুরোধটি সফলভাবে প্রকাশিত হয়েছে। সম্ভাব্য রক্তদাতারা দ্রুত আপনার সাথে যোগাযোগ করবেন।
            </p>

            <div className="absolute right-0 bottom-0 left-0 h-1 bg-[#EFECE8]" aria-hidden="true">
              <div
                className={`h-full bg-[#15803D] transition-[width] duration-[3500ms] ease-linear ${
                  progressActive ? 'w-0' : 'w-full'
                }`}
              />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
