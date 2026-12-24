import { useEffect, useState } from 'react';
import {
  Ban,
  Briefcase,
  Compass,
  Edit3,
  Globe,
  GraduationCap,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Shield,
  UserMinus,
  Users,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { RcAccountSecuritySection } from '../components/RcAccountSecuritySection';
import { RcAvatar } from '../components/RcAvatar';
import { RcReportModal } from '../components/RcReportModal';
import { RcUserProfileModal } from '../components/RcUserProfileModal';
import { logoutRcAccount } from '../services/rcAuthService';
import {
  removeConnection,
  subscribeMyConnections,
} from '../services/rcConnectionService';
import {
  getMyPrivateProfile,
  getPublicProfilesByIds,
} from '../services/rcProfileService';
import { blockUser, listMyBlocks, unblockUser } from '../services/rcSafetyService';
import type {
  RcBlockRecord,
  RcConnection,
  RcPrivateProfile,
  RcPublicProfile,
} from '../types';
import {
  formatRelativeTimeBn,
  getOtherParticipant,
  isRecentlyActive,
  safeImageUrl,
} from '../utils/rcHelpers';

interface RcProfilePageProps {
  profile: RcPublicProfile;
  onAccountUpdated?: () => void;
}

export function RcProfilePage({ profile, onAccountUpdated }: RcProfilePageProps) {
  const { user } = useAuth();
  const myUid = user?.uid || '';
  const location = useLocation();
  const navigate = useNavigate();
  const [priv, setPriv] = useState<RcPrivateProfile | null>(null);
  const [connections, setConnections] = useState<RcConnection[]>([]);
  const [connectionsLoading, setConnectionsLoading] = useState(true);
  const [connectionsError, setConnectionsError] = useState<string | null>(null);
  const [connectedProfiles, setConnectedProfiles] = useState<Record<string, RcPublicProfile>>({});
  const [connFeedback, setConnFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [selectedConn, setSelectedConn] = useState<{ conn: RcConnection; otherUid: string } | null>(null);
  const [reportTarget, setReportTarget] = useState<{ uid: string; name: string; refId?: string } | null>(null);
  const [blocks, setBlocks] = useState<RcBlockRecord[]>([]);
  const [blockedProfiles, setBlockedProfiles] = useState<Record<string, RcPublicProfile>>({});
  const [busyUid, setBusyUid] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [p, b] = await Promise.all([getMyPrivateProfile(), listMyBlocks()]);
        setPriv(p);
        setBlocks(b);
        if (b.length > 0) {
          const map = await getPublicProfilesByIds(b.map((item) => item.blockedUid));
          setBlockedProfiles(map);
        }
      } catch {
        // Non-blocking secondary info
      }
    })();
  }, []);

  useEffect(() => {
    if (!myUid) return;
    setConnectionsLoading(true);
    setConnectionsError(null);
    const unsub = subscribeMyConnections(
      (items) => {
        setConnections(items);
        setConnectionsLoading(false);
        setConnectionsError(null);
      },
      () => {
        setConnectionsLoading(false);
        setConnectionsError('সংযুক্ত মানুষের তালিকা লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।');
      },
    );
    return () => unsub();
  }, [myUid]);

  useEffect(() => {
    if (!myUid || connections.length === 0) return;
    const missing = Array.from(
      new Set(
        connections
          .map((c) => getOtherParticipant(c.participants, myUid))
          .filter((uid) => uid && !connectedProfiles[uid]),
      ),
    );
    if (missing.length === 0) return;

    let active = true;
    void (async () => {
      try {
        const fetched = await getPublicProfilesByIds(missing);
        if (active && Object.keys(fetched).length > 0) {
          setConnectedProfiles((prev) => ({ ...prev, ...fetched }));
        }
      } catch {
        // Non-blocking enrichment
      }
    })();
    return () => {
      active = false;
    };
  }, [connections, myUid, connectedProfiles]);

  useEffect(() => {
    if (location.hash === '#account-security') {
      const el = document.getElementById('account-security');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (location.hash === '#connected-people') {
      const el = document.getElementById('connected-people');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const coverSrc = safeImageUrl(profile.coverUrl);

  const handleRemoveConnection = async (conn: RcConnection, name: string) => {
    setBusyUid(conn.id);
    setConnFeedback(null);
    try {
      await removeConnection(conn.id);
      setSelectedConn((prev) => (prev?.conn.id === conn.id ? null : prev));
      setConnFeedback({ type: 'ok', text: `${name}-এর সাথে কানেকশন সরানো হয়েছে।` });
    } catch {
      setConnFeedback({ type: 'err', text: 'কানেকশন সরানো যায়নি।' });
    } finally {
      setBusyUid(null);
    }
  };

  const handleBlockConnected = async (targetUid: string, name: string) => {
    setBusyUid(targetUid);
    setConnFeedback(null);
    try {
      await blockUser(targetUid);
      setSelectedConn((prev) => (prev?.otherUid === targetUid ? null : prev));
      setConnFeedback({ type: 'ok', text: `${name}-কে ব্লক করা হয়েছে।` });
      const b = await listMyBlocks();
      setBlocks(b);
      if (b.length > 0) {
        const map = await getPublicProfilesByIds(b.map((item) => item.blockedUid));
        setBlockedProfiles(map);
      }
    } catch {
      setConnFeedback({ type: 'err', text: 'ব্লক করা যায়নি। আবার চেষ্টা করুন।' });
    } finally {
      setBusyUid(null);
    }
  };

  const handleUnblock = async (targetUid: string) => {
    setBusyUid(targetUid);
    try {
      await unblockUser(targetUid);
      setBlocks((prev) => prev.filter((b) => b.blockedUid !== targetUid));
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Profile Hero Card */}
      <section className="overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white">
        <div className="h-32 w-full bg-[linear-gradient(135deg,#FDF2F3_0%,#F4F2EF_100%)] sm:h-40">
          {coverSrc && (
            <img
              src={coverSrc}
              alt={`${profile.displayName} কভার ছবি`}
              className="h-full w-full object-cover"
            />
          )}
        </div>

        <div className="px-5 pb-6 sm:px-6">
          <div className="-mt-10 flex flex-col gap-3 sm:-mt-11 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-3.5">
              <RcAvatar
                name={profile.displayName}
                src={profile.photoUrl}
                size="xl"
                online={profile.privacy.showOnlineStatus}
                className="ring-4 ring-white"
              />
              <div className="pb-1">
                <h1 className="text-[22px] leading-tight font-bold text-[#18181B]">
                  {profile.displayName}
                </h1>
                <p className="font-brand text-[13px] text-[#71717A]">
                  @{profile.username}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/connect/profile/edit"
                className="inline-flex h-[40px] items-center justify-center gap-2 rounded-xl bg-[#C90016] px-4 text-[13.5px] font-semibold text-white hover:bg-[#A80012]"
              >
                <Edit3 className="h-4 w-4" />
                প্রোফাইল সম্পাদনা
              </Link>
              <button
                type="button"
                onClick={() =>
                  void logoutRcAccount().then(() =>
                    navigate('/connect', { replace: true }),
                  )
                }
                className="inline-flex h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#DFDBD5] px-3.5 text-[13.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7]"
              >
                <LogOut className="h-4 w-4" />
                লগআউট
              </button>
            </div>
          </div>

          {profile.about && (
            <p className="mt-4 text-[14.5px] leading-[1.65] text-[#52525B]">
              {profile.about}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] text-[#52525B]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#71717A]" />
              {profile.cityArea}
            </span>
            {profile.profession && (
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-[#71717A]" />
                {profile.profession}
              </span>
            )}
            {profile.education && (
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-[#71717A]" />
                {profile.education}
              </span>
            )}
            {profile.languages.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-[#71717A]" />
                {profile.languages.join(', ')}
              </span>
            )}
          </div>

          {profile.interests.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.interests.map((item) => (
                <span
                  key={item}
                  className="rounded-lg bg-[#FAF9F7] px-2.5 py-1 text-[12.5px] font-medium text-[#52525B] border border-[#EFECE8]"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Photo Gallery */}
      {profile.gallery.length > 0 && (
        <section className="rounded-2xl border border-[#E7E4DF] bg-white p-5">
          <h2 className="text-[16px] font-bold text-[#18181B]">ফটো গ্যালারি</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {profile.gallery.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="aspect-square overflow-hidden rounded-xl border border-[#E7E4DF] bg-[#F4F2EF]"
              >
                <img
                  src={url}
                  alt={`মুহূর্ত ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Connected People (moved from Connections page, real-time) */}
      <section
        id="connected-people"
        className="rounded-2xl border border-[#E7E4DF] bg-white p-5"
        aria-label="সংযুক্ত মানুষ"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#C90016]" />
            <h2 className="text-[16px] font-bold text-[#18181B]">
              সংযুক্ত মানুষ
              {!connectionsLoading && (
                <span className="ml-1.5 text-[14px] font-semibold text-[#71717A] tabular-nums">
                  ({connections.length})
                </span>
              )}
            </h2>
          </div>
          <Link
            to="/connect/nearby"
            className="text-[13px] font-semibold text-[#C90016] hover:underline"
          >
            আরও খুঁজুন
          </Link>
        </div>

        {connFeedback && (
          <div
            role={connFeedback.type === 'err' ? 'alert' : 'status'}
            className={`mt-3 rounded-xl px-3.5 py-2 text-[13px] font-medium ${
              connFeedback.type === 'err'
                ? 'border border-[#F0D5D8] bg-[#FDF2F3] text-[#C90016]'
                : 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
            }`}
          >
            {connFeedback.text}
          </div>
        )}

        {connectionsLoading ? (
          <div className="mt-3 space-y-2.5">
            {[1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-[#F4F2EF]" />
            ))}
          </div>
        ) : connectionsError ? (
          <p role="alert" className="mt-3 text-[13.5px] text-[#C90016]">
            {connectionsError}
          </p>
        ) : connections.length === 0 ? (
          <div className="mt-3 rounded-xl border border-[#EFECE8] bg-[#FAF9F7] p-6 text-center">
            <Users className="mx-auto h-6 w-6 text-[#71717A]" strokeWidth={1.7} />
            <p className="mt-2 text-[14px] font-semibold text-[#18181B]">
              এখনো কোনো সংযুক্ত সদস্য নেই
            </p>
            <p className="mt-1 text-[13px] text-[#52525B]">
              অনুরোধ গ্রহণ বা গৃহীত হলেই এখানে আপনার সংযুক্ত মানুষের তালিকা দেখা যাবে।
            </p>
            <Link
              to="/connect/nearby"
              className="mt-3 inline-flex h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#C90016] px-4 text-[13px] font-semibold text-white hover:bg-[#A80012]"
            >
              <Compass className="h-4 w-4" />
              Nearby দেখুন
            </Link>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-[#EFECE8]">
            {connections.map((conn) => {
              const otherUid = getOtherParticipant(conn.participants, myUid);
              const other = connectedProfiles[otherUid];
              const name = other?.displayName || 'RC Connect সদস্য';
              const online = Boolean(
                other?.privacy.showOnlineStatus &&
                  isRecentlyActive(other.online, other.lastActiveAtMs),
              );
              const showLastActive = Boolean(
                !online &&
                  other?.privacy.showLastActive &&
                  other.lastActiveAtMs > 0,
              );
              const busy = busyUid === conn.id || busyUid === otherUid;

              return (
                <li
                  key={conn.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedConn({ conn, otherUid })}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left transition-colors hover:bg-[#FAF9F7] sm:pr-2"
                  >
                    <RcAvatar
                      name={name}
                      src={other?.photoUrl}
                      size="md"
                      online={online}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-bold text-[#18181B]">
                        {name}
                      </p>
                      <p className="truncate text-[12px] text-[#71717A]">
                        {other?.username ? `@${other.username}` : ''}
                        {other?.privacy.showLocation && other.cityArea
                          ? `${other.username ? ' · ' : ''}${other.cityArea}`
                          : ''}
                        {showLastActive
                          ? ` · ${formatRelativeTimeBn(other!.lastActiveAtMs)}`
                          : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={`/connect/chats/${conn.id}`}
                      className="inline-flex h-[36px] items-center justify-center gap-1.5 rounded-lg bg-[#C90016] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#A80012]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      চ্যাট
                    </Link>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemoveConnection(conn, name)}
                      className="inline-flex h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[#DFDBD5] bg-white px-3 text-[12.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      সরান
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Privacy Summary */}
      <section className="rounded-2xl border border-[#E7E4DF] bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#C90016]" />
            <h2 className="text-[16px] font-bold text-[#18181B]">প্রাইভেসি ও গোপন তথ্য</h2>
          </div>
          <Link
            to="/connect/profile/edit"
            className="text-[13px] font-semibold text-[#C90016] hover:underline"
          >
            পরিবর্তন করুন
          </Link>
        </div>

        <dl className="mt-3 grid grid-cols-1 gap-2.5 text-[13.5px] sm:grid-cols-2">
          <div className="rounded-xl bg-[#FAF9F7] p-3">
            <dt className="text-[#71717A]">ডিসকভারি দৃশ্যমানতা</dt>
            <dd className="mt-0.5 font-semibold text-[#18181B]">
              {profile.privacy.profileVisible ? 'চালু' : 'বন্ধ'}
            </dd>
          </div>
          <div className="rounded-xl bg-[#FAF9F7] p-3">
            <dt className="text-[#71717A]">নতুন অনুরোধ গ্রহণ</dt>
            <dd className="mt-0.5 font-semibold text-[#18181B]">
              {profile.privacy.allowRequests ? 'চালু' : 'বন্ধ'}
            </dd>
          </div>
          <div className="rounded-xl bg-[#FAF9F7] p-3">
            <dt className="flex items-center gap-1 text-[#71717A]">
              <Lock className="h-3 w-3" />
              জন্ম তারিখ (শুধু আপনার জন্য)
            </dt>
            <dd className="mt-0.5 font-semibold text-[#18181B] tabular-nums">
              {priv?.dateOfBirth || 'সংরক্ষিত'}
            </dd>
          </div>
          <div className="rounded-xl bg-[#FAF9F7] p-3">
            <dt className="flex items-center gap-1 text-[#71717A]">
              <Lock className="h-3 w-3" />
              লোকেশন পদ্ধতি
            </dt>
            <dd className="mt-0.5 font-semibold text-[#18181B]">
              {priv?.locationSource === 'gps_approx'
                ? 'আনুমানিক GPS এলাকা'
                : 'ম্যানুয়াল এলাকা'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Account Security: Private Email, Google→Email/Password Migration, Change Password */}
      {user && (
        <RcAccountSecuritySection user={user} onAccountUpdated={onAccountUpdated} />
      )}

      {/* Blocked Users */}
      {blocks.length > 0 && (
        <section className="rounded-2xl border border-[#E7E4DF] bg-white p-5">
          <div className="flex items-center gap-2">
            <Ban className="h-4 w-4 text-[#C90016]" />
            <h2 className="text-[16px] font-bold text-[#18181B]">
              ব্লক তালিকা ({blocks.length})
            </h2>
          </div>
          <ul className="mt-3 divide-y divide-[#EFECE8]">
            {blocks.map((b) => {
              const target = blockedProfiles[b.blockedUid];
              return (
                <li
                  key={b.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-[#18181B]">
                      {target?.displayName || b.blockedUid}
                    </p>
                    {target?.username && (
                      <p className="font-brand text-[12px] text-[#71717A]">
                        @{target.username}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={busyUid === b.blockedUid}
                    onClick={() => void handleUnblock(b.blockedUid)}
                    className="rounded-lg border border-[#DFDBD5] px-3 py-1.5 text-[12.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-60"
                  >
                    আনব্লক
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {selectedConn && (() => {
        const other = connectedProfiles[selectedConn.otherUid] || null;
        const name = other?.displayName || 'RC Connect সদস্য';
        return (
          <RcUserProfileModal
            open
            profile={other}
            fallbackName={name}
            connected
            busy={busyUid === selectedConn.conn.id || busyUid === selectedConn.otherUid}
            onClose={() => setSelectedConn(null)}
            onOpenChat={() => {
              const pairId = selectedConn.conn.id;
              setSelectedConn(null);
              navigate(`/connect/chats/${pairId}`);
            }}
            onRemoveConnection={() => void handleRemoveConnection(selectedConn.conn, name)}
            onReport={() => {
              const target = selectedConn;
              setSelectedConn(null);
              setReportTarget({ uid: target.otherUid, name, refId: target.conn.id });
            }}
            onBlock={() => void handleBlockConnected(selectedConn.otherUid, name)}
          />
        );
      })()}

      {reportTarget && (
        <RcReportModal
          open={Boolean(reportTarget)}
          targetUid={reportTarget.uid}
          targetName={reportTarget.name}
          refId={reportTarget.refId}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
}
