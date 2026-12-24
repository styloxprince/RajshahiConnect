import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  logoutRcAccount,
  mapRcAuthErrorBn,
  refreshRcAuthUser,
  resendRcVerificationEmail,
} from '../services/rcAuthService';

interface RcEmailVerifyGateProps {
  email: string;
  onVerified: () => void;
}

export function RcEmailVerifyGate({ email, onVerified }: RcEmailVerifyGateProps) {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null,
  );

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleCheckVerified = async () => {
    setChecking(true);
    setMessage(null);
    try {
      const updated = await refreshRcAuthUser();
      if (updated?.emailVerified) {
        onVerified();
      } else {
        setMessage({
          type: 'error',
          text: 'ইমেইলটি এখনো যাচাই হয়নি। অনুগ্রহ করে ইনবক্স বা স্প্যাম ফোল্ডারের লিংকে ক্লিক করে আবার চেষ্টা করুন।',
        });
      }
    } catch (err) {
      setMessage({ type: 'error', text: mapRcAuthErrorBn(err) });
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setMessage(null);
    try {
      await resendRcVerificationEmail();
      setCooldown(60);
      setMessage({
        type: 'ok',
        text: 'নতুন ভেরিফিকেশন ইমেইল পাঠানো হয়েছে। অনুগ্রহ করে আপনার ইনবক্স ও স্প্যাম ফোল্ডার দেখুন।',
      });
    } catch (err) {
      setMessage({ type: 'error', text: mapRcAuthErrorBn(err) });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-2 py-8 sm:px-4">
      <div className="w-full rounded-2xl border border-[#E7E4DF] bg-white p-6 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF2F3] text-[#C90016]">
          <MailCheck className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-[22px] font-bold text-[#18181B]">
          আপনার ইমেইল যাচাই করুন
        </h1>
        <p className="mt-2 text-[14px] leading-[1.6] text-[#52525B]">
          RC Connect ব্যবহারের জন্য নিচের ইমেইল ঠিকানায় পাঠানো ভেরিফিকেশন লিংকে ক্লিক করুন:
        </p>
        <p className="font-brand mt-2 rounded-lg bg-[#FAF9F7] px-3 py-2 text-[13.5px] font-semibold text-[#18181B] break-all">
          {email}
        </p>

        {message && (
          <div
            role={message.type === 'error' ? 'alert' : 'status'}
            className={`mt-4 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-left text-[13px] leading-[1.5] font-medium ${
              message.type === 'ok'
                ? 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                : 'bg-[#FDF2F3] text-[#C90016]'
            }`}
          >
            {message.type === 'ok' && (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={checking}
            onClick={() => void handleCheckVerified()}
            className="inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C90016] px-5 text-[14.5px] font-semibold text-white transition-colors hover:bg-[#A80012] disabled:opacity-70"
          >
            {checking ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            ভেরিফিকেশন সম্পন্ন করেছি
          </button>

          <button
            type="button"
            disabled={resending || cooldown > 0}
            onClick={() => void handleResend()}
            className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#DFDBD5] bg-white px-4 text-[13.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {resending && <Loader2 className="h-4 w-4 animate-spin" />}
            {cooldown > 0
              ? `আবার পাঠান (${cooldown} সেকেন্ড পরে)`
              : 'আবার ভেরিফিকেশন ইমেইল পাঠান'}
          </button>

          <button
            type="button"
            onClick={() =>
              void logoutRcAccount().then(() =>
                navigate('/connect', { replace: true }),
              )
            }
            className="inline-flex h-[40px] w-full items-center justify-center gap-1.5 text-[13px] font-medium text-[#52525B] hover:text-[#18181B]"
          >
            <LogOut className="h-3.5 w-3.5" />
            অন্য ইমেইল দিয়ে লগইন করুন (লগআউট)
          </button>
        </div>
      </div>
    </div>
  );
}
