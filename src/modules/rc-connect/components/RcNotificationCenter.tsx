import {
  Bell,
  Check,
  CheckCheck,
  Loader2,
  MessageCircle,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { RcAvatar } from './RcAvatar';
import type { RcConnectionRequest, RcNotification, RcPublicProfile } from '../types';
import { formatRelativeTimeBn } from '../utils/rcHelpers';

interface RcNotificationCenterProps {
  notifications: RcNotification[];
  receivedRequests?: RcConnectionRequest[];
  profiles: Record<string, RcPublicProfile>;
  loading: boolean;
  error: string | null;
  actionFeedback?: { type: 'ok' | 'err'; text: string } | null;
  busyId: string | null;
  markingAll: boolean;
  onRetry: () => void;
  onOpen: (notif: RcNotification) => void;
  onMarkRead: (notifId: string) => void;
  onMarkAllRead: () => void;
  onAcceptRequest?: (req: RcConnectionRequest, notifId?: string) => void;
  onDeclineRequest?: (req: RcConnectionRequest, notifId?: string) => void;
  onInspectRequest?: (req: RcConnectionRequest) => void;
}

function NotificationTypeBadge({ type }: { type: RcNotification['type'] }) {
  if (type === 'connection_request') {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FDF2F3] text-[#C90016]">
        <UserPlus className="h-3 w-3" strokeWidth={2.2} />
      </span>
    );
  }
  if (type === 'connection_accepted') {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F0FDF4] text-[#15803D]">
        <UserCheck className="h-3 w-3" strokeWidth={2.2} />
      </span>
    );
  }
  return (
    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
      <MessageCircle className="h-3 w-3" strokeWidth={2.2} />
    </span>
  );
}

