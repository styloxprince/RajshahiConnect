import { Briefcase, MapPin, MessageCircle, UserCheck, UserPlus, Clock, Ban, Flag } from 'lucide-react';
import type { RcPublicProfile } from '../types';
import { formatRelativeTimeBn, isRecentlyActive } from '../utils/rcHelpers';
import { RcAvatar } from './RcAvatar';

export type RcCardRelation =
  | 'none'
  | 'sent'
  | 'received'
  | 'connected';

interface RcProfileCardProps {
  profile: RcPublicProfile;
  distanceLabel?: string;
  relation: RcCardRelation;
  busy?: boolean;
  onConnect?: () => void;
  onAccept?: () => void;
  onOpenChat?: () => void;
  onCancel?: () => void;
  onBlock?: () => void;
  onReport?: () => void;
}

export function RcProfileCard({
  profile,
  distanceLabel,
  relation,
  busy = false,
  onConnect,
  onAccept,
  onOpenChat,
  onCancel,
  onBlock,
  onReport,
}: RcProfileCardProps) {
  const showOnline =
    profile.privacy.showOnlineStatus &&
    isRecentlyActive(profile.online, profile.lastActiveAtMs);
  const showLastActive =
    !showOnline &&
    profile.privacy.showLastActive &&
    profile.lastActiveAtMs > 0;

  return (
    <article className="flex flex-col rounded-2xl border border-[#E7E4DF] bg-white p-4 transition-colors hover:border-[#D5D0C8]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <RcAvatar
            name={profile.displayName}
            src={profile.photoUrl}
            size="lg"
            online={showOnline}
          />
          <div className="min-w-0">
            <h3 className="truncate text-[16px] leading-snug font-bold text-[#18181B]">
              {profile.displayName}
            </h3>
            <p className="font-brand truncate text-[12.5px] text-[#71717A]">
              @{profile.username}
              {showLastActive && (
                <span className="ml-1.5 font-sans text-[11px] text-[#71717A]">
                  · {formatRelativeTimeBn(profile.lastActiveAtMs)}
                </span>
              )}
            </p>
            {(distanceLabel || (profile.privacy.showLocation && profile.cityArea)) && (
              <p className="mt-1 flex items-center gap-1 truncate text-[12px] text-[#52525B]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                <span className="truncate">
                  {distanceLabel || profile.cityArea}
                </span>
              </p>
            )}
          </div>
        </div>

        {(onBlock || onReport) && (
          <div className="flex shrink-0 items-center gap-1">
            {onReport && (
              <button
                type="button"
                onClick={onReport}
                title="রিপোর্ট করুন"
                aria-label={`${profile.displayName} কে রিপোর্ট করুন`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#F4F2EF] hover:text-[#18181B]"
              >
                <Flag className="h-3.5 w-3.5" />
              </button>
            )}
            {onBlock && (
              <button
                type="button"
                onClick={onBlock}
                title="ব্লক করুন"
                aria-label={`${profile.displayName} কে ব্লক করুন`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#FDF2F3] hover:text-[#C90016]"
              >
                <Ban className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {profile.profession && (
        <p className="mt-2.5 flex items-center gap-1.5 truncate text-[12.5px] text-[#52525B]">
          <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
          <span className="truncate">{profile.profession}</span>
        </p>
      )}

      {profile.about && (
        <p className="mt-2 line-clamp-2 text-[13.5px] leading-[1.55] text-[#52525B]">
          {profile.about}
        </p>
      )}

      {profile.interests.length > 0 && (
        <p className="mt-2.5 truncate text-[12px] text-[#71717A]">
          {profile.interests.slice(0, 4).join(' · ')}
        </p>
      )}

      <div className="mt-4 pt-3 border-t border-[#EFECE8]">
        {relation === 'none' && onConnect && (
          <button
            type="button"
            disabled={busy || !profile.privacy.allowRequests}
            onClick={onConnect}
            className="inline-flex h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[#C90016] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#A80012] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {profile.privacy.allowRequests
              ? 'কানেকশন অনুরোধ পাঠান'
              : 'অনুরোধ বন্ধ রাখা আছে'}
          </button>
        )}

        {relation === 'sent' && (
          <div className="flex items-center gap-2">
            <span className="inline-flex h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F4F2EF] px-3 text-[13px] font-semibold text-[#52525B]">
              <Clock className="h-3.5 w-3.5" />
              অপেক্ষমাণ
            </span>
            {onCancel && (
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="inline-flex h-[40px] items-center justify-center rounded-xl border border-[#DFDBD5] bg-white px-3.5 text-[13px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
              >
                বাতিল
              </button>
            )}
          </div>
        )}

        {relation === 'received' && onAccept && (
          <button
            type="button"
            disabled={busy}
            onClick={onAccept}
            className="inline-flex h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[#C90016] px-4 text-[13.5px] font-semibold text-white hover:bg-[#A80012] disabled:opacity-60"
          >
            <UserCheck className="h-4 w-4" />
            অনুরোধ গ্রহণ করুন
          </button>
        )}

        {relation === 'connected' && onOpenChat && (
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[#DFDBD5] bg-white px-4 text-[13.5px] font-semibold text-[#18181B] hover:border-[#C90016] hover:text-[#C90016]"
          >
            <MessageCircle className="h-4 w-4" />
            বার্তা পাঠান
          </button>
        )}
      </div>
    </article>
  );
}
