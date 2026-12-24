import { useState, type FormEvent } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { registerBloodDonor } from '../services/bloodService';
import {
  BLOOD_GROUPS,
  RAJSHAHI_DONOR_AREAS,
  getTodayIsoDate,
  maskPhoneNumber,
  normalizeBdMobile,
  validateDonorForm,
  type BloodDonorSubmission,
  type BloodGroup,
} from '../utils/bloodValidation';

interface BloodDonorFormProps {
  onSubmitted?: (record: BloodDonorSubmission) => void;
}

export function BloodDonorForm({ onSubmitted }: BloodDonorFormProps) {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [bloodGroup, setBloodGroup] = useState<string>('');
  const [area, setArea] = useState('');
  const [lastDonationDate, setLastDonationDate] = useState('');
  const [contactConsent, setContactConsent] = useState(false);
  const [publicPhoneConsent, setPublicPhoneConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<BloodDonorSubmission | null>(null);

  const clearError = (field: string) => {
    setSubmitError(null);
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validateDonorForm({
      fullName,
      mobile,
      bloodGroup,
      area,
      lastDonationDate,
      contactConsent,
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await registerBloodDonor({
        fullName: fullName.trim(),
        mobile: normalizeBdMobile(mobile),
        bloodGroup: bloodGroup as BloodGroup,
        area,
        lastDonationDate,
        contactConsent,
        publicPhoneConsent,
      });

      const record: BloodDonorSubmission = {
        fullName: fullName.trim(),
        mobile: normalizeBdMobile(mobile),
        bloodGroup: bloodGroup as BloodGroup,
        area,
        lastDonationDate,
        contactConsent,
        publicPhoneConsent,
        submittedAt: new Date().toISOString(),
      };

      setSubmitted(record);
      onSubmitted?.(record);
    } catch (err) {
      const message =
        err instanceof Error &&
        (err.message.includes('সেকেন্ড') || err.message.includes('আগেই'))
          ? err.message
          : 'নিবন্ধন সংরক্ষণ করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFullName('');
    setMobile('');
    setBloodGroup('');
    setArea('');
    setLastDonationDate('');
    setContactConsent(false);
    setPublicPhoneConsent(false);
    setErrors({});
    setSubmitError(null);
    setSubmitted(null);
  };

  if (submitted) {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] p-4">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" strokeWidth={2} />
            <p className="text-[15px] font-bold text-[#18181B]">
              রক্তদাতা নিবন্ধন সম্পন্ন হয়েছে!
            </p>
          </div>
          <p className="mt-1 text-[12.5px] text-[#52525B]">
            আপনার প্রোফাইল এখন সক্রিয় ও ডোনার সার্চে দৃশ্যমান।
          </p>

          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#E7E4DF] pt-3 text-[13px]">
            <div>
              <dt className="text-[#71717A]">নাম</dt>
              <dd className="font-semibold text-[#18181B]">{submitted.fullName}</dd>
            </div>
            <div>
              <dt className="text-[#71717A]">গ্রুপ</dt>
              <dd className="font-bold text-[#C90016]">{submitted.bloodGroup}</dd>
            </div>
            <div>
              <dt className="text-[#71717A]">এলাকা</dt>
              <dd className="font-medium text-[#18181B]">{submitted.area}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-[#71717A]">
                {!submitted.publicPhoneConsent && <Lock className="h-3 w-3" />}
                মোবাইল
              </dt>
              <dd className="font-medium text-[#18181B] tabular-nums">
                {submitted.publicPhoneConsent
                  ? submitted.mobile
                  : maskPhoneNumber(submitted.mobile)}
              </dd>
            </div>
          </dl>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex h-[42px] w-full items-center justify-center rounded-xl border border-[#DFDBD5] bg-white px-4 text-[14px] font-semibold text-[#18181B] transition-colors hover:bg-[#FAF9F7]"
        >
          নতুন নিবন্ধন করুন
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
        {/* 1. Full Name */}
        <div>
          <label
            htmlFor="donor-full-name"
            className="mb-1 block text-[13px] font-semibold text-[#18181B]"
          >
            পূর্ণ নাম <span className="text-[#C90016]">*</span>
          </label>
          <input
            id="donor-full-name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              clearError('fullName');
            }}
            placeholder="যেমন: রাশেদুল ইসলাম"
            aria-invalid={Boolean(errors.fullName)}
            className={`h-[40px] w-full rounded-lg border bg-white px-3 text-[14px] text-[#18181B] placeholder:text-[#71717A] transition-colors focus:outline-none ${
              errors.fullName
                ? 'border-[#C90016]'
                : 'border-[#DFDBD5] focus:border-[#C90016]'
            }`}
          />
          {errors.fullName && (
            <p role="alert" className="mt-0.5 text-[11.5px] text-[#C90016]">
              {errors.fullName}
            </p>
          )}
        </div>

        {/* 2. Mobile Number */}
        <div>
          <label
            htmlFor="donor-mobile"
            className="mb-1 block text-[13px] font-semibold text-[#18181B]"
          >
            মোবাইল নম্বর <span className="text-[#C90016]">*</span>
          </label>
          <input
            id="donor-mobile"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={mobile}
            onChange={(e) => {
              setMobile(e.target.value);
              clearError('mobile');
            }}
            placeholder="017XXXXXXXX"
            aria-invalid={Boolean(errors.mobile)}
            className={`h-[40px] w-full rounded-lg border bg-white px-3 text-[14px] text-[#18181B] placeholder:text-[#71717A] tabular-nums transition-colors focus:outline-none ${
              errors.mobile
                ? 'border-[#C90016]'
                : 'border-[#DFDBD5] focus:border-[#C90016]'
            }`}
          />
          {errors.mobile && (
            <p role="alert" className="mt-0.5 text-[11.5px] text-[#C90016]">
              {errors.mobile}
            </p>
          )}
        </div>
      </div>

      {/* 3. Blood Group (8-button grid, 4 cols on mobile) */}
      <div>
        <span className="mb-1 block text-[13px] font-semibold text-[#18181B]">
          রক্তের গ্রুপ <span className="text-[#C90016]">*</span>
        </span>
        <div
          className="grid grid-cols-4 gap-1.5 sm:grid-cols-8 sm:gap-2"
          role="radiogroup"
          aria-label="রক্তের গ্রুপ"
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

      {/* 4. Rajshahi Area + 5. Last Donation Date (compact 2-col even on mobile) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <div>
          <label
            htmlFor="donor-area"
            className="mb-1 block text-[13px] font-semibold text-[#18181B]"
          >
            রাজশাহীর এলাকা <span className="text-[#C90016]">*</span>
          </label>
          <select
            id="donor-area"
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              clearError('area');
            }}
            aria-invalid={Boolean(errors.area)}
            className={`h-[40px] w-full rounded-lg border bg-white px-2.5 text-[13.5px] transition-colors focus:outline-none ${
              area ? 'text-[#18181B]' : 'text-[#71717A]'
            } ${
              errors.area
                ? 'border-[#C90016]'
                : 'border-[#DFDBD5] focus:border-[#C90016]'
            }`}
          >
            <option value="">নির্বাচন করুন</option>
            {RAJSHAHI_DONOR_AREAS.map((item) => (
              <option key={item} value={item} className="text-[#18181B]">
                {item}
              </option>
            ))}
          </select>
          {errors.area && (
            <p role="alert" className="mt-0.5 text-[11.5px] text-[#C90016]">
              {errors.area}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="donor-last-date"
            className="mb-1 block truncate text-[13px] font-semibold text-[#18181B]"
          >
            শেষ রক্তদান <span className="font-normal text-[#71717A]">(ঐচ্ছিক)</span>
          </label>
          <input
            id="donor-last-date"
            type="date"
            max={getTodayIsoDate()}
            value={lastDonationDate}
            onChange={(e) => {
              setLastDonationDate(e.target.value);
              clearError('lastDonationDate');
            }}
            aria-invalid={Boolean(errors.lastDonationDate)}
            className={`h-[40px] w-full rounded-lg border bg-white px-2.5 text-[13.5px] text-[#18181B] transition-colors focus:outline-none ${
              errors.lastDonationDate
                ? 'border-[#C90016]'
                : 'border-[#DFDBD5] focus:border-[#C90016]'
            }`}
          />
          {errors.lastDonationDate && (
            <p role="alert" className="mt-0.5 text-[11.5px] text-[#C90016]">
              {errors.lastDonationDate}
            </p>
          )}
        </div>
      </div>

      {/* Compact consent checkboxes */}
      <div className="space-y-1.5 pt-0.5">
        <div>
          <label className="flex cursor-pointer items-center gap-2 text-[12.5px] leading-snug text-[#18181B]">
            <input
              type="checkbox"
              checked={contactConsent}
              onChange={(e) => {
                setContactConsent(e.target.checked);
                clearError('contactConsent');
              }}
              className="h-4 w-4 shrink-0 rounded accent-[#C90016]"
            />
            <span>
              রক্তদানের জন্য যোগাযোগে সম্মতি দিচ্ছি। <span className="text-[#C90016]">*</span>
            </span>
          </label>
          {errors.contactConsent && (
            <p role="alert" className="mt-0.5 pl-6 text-[11.5px] text-[#C90016]">
              {errors.contactConsent}
            </p>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-[12.5px] leading-snug text-[#52525B]">
          <input
            type="checkbox"
            checked={publicPhoneConsent}
            onChange={(e) => setPublicPhoneConsent(e.target.checked)}
            className="h-4 w-4 shrink-0 rounded accent-[#C90016]"
          />
          <span>
            ফোন নম্বর সবার জন্য দৃশ্যমান রাখতে চাই <span className="text-[#71717A]">(ঐচ্ছিক)</span>
          </span>
        </label>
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
        {isSubmitting ? 'নিবন্ধন হচ্ছে...' : 'রক্তদাতা হিসেবে নিবন্ধন করুন'}
      </button>
    </form>
  );
}
