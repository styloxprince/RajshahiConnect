import { useEffect } from 'react';
import {
  Ban,
  Check,
  Flag,
  MapPin,
  MessageCircle,
  UserMinus,
  X,
} from 'lucide-react';
import { RcAvatar } from './RcAvatar';
import type { RcConnectionRequest, RcPublicProfile } from '../types';
import { formatRelativeTimeBn, isRecentlyActive } from '../utils/rcHelpers';

interface RcUserProfileModalProps {
  open: boolean;
  profile: RcPublicProfile | null;
  fallbackName?: string;
  loading?: boolean;
  pendingRequest?: RcConnectionRequest | null;
  connected?: boolean;
  busy?: boolean;
  onClose: () => void;
  onAcceptRequest?: (req: RcConnectionRequest) => void;
  onDeclineRequest?: (req: RcConnectionRequest) => void;
  onOpenChat?: () => void;
  onRemoveConnection?: () => void;
  onReport?: () => void;
  onBlock?: () => void;
}

export function RcUserProfileModal({
  open,
  profile,
  fallbackName = 'RC Connect সদস্য',
  loading = false,
  pendingRequest,
  connected = false,
  busy = false,
  onClose,
  onAcceptRequest,
  onDeclineRequest,
  onOpenChat,
  onRemoveConnection,
  onReport,
  onBlock,
}: RcUserProfileModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const displayName = profile?.displayName || fallbackName;
  const showOnline = Boolean(
    profile?.privacy.showOnlineStatus &&
      isRecentlyActive(profile.online, profile.lastActiveAtMs),
  );
  const showLastActive = Boolean(
    !showOnline &&
      profile?.privacy.showLastActive &&
      profile.lastActiveAtMs > 0,
  );
  const showLocation = Boolean(profile?.privacy.showLocation && profile.cityArea);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${displayName} প্রোফাইল`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl border border-[#E7E4DF] bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <RcAvatar
              name={displayName}
              src={profile?.photoUrl}
              size="lg"
              online={showOnline}
            />
            <div className="min-w-0">
              <h3 className="truncate text-[18px] leading-snug font-bold text-[#18181B]">
                {loading ? 'লোড হচ্ছে...' : displayName}
              </h3>
              {profile?.username && (
                <p className="font-brand truncate text-[13px] text-[#71717A]">
                  @{profile.username}
                </p>
              )}
              {(showOnline || showLastActive) && (
                <p className="mt-0.5 text-[12px] text-[#52525B]">
                  {showOnline
                    ? 'এখন অনলাইনে আছেন'
                    : `সর্বশেষ সক্রিয়: ${formatRelativeTimeBn(profile!.lastActiveAtMs)}`}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F2EF] hover:text-[#18181B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {showLocation && (
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#FAF9F7] px-3 py-1.5 text-[13px] text-[#52525B]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C90016]" />
            <span>{profile!.cityArea}</span>
          </p>
        )}

        {pendingRequest?.note && (
          <div className="mt-4 rounded-xl border border-[#EFECE8] bg-[#FAF9F7] p-3">
            <p className="text-[11.5px] font-semibold text-[#71717A]">অনুরোধের বার্তা</p>
            <p className="mt-1 text-[13.5px] leading-[1.55] text-[#18181B]">
              “{pendingRequest.note}”
            </p>
          </div>
        )}

        {/* Action buttons */}
        {pendingRequest && onAcceptRequest && onDeclineRequest && (
          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => onAcceptRequest(pendingRequest)}
              className="inline-flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C90016] px-4 text-[13.5px] font-semibold text-white hover:bg-[#A80012] disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              গ্রহণ করুন
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onDeclineRequest(pendingRequest)}
              className="inline-flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#DFDBD5] bg-white px-4 text-[13.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
            >
              <X className="h-4 w-4" />
              প্রত্যাখ্যান
            </button>
          </div>
        )}

        {connected && (onOpenChat || onRemoveConnection) && (
          <div className="mt-5 flex items-center gap-2.5">
            {onOpenChat && (
              <button
                type="button"
                disabled={busy}
                onClick={onOpenChat}
                className="inline-flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C90016] px-4 text-[13.5px] font-semibold text-white hover:bg-[#A80012] disabled:opacity-60"
              >
                <MessageCircle className="h-4 w-4" />
                চ্যাট শুরু করুন
              </button>
            )}
            {onRemoveConnection && (
              <button
                type="button"
                disabled={busy}
                onClick={onRemoveConnection}
                className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#DFDBD5] bg-white px-4 text-[13.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
              >
                <UserMinus className="h-4 w-4" />
                সরান
              </button>
            )}
          </div>
        )}

        {(onReport || onBlock) && (
          <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#EFECE8] pt-3">
            {onReport && (
              <button
                type="button"
                disabled={busy}
                onClick={onReport}
                className="inline-flex h-[34px] items-center gap-1.5 rounded-lg border border-[#E7E4DF] px-3 text-[12.5px] font-medium text-[#52525B] hover:bg-[#FAF9F7] disabled:opacity-60"
              >
                <Flag className="h-3.5 w-3.5" />
                রিপোর্ট
              </button>
            )}
            {onBlock && (
              <button
                type="button"
                disabled={busy}
                onClick={onBlock}
                className="inline-flex h-[34px] items-center gap-1.5 rounded-lg border border-[#F0D5D8] px-3 text-[12.5px] font-medium text-[#C90016] hover:bg-[#FDF2F3] disabled:opacity-60"
              >
                <Ban className="h-3.5 w-3.5" />
                ব্লক
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
