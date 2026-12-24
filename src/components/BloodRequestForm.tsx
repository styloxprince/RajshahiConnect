import { useState, type FormEvent } from 'react';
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
  const [submitted, setSubmitted] = useState<BloodRequestSubmission | null>(null);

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

      setSubmitted(record);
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

  const handleReset = () => {
    setPatientName('');
    setBloodGroup('');
    setHospitalLocation('');
    setRequiredDate(getTodayIsoDate());
    setBags(1);
    setContactMobile('');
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
              রক্তের অনুরোধ প্রকাশিত হয়েছে!
            </p>
          </div>
          <p className="mt-1 text-[12.5px] text-[#52525B]">
            আপনার অনুরোধ এখন তালিকায় দৃশ্যমান। আপনার মোবাইল নম্বর গোপন রাখা হয়েছে।
          </p>

          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#E7E4DF] pt-3 text-[13px]">
            <div>
              <dt className="text-[#71717A]">রোগীর নাম</dt>
              <dd className="font-semibold text-[#18181B]">{submitted.patientName}</dd>
            </div>
            <div>
              <dt className="text-[#71717A]">গ্রুপ ও পরিমাণ</dt>
              <dd className="font-bold text-[#C90016] tabular-nums">
                {submitted.bloodGroup} · {submitted.bags} ব্যাগ
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[#71717A]">হাসপাতাল / স্থান</dt>
              <dd className="font-medium text-[#18181B]">{submitted.hospitalLocation}</dd>
            </div>
            <div>
              <dt className="text-[#71717A]">তারিখ</dt>
              <dd className="font-medium text-[#18181B] tabular-nums">{submitted.requiredDate}</dd>
            </div>
            <div>
              <dt className="text-[#71717A]">স্ট্যাটাস</dt>
              <dd className="font-medium text-[#15803D]">সক্রিয়</dd>
            </div>
          </dl>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex h-[42px] w-full items-center justify-center rounded-xl border border-[#DFDBD5] bg-white px-4 text-[14px] font-semibold text-[#18181B] transition-colors hover:bg-[#FAF9F7]"
        >
          নতুন অনুরোধ করুন
        </button>
      </div>
    );
  }

  return (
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
            placeholder="রোগীর পূর্ণ নাম"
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
  );
}
