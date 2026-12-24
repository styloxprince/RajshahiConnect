import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  changeRcPassword,
  hasPasswordProvider,
  isGoogleOnlyUser,
  linkEmailPasswordToCurrentUser,
  mapRcAuthErrorBn,
  refreshRcAuthUser,
  resendRcVerificationEmail,
  sendRcPasswordReset,
} from '../services/rcAuthService';
import {
  validateRcConfirmPassword,
  validateRcEmail,
  validateRcNewPassword,
} from '../utils/rcValidation';

interface RcAccountSecuritySectionProps {
  user: User;
  onAccountUpdated?: () => void;
}

export function RcAccountSecuritySection({
  user,
  onAccountUpdated,
}: RcAccountSecuritySectionProps) {
  const needsMigration = isGoogleOnlyUser(user);
  const canChangePassword = hasPasswordProvider(user);

  const [migEmail, setMigEmail] = useState(user.email || '');
  const [migPassword, setMigPassword] = useState('');
  const [migConfirm, setMigConfirm] = useState('');
  const [showMigPass, setShowMigPass] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showChangePass, setShowChangePass] = useState(false);

  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const handleLinkPassword = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const targetEmail = (user.email || migEmail).trim();
    const emailErr = validateRcEmail(targetEmail);
    if (emailErr) {
      setFeedback({ type: 'error', text: emailErr });
      return;
    }
    const passErr = validateRcNewPassword(migPassword);
    if (passErr) {
      setFeedback({ type: 'error', text: passErr });
      return;
    }
    const confirmErr = validateRcConfirmPassword(migPassword, migConfirm);
    if (confirmErr) {
      setFeedback({ type: 'error', text: confirmErr });
      return;
    }

    setBusy(true);
    try {
      await linkEmailPasswordToCurrentUser(targetEmail, migPassword);
      setMigPassword('');
      setMigConfirm('');
      setFeedback({
        type: 'ok',
        text: 'সফল! আপনার বিদ্যমান অ্যাকাউন্ট ও সকল ডেটা অক্ষুণ্ণ রেখে ইমেইল ও পাসওয়ার্ড যুক্ত করা হয়েছে। এখন থেকে আপনি ইমেইল ও পাসওয়ার্ড দিয়েই লগইন করতে পারবেন।',
      });
      onAccountUpdated?.();
    } catch (err) {
      setFeedback({ type: 'error', text: mapRcAuthErrorBn(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!currentPassword) {
      setFeedback({ type: 'error', text: 'বর্তমান পাসওয়ার্ড লিখুন।' });
      return;
    }
    const passErr = validateRcNewPassword(newPassword);
    if (passErr) {
      setFeedback({ type: 'error', text: passErr });
      return;
    }
    const confirmErr = validateRcConfirmPassword(newPassword, confirmNewPassword);
    if (confirmErr) {
      setFeedback({ type: 'error', text: confirmErr });
      return;
    }
    if (currentPassword === newPassword) {
      setFeedback({
        type: 'error',
        text: 'নতুন পাসওয়ার্ডটি বর্তমান পাসওয়ার্ডের চেয়ে ভিন্ন হতে হবে।',
      });
      return;
    }

    setBusy(true);
    try {
      await changeRcPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setFeedback({
        type: 'ok',
        text: 'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: mapRcAuthErrorBn(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!user.email) return;
    setResetBusy(true);
    setFeedback(null);
    try {
      await sendRcPasswordReset(user.email);
      setFeedback({
        type: 'ok',
        text: 'পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে।',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: mapRcAuthErrorBn(err) });
    } finally {
      setResetBusy(false);
    }
  };

  const handleResendVerify = async () => {
    setVerifyBusy(true);
    setFeedback(null);
    try {
      await resendRcVerificationEmail(user);
      setFeedback({
        type: 'ok',
        text: 'ভেরিফিকেশন ইমেইল পাঠানো হয়েছে। লিংকে ক্লিক করার পর পেজটি রিফ্রেশ করুন।',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: mapRcAuthErrorBn(err) });
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleRefreshVerify = async () => {
    setVerifyBusy(true);
    setFeedback(null);
    try {
      const updated = await refreshRcAuthUser();
      if (updated?.emailVerified) {
        setFeedback({ type: 'ok', text: 'আপনার ইমেইল যাচাই সম্পন্ন হয়েছে।' });
        onAccountUpdated?.();
      } else {
        setFeedback({
          type: 'error',
          text: 'ইমেইলটি এখনো যাচাই হয়নি। ইনবক্স/স্প্যাম ফোল্ডার পরীক্ষা করুন।',
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: mapRcAuthErrorBn(err) });
    } finally {
      setVerifyBusy(false);
    }
  };

  return (
    <section
      id="account-security"
      className="rounded-2xl border border-[#E7E4DF] bg-white p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <KeyRound className="h-4 w-4 text-[#C90016]" />
        <h2 className="text-[16px] font-bold text-[#18181B]">
          অ্যাকাউন্ট নিরাপত্তা ও পাসওয়ার্ড
        </h2>
      </div>

      {/* Private Email Status */}
      <div className="mt-3 flex flex-col gap-2 rounded-xl bg-[#FAF9F7] p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-[#71717A]">
            <Lock className="h-3 w-3" />
            লগইন ইমেইল (সম্পূর্ণ গোপন — পাবলিক প্রোফাইলে দেখানো হয় না)
          </p>
          <p className="font-brand mt-0.5 truncate text-[14px] font-semibold text-[#18181B]">
            {user.email || 'ইমেইল পাওয়া যায়নি'}
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 self-start rounded-lg px-2.5 py-1 text-[12px] font-semibold sm:self-center ${
            user.emailVerified
              ? 'bg-[#F0FDF4] text-[#15803D]'
              : 'bg-[#FFFBEB] text-[#B45309]'
          }`}
        >
          {user.emailVerified ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              যাচাইকৃত
            </>
          ) : (
            <>
              <AlertTriangle className="h-3.5 w-3.5" />
              যাচাই বাকি
            </>
          )}
        </span>
      </div>

      {!user.emailVerified && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={verifyBusy}
            onClick={() => void handleResendVerify()}
            className="rounded-lg border border-[#DFDBD5] px-3 py-1.5 text-[12.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
          >
            ভেরিফিকেশন ইমেইল পাঠান
          </button>
          <button
            type="button"
            disabled={verifyBusy}
            onClick={() => void handleRefreshVerify()}
            className="rounded-lg border border-[#DFDBD5] px-3 py-1.5 text-[12.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
          >
            স্ট্যাটাস রিফ্রেশ করুন
          </button>
        </div>
      )}

      {/* Existing Google-only User Migration Form */}
      {needsMigration && (
        <div className="mt-4 rounded-xl border border-[#F3D1D5] bg-[#FFF8F8] p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C90016]" />
            <div>
              <h3 className="text-[14.5px] font-bold text-[#18181B]">
                ইমেইল ও পাসওয়ার্ড সেট করে অ্যাকাউন্ট স্থানান্তর করুন
              </h3>
              <p className="mt-1 text-[13px] leading-[1.55] text-[#52525B]">
                RC Connect এখন শুধুমাত্র ইমেইল ও পাসওয়ার্ডে লগইন সমর্থন করে। নিচে একটি
                পাসওয়ার্ড সেট করলে আপনার বর্তমান UID, প্রোফাইল, কানেকশন, চ্যাট ও বার্তা
                কোনো কিছু না হারিয়েই একই অ্যাকাউন্টে যুক্ত থাকবে।
              </p>
            </div>
          </div>

          <form onSubmit={handleLinkPassword} noValidate className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="rc-mig-email"
                className="mb-1 block text-[12.5px] font-semibold text-[#18181B]"
              >
                অ্যাকাউন্ট ইমেইল
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                <input
                  id="rc-mig-email"
                  type="email"
                  value={user.email || migEmail}
                  readOnly={Boolean(user.email)}
                  onChange={(e) => setMigEmail(e.target.value)}
                  className="font-brand h-[42px] w-full rounded-lg border border-[#DFDBD5] bg-[#FAF9F7] pr-3 pl-9 text-[13.5px] text-[#18181B] focus:border-[#C90016] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="rc-mig-pass"
                  className="mb-1 block text-[12.5px] font-semibold text-[#18181B]"
                >
                  নতুন পাসওয়ার্ড
                </label>
                <div className="relative">
                  <input
                    id="rc-mig-pass"
                    type={showMigPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={migPassword}
                    onChange={(e) => setMigPassword(e.target.value)}
                    placeholder="কমপক্ষে ৮ অক্ষর"
                    className="h-[42px] w-full rounded-lg border border-[#DFDBD5] bg-white pr-10 pl-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowMigPass((p) => !p)}
                    aria-label={showMigPass ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                    className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center text-[#71717A]"
                  >
                    {showMigPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label
                  htmlFor="rc-mig-confirm"
                  className="mb-1 block text-[12.5px] font-semibold text-[#18181B]"
                >
                  পাসওয়ার্ড নিশ্চিত করুন
                </label>
                <input
                  id="rc-mig-confirm"
                  type={showMigPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={migConfirm}
                  onChange={(e) => setMigConfirm(e.target.value)}
                  placeholder="একই পাসওয়ার্ড আবার লিখুন"
                  className="h-[42px] w-full rounded-lg border border-[#DFDBD5] bg-white px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#C90016] px-4 text-[13.5px] font-semibold text-white hover:bg-[#A80012] disabled:opacity-70 sm:w-auto"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              পাসওয়ার্ড যুক্ত করে অ্যাকাউন্ট সুরক্ষিত করুন
            </button>
          </form>
        </div>
      )}

      {/* Password Change Form (for users who have Email & Password linked) */}
      {canChangePassword && (
        <form onSubmit={handleChangePassword} noValidate className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-bold text-[#18181B]">পাসওয়ার্ড পরিবর্তন করুন</h3>
            <button
              type="button"
              onClick={() => setShowChangePass((p) => !p)}
              className="text-[12px] font-semibold text-[#52525B] hover:text-[#18181B]"
            >
              {showChangePass ? 'লুকান' : 'দেখুন'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="rc-cur-pass"
                className="mb-1 block text-[12.5px] font-semibold text-[#18181B]"
              >
                বর্তমান পাসওয়ার্ড
              </label>
              <input
                id="rc-cur-pass"
                type={showChangePass ? 'text' : 'password'}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="বর্তমান পাসওয়ার্ড"
                className="h-[40px] w-full rounded-lg border border-[#DFDBD5] bg-white px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="rc-new-pass"
                className="mb-1 block text-[12.5px] font-semibold text-[#18181B]"
              >
                নতুন পাসওয়ার্ড
              </label>
              <input
                id="rc-new-pass"
                type={showChangePass ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="কমপক্ষে ৮ অক্ষর"
                className="h-[40px] w-full rounded-lg border border-[#DFDBD5] bg-white px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="rc-confirm-new-pass"
                className="mb-1 block text-[12.5px] font-semibold text-[#18181B]"
              >
                নতুন পাসওয়ার্ড নিশ্চিত
              </label>
              <input
                id="rc-confirm-new-pass"
                type={showChangePass ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="আবার লিখুন"
                className="h-[40px] w-full rounded-lg border border-[#DFDBD5] bg-white px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-[40px] items-center justify-center gap-2 rounded-xl bg-[#C90016] px-4 text-[13.5px] font-semibold text-white hover:bg-[#A80012] disabled:opacity-70"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              পাসওয়ার্ড আপডেট করুন
            </button>
            <button
              type="button"
              disabled={resetBusy}
              onClick={() => void handleSendResetEmail()}
              className="inline-flex h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#DFDBD5] px-3.5 text-[13px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
            >
              {resetBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              রিসেট ইমেইল পাঠান
            </button>
          </div>
        </form>
      )}

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-4 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-[13px] leading-[1.5] font-medium ${
            feedback.type === 'ok'
              ? 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
              : 'bg-[#FDF2F3] text-[#C90016]'
          }`}
        >
          {feedback.type === 'ok' && (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </section>
  );
}