export function RcNotificationCenter({
  notifications,
  receivedRequests = [],
  profiles,
  loading,
  error,
  actionFeedback,
  busyId,
  markingAll,
  onRetry,
  onOpen,
  onMarkRead,
  onMarkAllRead,
  onAcceptRequest,
  onDeclineRequest,
  onInspectRequest,
}: RcNotificationCenterProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  // Index live pending requests by pair ID and sender UID so notifications show live Accept/Decline actions
  const pendingById = new Map<string, RcConnectionRequest>();
  const pendingByFromUid = new Map<string, RcConnectionRequest>();
  receivedRequests.forEach((req) => {
    pendingById.set(req.id, req);
    pendingByFromUid.set(req.fromUid, req);
  });

  // Track which pending requests are already represented by a notification row (avoid duplicates)
  const representedRequestIds = new Set<string>();
  notifications.forEach((notif) => {
    if (notif.type === 'connection_request') {
      const matched = pendingById.get(notif.refId) || pendingByFromUid.get(notif.actorUid);
      if (matched) representedRequestIds.add(matched.id);
    }
  });

  const orphanPendingRequests = receivedRequests.filter(
    (req) => !representedRequestIds.has(req.id),
  );

  const hasAnyItems = notifications.length > 0 || orphanPendingRequests.length > 0;

  return (
    <section className="space-y-3" aria-label="নোটিফিকেশন সেন্টার">
      {/* Header & Mark All as Read */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13.5px] text-[#52525B]">
          {unreadCount > 0
            ? `আপনার ${unreadCount}টি অপঠিত নোটিফিকেশন রয়েছে`
            : receivedRequests.length > 0
              ? `${receivedRequests.length}টি অপেক্ষমাণ কানেকশন অনুরোধ`
              : 'সব নোটিফিকেশন পড়া হয়েছে'}
        </p>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={markingAll}
            onClick={onMarkAllRead}
            className="inline-flex h-[36px] items-center gap-1.5 rounded-xl border border-[#DFDBD5] bg-white px-3.5 text-[12.5px] font-semibold text-[#18181B] transition-colors hover:border-[#C90016] hover:text-[#C90016] disabled:opacity-60"
          >
            {markingAll ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCheck className="h-3.5 w-3.5" />
            )}
            সব পড়া হয়েছে করুন
          </button>
        )}
      </div>

      {/* Action Feedback */}
      {actionFeedback && (
        <div
          role={actionFeedback.type === 'err' ? 'alert' : 'status'}
          className={`rounded-xl px-3.5 py-2.5 text-[13px] font-medium ${
            actionFeedback.type === 'err'
              ? 'border border-[#F0D5D8] bg-[#FDF2F3] text-[#C90016]'
              : 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
          }`}
        >
          {actionFeedback.text}
        </div>
      )}

      {/* Pending requests without a corresponding notification document (no duplicate creation) */}
      {!loading && orphanPendingRequests.length > 0 && (
        <div className="space-y-2">
          <p className="text-[12px] font-semibold text-[#71717A]">
            অপেক্ষমাণ কানেকশন অনুরোধ ({orphanPendingRequests.length})
          </p>
          <div className="divide-y divide-[#EFECE8] overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white">
            {orphanPendingRequests.map((req) => {
              const sender = profiles[req.fromUid];
              const senderName = sender?.displayName || 'RC Connect সদস্য';
              const isBusy = busyId === req.id || markingAll;
              return (
                <div
                  key={req.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onInspectRequest?.(req)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onInspectRequest?.(req);
                    }
                  }}
                  className="flex cursor-pointer items-start gap-3 bg-[#FFF8F8] p-4 transition-colors hover:bg-[#FDF2F3]/80"
                >
                  <div className="relative shrink-0">
                    <RcAvatar name={senderName} src={sender?.photoUrl} size="md" />
                    <span className="absolute -right-0.5 -bottom-0.5 rounded-full ring-2 ring-white">
                      <NotificationTypeBadge type="connection_request" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] leading-[1.45] font-semibold text-[#18181B]">
                      <span className="font-bold">{senderName}</span>{' '}
                      <span className="text-[#52525B]">আপনাকে কানেকশন অনুরোধ পাঠিয়েছেন।</span>
                    </p>
                    <p className="mt-1 text-[12px] text-[#71717A]">
                      {formatRelativeTimeBn(req.createdAtMs)}
                    </p>
                    {req.note && (
                      <p className="mt-2 rounded-lg bg-white px-2.5 py-1.5 text-[12.5px] text-[#52525B] border border-[#EFECE8]">
                        “{req.note}”
                      </p>
                    )}
                    {onAcceptRequest && onDeclineRequest && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAcceptRequest(req);
                          }}
                          className="inline-flex h-[34px] items-center justify-center gap-1 rounded-lg bg-[#C90016] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#A80012] disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" />
                          গ্রহণ করুন
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeclineRequest(req);
                          }}
                          className="inline-flex h-[34px] items-center justify-center gap-1 rounded-lg border border-[#DFDBD5] bg-white px-3.5 text-[12.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
                        >
                          <X className="h-3.5 w-3.5" />
                          প্রত্যাখ্যান
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-[78px] animate-pulse rounded-2xl border border-[#E7E4DF] bg-white"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#F0D5D8] bg-[#FDF2F3] p-6 text-center"
        >
          <p className="text-[14px] font-semibold text-[#C90016]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex h-[38px] items-center justify-center rounded-xl bg-[#C90016] px-4 text-[13px] font-semibold text-white hover:bg-[#A80012]"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && !hasAnyItems && (
        <div className="rounded-2xl border border-[#E7E4DF] bg-white p-8 text-center">
          <Bell className="mx-auto h-7 w-7 text-[#71717A]" strokeWidth={1.7} />
          <h2 className="mt-3 text-[16px] font-bold text-[#18181B]">
            এখনো কোনো নোটিফিকেশন নেই
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-[13.5px] leading-[1.6] text-[#52525B]">
            নতুন কানেকশন অনুরোধ, অনুরোধ গ্রহণ বা নতুন বার্তা এলে এখানে রিয়েল-টাইমে দেখা যাবে।
          </p>
        </div>
      )}

      {/* Notification List */}
      {!loading && !error && notifications.length > 0 && (
        <div className="divide-y divide-[#EFECE8] overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white">
          {notifications.map((notif) => {
            const actor = profiles[notif.actorUid];
            const actorName = actor?.displayName || 'RC Connect সদস্য';
            const pendingReq =
              notif.type === 'connection_request'
                ? pendingById.get(notif.refId) || pendingByFromUid.get(notif.actorUid) || null
                : null;
            const isBusy =
              busyId === notif.id ||
              (pendingReq ? busyId === pendingReq.id : false) ||
              markingAll;

            return (
              <div
                key={notif.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpen(notif)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpen(notif);
                  }
                }}
                className={`flex cursor-pointer items-start gap-3 p-4 transition-colors ${
                  notif.read
                    ? 'bg-white hover:bg-[#FAF9F7]'
                    : 'bg-[#FFF8F8] hover:bg-[#FDF2F3]/80'
                }`}
              >
                <div className="relative shrink-0">
                  <RcAvatar name={actorName} src={actor?.photoUrl} size="md" />
                  <span className="absolute -right-0.5 -bottom-0.5 rounded-full ring-2 ring-white">
                    <NotificationTypeBadge type={notif.type} />
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`text-[14px] leading-[1.45] text-[#18181B] ${
                        notif.read ? 'font-normal' : 'font-semibold'
                      }`}
                    >
                      <span className="font-bold">{actorName}</span>{' '}
                      <span className="text-[#52525B]">{notif.text}</span>
                    </p>
                    {!notif.read && (
                      <span
                        className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#C90016]"
                        aria-label="অপঠিত"
                      />
                    )}
                  </div>

                  {pendingReq?.note && (
                    <p className="mt-2 rounded-lg border border-[#EFECE8] bg-white px-2.5 py-1.5 text-[12.5px] text-[#52525B]">
                      “{pendingReq.note}”
                    </p>
                  )}

                  {pendingReq && onAcceptRequest && onDeclineRequest && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.stopPropagation();
                          onAcceptRequest(pendingReq, notif.id);
                        }}
                        className="inline-flex h-[34px] items-center justify-center gap-1 rounded-lg bg-[#C90016] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#A80012] disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" />
                        গ্রহণ করুন
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeclineRequest(pendingReq, notif.id);
                        }}
                        className="inline-flex h-[34px] items-center justify-center gap-1 rounded-lg border border-[#DFDBD5] bg-white px-3.5 text-[12.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
                      >
                        <X className="h-3.5 w-3.5" />
                        প্রত্যাখ্যান
                      </button>
                    </div>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] text-[#71717A]">
                      {formatRelativeTimeBn(notif.createdAtMs)}
                    </span>

                    {!notif.read && !pendingReq && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.stopPropagation();
                          onMarkRead(notif.id);
                        }}
                        className="inline-flex h-[28px] items-center gap-1 rounded-lg border border-[#E7E4DF] bg-white px-2.5 text-[11.5px] font-semibold text-[#52525B] transition-colors hover:border-[#C90016] hover:text-[#C90016] disabled:opacity-60"
                      >
                        <Check className="h-3 w-3" />
                        পড়া হয়েছে
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-center text-[11.5px] text-[#71717A]">
        নোটিফিকেশন সম্পূর্ণ ব্যক্তিগত এবং শুধুমাত্র আপনি দেখতে পারেন।
      </p>
    </section>
  );
}
