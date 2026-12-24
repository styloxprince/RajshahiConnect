import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Compass,
  MapPin,
  MessageCircle,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { RcAvatar } from '../components/RcAvatar';
import { RcIcebreakers } from '../components/RcIcebreakers';
import { getPublicProfilesByIds } from '../services/rcProfileService';
import type {
  RcConnectionRequest,
  RcConversation,
  RcNotification,
  RcPublicProfile,
} from '../types';
import {
  formatRelativeTimeBn,
  getOtherParticipant,
  isValidRajshahiArea,
} from '../utils/rcHelpers';

interface RcHomePageProps {
  profile: RcPublicProfile | null;
  conversations: RcConversation[];
  receivedRequests: RcConnectionRequest[];
  notifications: RcNotification[];
  unreadMessageCount: number;
  unreadNotificationCount: number;
  onOpenNotifications: () => void;
}

export function RcHomePage({
  profile,
  conversations,
  receivedRequests,
  notifications,
  unreadMessageCount,
  unreadNotificationCount,
  onOpenNotifications,
}: RcHomePageProps) {
  const { user } = useAuth();
  const myUid = user?.uid || '';
  const [relatedProfiles, setRelatedProfiles] = useState<Record<string, RcPublicProfile>>({});

  useEffect(() => {
    if (!myUid || !profile) return;
    const ids = new Set<string>();
    receivedRequests.slice(0, 3).forEach((r) => ids.add(r.fromUid));
    conversations.slice(0, 3).forEach((c) => ids.add(getOtherParticipant(c.participants, myUid)));
    const missing = Array.from(ids).filter((id) => id && !relatedProfiles[id]);
    if (missing.length === 0) return;

    let active = true;
    void (async () => {
      try {
        const fetched = await getPublicProfilesByIds(missing);
        if (active && Object.keys(fetched).length > 0) {
          setRelatedProfiles((prev) => ({ ...prev, ...fetched }));
        }
      } catch {
        // Non-blocking enrichment
      }
    })();
    return () => {
      active = false;
    };
  }, [myUid, profile?.uid, receivedRequests, conversations, relatedProfiles]);

  const recentChats = conversations.slice(0, 3);
  const recentPending = receivedRequests.slice(0, 3);
  const hasInvalidArea = Boolean(profile && !isValidRajshahiArea(profile.cityArea));
  const hasRealActivity = recentPending.length > 0 || recentChats.length > 0;

  return (
    <div className="space-y-6">
      {/* Welcome / Header Section */}
      <section className="rounded-2xl border border-[#EFE3E5] bg-[linear-gradient(135deg,#FFFFFF_0%,#FFF7F7_55%,#FDEBED_100%)] p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <RcAvatar
              name={profile?.displayName || 'RC'}
              src={profile?.photoUrl}
              size="lg"
              online={Boolean(profile?.privacy.showOnlineStatus)}
              className="ring-2 ring-white"
            />
            <div className="min-w-0">
              <h1 className="truncate text-[22px] leading-tight font-bold text-[#18181B] sm:text-[26px]">
                {profile ? `স্বাগতম, ${profile.displayName}` : 'স্বাগতম'}
              </h1>
              {profile?.cityArea && (
                <p className="mt-1 flex items-center gap-1 text-[13px] text-[#52525B]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C90016]" />
                  <span className="truncate">{profile.cityArea}</span>
                </p>
              )}
            </div>
          </div>

          <Link
            to={profile ? '/connect/nearby' : '/connect/onboarding'}
            className="inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#C90016] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#A80012]"
          >
            {profile ? (
              <>
                <Compass className="h-4 w-4" />
                Nearby মানুষ খুঁজুন
              </>
            ) : (
              <>
                প্রোফাইল সম্পন্ন করুন
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Link>
        </div>
      </section>

      {/* Profile Completion Reminder (only shown when genuinely incomplete) */}
      {!profile && (
        <section
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-[#F3D1D5] bg-[#FFF8F8] p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#C90016]" />
            <div>
              <h2 className="text-[15.5px] font-bold text-[#18181B]">
                আপনার প্রোফাইলটি এখনো সম্পন্ন হয়নি
              </h2>
              <p className="mt-0.5 text-[13.5px] text-[#52525B]">
                আশেপাশের মানুষের সাথে পরিচিত হতে ও চ্যাট শুরু করতে মৌলিক প্রোফাইল তথ্য সম্পন্ন করুন।
              </p>
            </div>
          </div>
          <Link
            to="/connect/onboarding"
            className="inline-flex h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#C90016] px-4 text-[13.5px] font-semibold text-white hover:bg-[#A80012]"
          >
            প্রোফাইল সম্পন্ন করুন
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      )}

      {/* Gentle reminder only if legacy profile area is outside Rajshahi City (never auto-redirects) */}
      {profile && hasInvalidArea && (
        <section
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-[13.5px] text-[#92400E]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Nearby সুবিধা ব্যবহার করতে প্রোফাইল সম্পাদনা করে রাজশাহী শহরের একটি এলাকা নির্বাচন করুন।
            </span>
          </div>
          <Link
            to="/connect/profile/edit"
            className="inline-flex h-[36px] shrink-0 items-center justify-center rounded-lg border border-[#F59E0B] bg-white px-3.5 text-[13px] font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
          >
            এলাকা নির্বাচন করুন
          </Link>
        </section>
      )}

      {/* Primary Shortcuts */}
      <section aria-label="Meet People দ্রুত নেভিগেশন">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Link
            to="/connect/nearby"
            className="group flex flex-col justify-between rounded-2xl border border-[#E7E4DF] bg-white p-4 transition-colors hover:border-[#C90016]/45"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F3DCE0] bg-[#FFF7F7] text-[#C90016] transition-colors group-hover:bg-[#C90016] group-hover:text-white">
              <Compass className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="mt-3">
              <p className="text-[14.5px] font-bold text-[#18181B]">Nearby</p>
              <p className="mt-0.5 text-[12px] text-[#71717A]">আশেপাশের মানুষ</p>
            </div>
          </Link>

          <Link
            to="/connect/connections"
            className="group flex flex-col justify-between rounded-2xl border border-[#E7E4DF] bg-white p-4 transition-colors hover:border-[#C90016]/45"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F3DCE0] bg-[#FFF7F7] text-[#C90016] transition-colors group-hover:bg-[#C90016] group-hover:text-white">
              <Users className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="mt-3">
              <p className="text-[14.5px] font-bold text-[#18181B]">Connections</p>
              <p className="mt-0.5 text-[12px] text-[#71717A]">চ্যাট ও অনুরোধ</p>
            </div>
          </Link>

          <Link
            to="/connect/connections?tab=chats"
            className="group flex flex-col justify-between rounded-2xl border border-[#E7E4DF] bg-white p-4 transition-colors hover:border-[#C90016]/45"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F3DCE0] bg-[#FFF7F7] text-[#C90016] transition-colors group-hover:bg-[#C90016] group-hover:text-white">
                <MessageCircle className="h-5 w-5" strokeWidth={1.8} />
              </span>
              {unreadMessageCount > 0 && (
                <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#C90016] px-1.5 text-[10.5px] leading-[20px] font-bold text-white tabular-nums">
                  {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                </span>
              )}
            </div>
            <div className="mt-3">
              <p className="text-[14.5px] font-bold text-[#18181B]">চ্যাট</p>
              <p className="mt-0.5 text-[12px] text-[#71717A]">
                {unreadMessageCount > 0 ? `${unreadMessageCount}টি অপঠিত` : 'ব্যক্তিগত বার্তা'}
              </p>
            </div>
          </Link>

          <Link
            to="/connect/profile"
            className="group flex flex-col justify-between rounded-2xl border border-[#E7E4DF] bg-white p-4 transition-colors hover:border-[#C90016]/45"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F3DCE0] bg-[#FFF7F7] text-[#C90016] transition-colors group-hover:bg-[#C90016] group-hover:text-white">
              <User className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="mt-3">
              <p className="text-[14.5px] font-bold text-[#18181B]">My Profile</p>
              <p className="mt-0.5 text-[12px] text-[#71717A]">প্রোফাইল ও প্রাইভেসি</p>
            </div>
          </Link>

          <button
            type="button"
            disabled={!profile}
            onClick={onOpenNotifications}
            className="group col-span-2 flex flex-col justify-between rounded-2xl border border-[#E7E4DF] bg-white p-4 text-left transition-colors hover:border-[#C90016]/45 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-1"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F3DCE0] bg-[#FFF7F7] text-[#C90016] transition-colors group-hover:bg-[#C90016] group-hover:text-white">
                <Bell className="h-5 w-5" strokeWidth={1.8} />
              </span>
              {unreadNotificationCount > 0 && (
                <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#C90016] px-1.5 text-[10.5px] leading-[20px] font-bold text-white tabular-nums">
                  {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                </span>
              )}
            </div>
            <div className="mt-3">
              <p className="text-[14.5px] font-bold text-[#18181B]">নোটিফিকেশন</p>
              <p className="mt-0.5 text-[12px] text-[#71717A]">
                {unreadNotificationCount > 0
                  ? `${unreadNotificationCount}টি নতুন`
                  : notifications.length > 0
                    ? 'সব পড়া হয়েছে'
                    : 'আপডেট দেখুন'}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Interactive Conversation Experiences */}
      <RcIcebreakers canChat={Boolean(profile)} />

      {/* Recent / Pending Connection Activity (100% real Firestore data) */}
      {profile && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Pending Requests */}
          <div className="rounded-2xl border border-[#E7E4DF] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#C90016]" />
                <h2 className="text-[16px] font-bold text-[#18181B]">
                  অপেক্ষমাণ অনুরোধ
                  {receivedRequests.length > 0 && (
                    <span className="ml-2 text-[13px] font-semibold text-[#C90016] tabular-nums">
                      ({receivedRequests.length})
                    </span>
                  )}
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenNotifications}
                className="text-[12.5px] font-semibold text-[#C90016] hover:underline"
              >
                সব দেখুন
              </button>
            </div>

            {recentPending.length === 0 ? (
              <p className="mt-3 text-[13.5px] text-[#71717A]">
                এই মুহূর্তে কোনো অপেক্ষমাণ কানেকশন অনুরোধ নেই।
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#EFECE8]">
                {recentPending.map((req) => {
                  const sender = relatedProfiles[req.fromUid];
                  const name = sender?.displayName || 'RC Connect সদস্য';
                  return (
                    <li key={req.id} className="py-2.5">
                      <button
                        type="button"
                        onClick={onOpenNotifications}
                        className="flex w-full items-center gap-3 rounded-lg text-left transition-colors hover:bg-[#FAF9F7]"
                      >
                        <RcAvatar name={name} src={sender?.photoUrl} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-semibold text-[#18181B]">
                            {name}
                          </p>
                          <p className="truncate text-[12px] text-[#71717A]">
                            {formatRelativeTimeBn(req.createdAtMs)}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Recent Chats */}
          <div className="rounded-2xl border border-[#E7E4DF] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-[#C90016]" />
                <h2 className="text-[16px] font-bold text-[#18181B]">সাম্প্রতিক চ্যাট</h2>
              </div>
              <Link
                to="/connect/connections?tab=chats"
                className="text-[12.5px] font-semibold text-[#C90016] hover:underline"
              >
                সব দেখুন
              </Link>
            </div>

            {recentChats.length === 0 ? (
              <p className="mt-3 text-[13.5px] text-[#71717A]">
                {hasRealActivity
                  ? 'এখনো কোনো চ্যাট শুরু হয়নি।'
                  : 'সংযুক্ত মানুষের সাথে চ্যাট শুরু হলে এখানে দেখা যাবে।'}
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#EFECE8]">
                {recentChats.map((conv) => {
                  const otherUid = getOtherParticipant(conv.participants, myUid);
                  const other = relatedProfiles[otherUid];
                  const name = other?.displayName || 'RC Connect সদস্য';
                  const unread = conv.unreadCount[myUid] || 0;
                  return (
                    <li key={conv.id} className="py-2.5">
                      <Link
                        to={`/connect/chats/${conv.id}`}
                        className="flex items-center gap-3 rounded-lg transition-colors hover:bg-[#FAF9F7]"
                      >
                        <RcAvatar name={name} src={other?.photoUrl} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-[14px] font-semibold text-[#18181B]">
                              {name}
                            </p>
                            <span className="shrink-0 text-[11px] text-[#71717A]">
                              {formatRelativeTimeBn(conv.lastMessageAtMs)}
                            </span>
                          </div>
                          <p
                            className={`truncate text-[12.5px] ${
                              unread > 0
                                ? 'font-semibold text-[#18181B]'
                                : 'text-[#71717A]'
                            }`}
                          >
                            {conv.lastMessageText || 'কথোপকথন শুরু করুন...'}
                          </p>
                        </div>
                        {unread > 0 && (
                          <span className="inline-flex min-w-[18px] shrink-0 items-center justify-center rounded-full bg-[#C90016] px-1 text-[10px] leading-[18px] font-bold text-white tabular-nums">
                            {unread > 99 ? '99+' : unread}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
