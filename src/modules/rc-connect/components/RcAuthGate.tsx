import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { RC_BRAND } from '../constants';
import {
  loginRcWithEmail,
  mapRcAuthErrorBn,
  registerRcWithEmail,
  sendRcPasswordReset,
} from '../services/rcAuthService';
import {
  validateRcConfirmPassword,
  validateRcEmail,
  validateRcNewPassword,
} from '../utils/rcValidation';

export type RcAuthMode = 'login' | 'register' | 'forgot';

interface RcAuthGateProps {
  initialMode?: RcAuthMode;
  onModeChange?: (mode: RcAuthMode) => void;
}

export function RcAuthGate({ initialMode = 'login', onModeChange }: RcAuthGateProps) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<RcAuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setFieldErrors({});
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [initialMode]);

  const switchMode = (next: RcAuthMode) => {
    setMode(next);
    setFieldErrors({});
    setErrorMsg(null);
    setSuccessMsg(null);
    setPassword('');
    setConfirmPassword('');
    onModeChange?.(next);
  };

  const clearFieldError = (key: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const errors: Record<string, string> = {};
    const emailErr = validateRcEmail(email);
    if (emailErr) errors.email = emailErr;

    if (mode === 'login') {
      if (!password) errors.password = 'পাসওয়ার্ড লিখুন।';
    } else if (mode === 'register') {
      const passErr = validateRcNewPassword(password);
      if (passErr) errors.password = passErr;
      const confirmErr = validateRcConfirmPassword(password, confirmPassword);
      if (confirmErr) errors.confirmPassword = confirmErr;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginRcWithEmail(email, password);
        navigate('/connect', { replace: true });
      } else if (mode === 'register') {
        await registerRcWithEmail(email, password);
        setSuccessMsg(
          'অ্যাকাউন্ট তৈরি হয়েছে এবং আপনার ইমেইলে একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে। অনুগ্রহ করে ইনবক্স বা স্প্যাম ফোল্ডার দেখুন।',
        );
      } else {
        await sendRcPasswordReset(email);
        setSuccessMsg(
          'আপনার ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। ইনবক্স বা স্প্যাম ফোল্ডার পরীক্ষা করুন।',
        );
      }
    } catch (err) {
      setErrorMsg(mapRcAuthErrorBn(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col items-center justify-center px-2 py-8 sm:px-4 sm:py-12">
      <div className="w-full rounded-2xl border border-[#E7E4DF] bg-white p-6 sm:p-8">
        <div className="text-center">
          <span className="font-brand text-[20px] font-bold tracking-tight text-[#18181B]">
            RC <span className="text-[#C90016]">Connect</span>
          </span>
          <h1 className="mt-2.5 text-[24px] leading-tight font-bold text-[#18181B] sm:text-[26px]">
            {mode === 'login' && 'লগইন করুন'}
            {mode === 'register' && 'নতুন অ্যাকাউন্ট তৈরি করুন'}
            {mode === 'forgot' && 'পাসওয়ার্ড রিসেট করুন'}
          </h1>
          <p className="font-brand mt-1 text-[13px] font-medium text-[#71717A]">
            {RC_BRAND.taglineBn}
          </p>
        </div>

        {/* Mode Switcher (Login / Register) */}
        {mode !== 'forgot' && (
          <div
            className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-[#F4F2EF] p-1"
            role="tablist"
            aria-label="লগইন বা রেজিস্ট্রেশন"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`h-[38px] rounded-lg text-[13.5px] font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#18181B] shadow-sm'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              লগইন
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`h-[38px] rounded-lg text-[13.5px] font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white text-[#18181B] shadow-sm'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              রেজিস্ট্রেশন
            </button>
          </div>
        )}

        <p className="mt-4 text-center text-[13.5px] leading-[1.6] text-[#52525B]">
          {mode === 'login' &&
            'আপনার ইমেইল ও পাসওয়ার্ড দিয়ে RC Connect অ্যাকাউন্টে প্রবেশ করুন।'}
          {mode === 'register' &&
            'ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট তৈরি করুন। পরবর্তী ধাপে নিজের নাম, ইউজারনেম ও প্রোফাইল ছবি সেট করবেন।'}
          {mode === 'forgot' &&
            'আপনার নিবন্ধিত ইমেইল ঠিকানাটি লিখুন। পাসওয়ার্ড পরিবর্তনের জন্য একটি নিরাপদ লিংক পাঠানো হবে।'}
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {/* Email */}
          <div>
            <label
              htmlFor="rc-auth-email"
              className="mb-1.5 block text-[13px] font-semibold text-[#18181B]"
            >
              ইমেইল ঠিকানা
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
              <input
                id="rc-auth-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                placeholder="you@example.com"
                className="font-brand h-[44px] w-full rounded-xl border border-[#DFDBD5] bg-white pr-3.5 pl-10 text-[14px] text-[#18181B] focus:border-[#C90016] focus:outline-none"
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1 text-[12px] text-[#C90016]">{fieldErrors.email}</p>
            )}
          </div>

          {/* Password */}
          {mode !== 'forgot' && (
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="rc-auth-password"
                  className="text-[13px] font-semibold text-[#18181B]"
                >
                  পাসওয়ার্ড
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[12.5px] font-semibold text-[#C90016] hover:underline"
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                <input
                  id="rc-auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError('password');
                  }}
                  placeholder={
                    mode === 'register' ? 'কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড' : 'আপনার পাসওয়ার্ড লিখুন'
                  }
                  className="h-[44px] w-full rounded-xl border border-[#DFDBD5] bg-white pr-11 pl-10 text-[14px] text-[#18181B] focus:border-[#C90016] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                  className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#71717A] hover:text-[#18181B]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-[12px] text-[#C90016]">{fieldErrors.password}</p>
              )}
            </div>
          )}

          {/* Confirm Password (Register only) */}
          {mode === 'register' && (
            <div>
              <label
                htmlFor="rc-auth-confirm-password"
                className="mb-1.5 block text-[13px] font-semibold text-[#18181B]"
              >
                পাসওয়ার্ড নিশ্চিত করুন
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                <input
                  id="rc-auth-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  placeholder="একই পাসওয়ার্ড আবার লিখুন"
                  className="h-[44px] w-full rounded-xl border border-[#DFDBD5] bg-white pr-11 pl-10 text-[14px] text-[#18181B] focus:border-[#C90016] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                  className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#71717A] hover:text-[#18181B]"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-[12px] text-[#C90016]">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl bg-[#FDF2F3] px-3.5 py-2.5 text-[13px] leading-[1.5] font-medium text-[#C90016]"
            >
              {errorMsg}
            </p>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-[13px] leading-[1.5] font-medium text-[#166534]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C90016] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#A80012] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' && (submitting ? 'লগইন হচ্ছে...' : 'লগইন করুন')}
            {mode === 'register' &&
              (submitting ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : 'অ্যাকাউন্ট তৈরি করুন')}
            {mode === 'forgot' &&
              (submitting ? 'লিংক পাঠানো হচ্ছে...' : 'রিসেট লিংক পাঠান')}
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-center text-[13.5px] font-semibold text-[#52525B] hover:text-[#18181B]"
            >
              লগইন পেজে ফিরে যান
            </button>
          )}
        </form>

        {/* Privacy note */}
        <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#FAF9F7] px-3.5 py-2.5 text-[12px] leading-[1.5] text-[#52525B]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
          <span>
            আপনার লগইন ইমেইল সম্পূর্ণ গোপন থাকে এবং কখনোই পাবলিক প্রোফাইলে দেখানো হয় না।
          </span>
        </div>

        {/* Helpful note for pre-migration legacy Google users */}
        <p className="mt-4 text-center text-[12px] leading-[1.55] text-[#71717A]">
          আগে Google দিয়ে অ্যাকাউন্ট খুলে থাকলে, একই ইমেইল দিয়ে নতুন অ্যাকাউন্ট তৈরি না করে
          Rajshahi Connect হোমপেজের অ্যাকাউন্ট প্যানেল থেকে সাইন ইন করে এখানে ইমেইল ও পাসওয়ার্ড সেট করুন।
        </p>

        <div className="mt-4 text-center">
          <Link
            to="/"
            className="inline-block text-[13px] font-medium text-[#52525B] underline-offset-4 hover:text-[#18181B] hover:underline"
          >
            Rajshahi Connect হোমে ফিরুন
          </Link>
        </div>
      </div>
    </div>
  );
}
