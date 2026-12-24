import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  applyRcEmailVerificationCode,
  confirmRcPasswordReset,
  mapRcAuthErrorBn,
  verifyRcPasswordResetCode,
} from '../services/rcAuthService';
import {
  validateRcConfirmPassword,
  validateRcNewPassword,
} from '../utils/rcValidation';

export function RcResetPasswordPage() {
  const [params] = useSearchParams();
  const mode = params.get('mode') || 'resetPassword';
  const oobCode = params.get('oobCode') || '';

  const [loading, setLoading] = useState(true);
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!oobCode) {
      setError('পাসওয়ার্ড রিসেট বা ভেরিফিকেশন লিংকটি অসম্পূর্ণ।');
      setLoading(false);
      return;
    }

    void (async () => {
      try {
        if (mode === 'verifyEmail') {
          await applyRcEmailVerificationCode(oobCode);
          if (active) {
            setDoneMessage('আপনার ইমেইল সফলভাবে যাচাই হয়েছে। এখন RC Connect ব্যবহার করতে পারেন।');
          }
        } else {
          const email = await verifyRcPasswordResetCode(oobCode);
          if (active) setVerifiedEmail(email);
        }
      } catch (err) {
        if (active) setError(mapRcAuthErrorBn(err));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [mode, oobCode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const passErr = validateRcNewPassword(newPassword);
    if (passErr) {
      setError(passErr);
      return;
    }
    const confirmErr = validateRcConfirmPassword(newPassword, confirmPassword);
    if (confirmErr) {
      setError(confirmErr);
      return;
    }

    setSubmitting(true);
    try {
      await confirmRcPasswordReset(oobCode, newPassword);
      setDoneMessage(
        'আপনার নতুন পাসওয়ার্ড সংরক্ষণ করা হয়েছে। এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।',
      );
    } catch (err) {
      setError(mapRcAuthErrorBn(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-2 py-8">
      <div className="w-full rounded-2xl border border-[#E7E4DF] bg-white p-6 sm:p-8">
        <span className="font-brand block text-center text-[18px] font-bold text-[#18181B]">
          RC <span className="text-[#C90016]">Connect</span>
        </span>

        <h1 className="mt-2.5 text-center text-[22px] font-bold text-[#18181B]">
          {mode === 'verifyEmail' ? 'ইমেইল যাচাই' : 'নতুন পাসওয়ার্ড সেট করুন'}
        </h1>

        {loading && (
          <div className="mt-6 flex items-center justify-center gap-2 text-[14px] text-[#52525B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#C90016]" />
            লিংক যাচাই করা হচ্ছে...
          </div>
        )}

        {!loading && doneMessage && (
          <div className="mt-5 space-y-4 text-center">
            <div className="flex items-start gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-3 text-left text-[13.5px] font-medium text-[#166534]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
              <span>{doneMessage}</span>
            </div>
            <Link
              to="/connect/login"
              className="inline-flex h-[44px] w-full items-center justify-center rounded-xl bg-[#C90016] px-5 text-[14.5px] font-semibold text-white hover:bg-[#A80012]"
            >
              লগইন করুন
            </Link>
          </div>
        )}

        {!loading && !doneMessage && mode !== 'verifyEmail' && verifiedEmail && (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <p className="text-center text-[13.5px] text-[#52525B]">
              <span className="font-brand font-semibold text-[#18181B]">{verifiedEmail}</span>{' '}
              এর জন্য নতুন পাসওয়ার্ড লিখুন।
            </p>

            <div>
              <label
                htmlFor="rc-reset-pass"
                className="mb-1.5 block text-[13px] font-semibold text-[#18181B]"
              >
                নতুন পাসওয়ার্ড
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                <input
                  id="rc-reset-pass"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="কমপক্ষে ৮ অক্ষর"
                  className="h-[44px] w-full rounded-xl border border-[#DFDBD5] pr-11 pl-10 text-[14px] focus:border-[#C90016] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label={showPass ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                  className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#71717A]"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="rc-reset-confirm"
                className="mb-1.5 block text-[13px] font-semibold text-[#18181B]"
              >
                নতুন পাসওয়ার্ড নিশ্চিত করুন
              </label>
              <input
                id="rc-reset-confirm"
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="একই পাসওয়ার্ড আবার লিখুন"
                className="h-[44px] w-full rounded-xl border border-[#DFDBD5] px-3.5 text-[14px] focus:border-[#C90016] focus:outline-none"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[#FDF2F3] px-3.5 py-2.5 text-[13px] font-medium text-[#C90016]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C90016] px-5 text-[15px] font-semibold text-white hover:bg-[#A80012] disabled:opacity-70"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              পাসওয়ার্ড সংরক্ষণ করুন
            </button>
          </form>
        )}

        {!loading && !doneMessage && error && (!verifiedEmail || mode === 'verifyEmail') && (
          <div className="mt-5 space-y-4 text-center">
            <p
              role="alert"
              className="rounded-xl bg-[#FDF2F3] px-3.5 py-2.5 text-[13px] font-medium text-[#C90016]"
            >
              {error}
            </p>
            <Link
              to="/connect/forgot-password"
              className="inline-flex h-[44px] w-full items-center justify-center rounded-xl border border-[#DFDBD5] px-5 text-[14px] font-semibold text-[#18181B] hover:bg-[#FAF9F7]"
            >
              নতুন লিংকের জন্য অনুরোধ করুন
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
