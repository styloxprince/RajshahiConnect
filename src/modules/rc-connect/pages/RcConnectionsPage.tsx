import { useEffect, useState } from 'react';
import { Clock, Compass, MessageCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { RcAvatar } from '../components/RcAvatar';
import {
  cancelSentRequest,
  subscribeSentRequests,
} from '../services/rcConnectionService';
import { getPublicProfilesByIds } from '../services/rcProfileService';
import type {
  RcConnectionRequest,
  RcConversation,
  RcPublicProfile,
} from '../types';
import {
  formatRelativeTimeBn,
  getOtherParticipant,
  isRecentlyActive,
} from '../utils/rcHelpers';

type ConnectionsTab = 'chats' | 'sent';

interface RcConnectionsPageProps {
  conversations: RcConversation[];
  conversationsLoading: boolean;
}

const VALID_TABS: ConnectionsTab[] = ['chats', 'sent'];

export function RcConnectionsPage({
  conversations,
  conversationsLoading,
}: RcConnectionsPageProps) {
  const { user } = useAuth();
  const myUid = user?.uid || '';
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTabParam = searchParams.get('tab') as ConnectionsTab | null;
  const [tab, setTab] = useState<ConnectionsTab>(
    initialTabParam && VALID_TABS.includes(initialTabParam) ? initialTabParam : 'chats',
  );
  const [sent, setSent] = useState<RcConnectionRequest[]>([]);
  const [profiles, setProfiles] = useState<Record<string, RcPublicProfile>>({});
  const [sentLoading, setSentLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const totalUnread = conversations.reduce(
    (sum, c) => sum + (myUid ? c.unreadCount[myUid] || 0 : 0),
    0,
  );

  useEffect(() => {
    const paramTab = searchParams.get('tab') as ConnectionsTab | null;
    if (paramTab && VALID_TABS.includes(paramTab)) {
      setTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!myUid) return;
    setSentLoading(true);
    const unsubSent = subscribeSentRequests(
      (items) => {
        setSent(items);
        setSentLoading(false);
      },
      () => {
        setSentLoading(false);
        setFeedback({
          type: 'err',
          text: 'পাঠানো অনুরোধের তালিকা লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।',
        });
      },
    );

    return () => unsubSent();
  }, [myUid]);

  // Fetch any newly appearing related user profiles cleanly
  useEffect(() => {
    if (!myUid) return;
    const ids = new Set<string>();
    sent.forEach((r) => ids.add(r.toUid));
    conversations.forEach((c) => ids.add(getOtherParticipant(c.participants, myUid)));

    const missing = Array.from(ids).filter((uid) => uid && !profiles[uid]);
    if (missing.length === 0) return;

    let active = true;
    void (async () => {
      try {
        const fetched = await getPublicProfilesByIds(missing);
        if (active && Object.keys(fetched).length > 0) {
          setProfiles((prev) => ({ ...prev, ...fetched }));
        }
      } catch {
        // Non-blocking enrichment
      }
    })();
    return () => {
      active = false;
    };
  }, [sent, conversations, myUid, profiles]);

  const handleCancel = async (req: RcConnectionRequest) => {
    setBusyId(req.id);
    setFeedback(null);
    try {
      await cancelSentRequest(req);
      setFeedback({ type: 'ok', text: 'পাঠানো অনুরোধ বাতিল করা হয়েছে।' });
    } catch {
      setFeedback({ type: 'err', text: 'অনুরোধ বাতিল করা যায়নি।' });
    } finally {
      setBusyId(null);
    }
  };

  const selectTab = (next: ConnectionsTab) => {
    setTab(next);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', next);
    nextParams.delete('highlight');
    setSearchParams(nextParams, { replace: true });
  };

  const tabs: { id: ConnectionsTab; label: string; badge: number }[] = [
    { id: 'chats', label: 'চ্যাট', badge: totalUnread },
    { id: 'sent', label: 'পাঠানো', badge: sent.length },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-bold text-[#18181B] sm:text-[26px]">
          Connections
        </h1>
      </div>

      {/* Sub-tabs */}
      <div
        className="flex gap-1.5 overflow-x-auto border-b border-[#E7E4DF] pb-px"
        role="tablist"
        aria-label="কানেকশন বিভাগসমূহ"
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-[13.5px] font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'border-[#C90016] text-[#C90016]'
                  : 'border-transparent text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span
                  className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10.5px] leading-[18px] font-bold tabular-nums ${
                    item.id === 'chats'
                      ? 'bg-[#C90016] text-white'
                      : 'bg-[#EFECE8] text-[#52525B]'
                  }`}
                >
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-2.5 text-[13.5px] font-medium ${
            feedback.type === 'err'
              ? 'border border-[#F0D5D8] bg-[#FDF2F3] text-[#C90016]'
              : 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* TAB 1: Private Chats */}
      {tab === 'chats' && (
        <section className="space-y-2.5">
          {conversationsLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-[74px] animate-pulse rounded-2xl border border-[#E7E4DF] bg-white"
                />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="rounded-2xl border border-[#E7E4DF] bg-white p-8 text-center">
              <MessageCircle className="mx-auto h-7 w-7 text-[#C90016]" strokeWidth={1.7} />
              <h2 className="mt-3 text-[16px] font-bold text-[#18181B]">
                এখনো কোনো ব্যক্তিগত চ্যাট শুরু হয়নি
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-[13.5px] leading-[1.6] text-[#52525B]">
                পারস্পরিক সম্মতিতে কানেকশন অনুরোধ গ্রহণ হলেই এখানে আপনার ব্যক্তিগত চ্যাট দেখা যাবে।
              </p>
              <Link
                to="/connect/nearby"
                className="mt-4 inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-[#C90016] px-5 text-[14px] font-semibold text-white hover:bg-[#A80012]"
              >
                <Compass className="h-4 w-4" />
                Nearby মানুষ দেখুন
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE8] overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white">
              {conversations.map((conv) => {
                const otherUid = getOtherParticipant(conv.participants, myUid);
                const other = profiles[otherUid];
                const unread = conv.unreadCount[myUid] || 0;
                const online = Boolean(
                  other?.privacy.showOnlineStatus &&
                    isRecentlyActive(other.online, other.lastActiveAtMs),
                );
                return (
                  <Link
                    key={conv.id}
                    to={`/connect/chats/${conv.id}`}
                    className="flex items-center gap-3.5 p-4 transition-colors hover:bg-[#FAF9F7]"
                  >
                    <RcAvatar
                      name={other?.displayName || 'সদস্য'}
                      src={other?.photoUrl}
                      size="md"
                      online={online}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[15px] font-bold text-[#18181B]">
                          {other?.displayName || 'RC Connect সদস্য'}
                        </p>
                        <span className="shrink-0 text-[11.5px] text-[#71717A] tabular-nums">
                          {formatRelativeTimeBn(conv.lastMessageAtMs)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-[13.5px] ${
                            unread > 0
                              ? 'font-semibold text-[#18181B]'
                              : 'text-[#52525B]'
                          }`}
                        >
                          {conv.lastMessageText || 'কথোপকথন শুরু করুন...'}
                        </p>
                        {unread > 0 && (
                          <span className="inline-flex min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#C90016] px-1.5 text-[11px] leading-[20px] font-bold text-white tabular-nums">
                            {unread > 99 ? '99+' : unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Sent Requests */}
      {tab === 'sent' && (
        <section className="space-y-3">
          {sentLoading ? (
            <div className="h-32 animate-pulse rounded-2xl border border-[#E7E4DF] bg-white" />
          ) : sent.length === 0 ? (
            <div className="rounded-2xl border border-[#E7E4DF] bg-white p-8 text-center">
              <Clock className="mx-auto h-7 w-7 text-[#71717A]" strokeWidth={1.7} />
              <h2 className="mt-3 text-[16px] font-bold text-[#18181B]">
                কোনো অপেক্ষমাণ অনুরোধ নেই
              </h2>
              <p className="mt-1 text-[13.5px] text-[#52525B]">
                Nearby থেকে আপনি কাউকে অনুরোধ পাঠালে তা এখানে দেখা যাবে।
              </p>
            </div>
          ) : (
            sent.map((req) => {
              const target = profiles[req.toUid];
              const name = target?.displayName || 'RC Connect সদস্য';
              return (
                <article
                  key={req.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7E4DF] bg-white p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <RcAvatar name={name} src={target?.photoUrl} size="md" />
                    <div className="min-w-0">
                      <h3 className="truncate text-[15px] font-bold text-[#18181B]">
                        {name}
                      </h3>
                      <p className="text-[12px] text-[#71717A]">
                        অপেক্ষমাণ · {formatRelativeTimeBn(req.createdAtMs)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleCancel(req)}
                    className="shrink-0 rounded-lg border border-[#DFDBD5] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
                  >
                    বাতিল
                  </button>
                </article>
              );
            })
          )}
        </section>
      )}
    </div>
  );
}
