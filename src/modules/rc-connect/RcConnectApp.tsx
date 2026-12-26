import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, BellRing, Volume2, VolumeX, X } from 'lucide-react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { RcAccountSecuritySection } from './components/RcAccountSecuritySection';
import { RcAuthGate, type RcAuthMode } from './components/RcAuthGate';
import { RcAvatar } from './components/RcAvatar';
import { RcEmailVerifyGate } from './components/RcEmailVerifyGate';
import { RcLayout } from './components/RcLayout';
import { RcNotificationCenter } from './components/RcNotificationCenter';
import { RcUserProfileModal } from './components/RcUserProfileModal';
import {
  detectNewIncomingMessages,
  getBrowserNotificationPermission,
  isChatSoundEnabled,
  playIncomingMessageSound,
  requestBrowserNotificationPermission,
  setChatSoundEnabled,
  showBrowserChatNotification,
  unlockMessageAudio,
  type ConversationSnapshot,
} from './utils/rcMessageAlert';
import { getOtherParticipant } from './utils/rcHelpers';
import {
  ensureRcAuthPersistence,
  isGoogleOnlyUser,
} from './services/rcAuthService';
import { subscribeMyConversations } from './services/rcChatService';
import {
  acceptConnectionRequest,
  declineConnectionRequest,
  subscribeReceivedRequests,
} from './services/rcConnectionService';
import {
  markAllRcNotificationsRead,
  markRcNotificationRead,
  subscribeMyNotifications,
} from './services/rcNotificationService';
import { registerRcPushToken } from './services/rcPushService';
import { getPublicProfile, getPublicProfilesByIds, touchPresence } from './services/rcProfileService';
import type {
  RcConnectionRequest,
  RcConversation,
  RcNotification,
  RcPublicProfile,
} from './types';
import { RcChatPage } from './pages/RcChatPage';
import { RcConnectionsPage } from './pages/RcConnectionsPage';
import { RcEditProfilePage } from './pages/RcEditProfilePage';
import { RcHomePage } from './pages/RcHomePage';
import { RcLandingPage } from './pages/RcLandingPage';
import { RcNearbyPage } from './pages/RcNearbyPage';
import { RcOnboardingPage } from './pages/RcOnboardingPage';
import { RcProfilePage } from './pages/RcProfilePage';
import { RcResetPasswordPage } from './pages/RcResetPasswordPage';

export default function RcConnectApp() {
  const { user, authReady } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isChatView = location.pathname.includes('/connect/chats/');

  const [profile, setProfile] = useState<RcPublicProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [conversations, setConversations] = useState<RcConversation[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [pendingRequestCount, setPendingRequestCount] = useState(0);
  const [receivedRequests, setReceivedRequests] = useState<RcConnectionRequest[]>([]);
  const [notifications, setNotifications] = useState<RcNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState<string | null>(null);
  const [notifFeedback, setNotifFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [notifRetryKey, setNotifRetryKey] = useState(0);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [notifProfiles, setNotifProfiles] = useState<Record<string, RcPublicProfile>>({});
  const [notifBusyId, setNotifBusyId] = useState<string | null>(null);
  const [markingAllNotifs, setMarkingAllNotifs] = useState(false);
  const [inspectedUser, setInspectedUser] = useState<{
    uid: string;
    pendingRequest: RcConnectionRequest | null;
    notifId?: string;
  } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isChatSoundEnabled());
  const [browserNotifPerm, setBrowserNotifPerm] = useState<
    NotificationPermission | 'unsupported'
  >(() => getBrowserNotificationPermission());
  const [chatToast, setChatToast] = useState<{
    id: string;
    conversationId: string;
    senderUid: string;
    text: string;
  } | null>(null);
  // Incremented after user.reload() or credential linking so provider/verified state re-renders immediately.
  const [, setAuthRevision] = useState(0);
  const [showInlineMigration, setShowInlineMigration] = useState(false);

  const prevUidRef = useRef<string | null>(null);
  const convSnapshotsRef = useRef<Map<string, ConversationSnapshot>>(new Map());
  const convInitLoadedRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const activeChatIdRef = useRef<string | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const notifProfilesRef = useRef(notifProfiles);

  soundEnabledRef.current = soundEnabled;
  notifProfilesRef.current = notifProfiles;

  const activeChatMatch = location.pathname.match(/^\/connect\/chats\/([^/]+)/);
  activeChatIdRef.current = activeChatMatch ? decodeURIComponent(activeChatMatch[1]) : null;

  const bumpAuthRevision = () => setAuthRevision((r) => r + 1);
  const retryNotifications = () => setNotifRetryKey((k) => k + 1);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setChatSoundEnabled(next);
    if (next) {
      unlockMessageAudio();
      playIncomingMessageSound(true);
    }
  };

  const handleEnableBrowserNotifs = async () => {
    const result = await requestBrowserNotificationPermission();
    setBrowserNotifPerm(result);
    if (result === 'granted') {
      const pushStatus = await registerRcPushToken({ force: true });
      if (pushStatus === 'registered') {
        setNotifFeedback({
          type: 'ok',
          text: 'ব্যাকগ্রাউন্ড পুশ নোটিফিকেশন চালু হয়েছে।',
        });
      }
    }
  };

  // Unlock Web Audio on first user interaction so incoming chimes play without autoplay rejection
  useEffect(() => {
    const unlock = () => unlockMessageAudio();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Dismiss toast when user opens that exact conversation
  useEffect(() => {
    if (chatToast && activeChatIdRef.current === chatToast.conversationId) {
      setChatToast(null);
    }
  }, [location.pathname, chatToast]);

  useEffect(() => {
    void ensureRcAuthPersistence();
  }, []);

  // Redirect to the public Meet People landing page whenever an authenticated session logs out.
  useEffect(() => {
    if (!authReady) return;
    const currentUid = user?.uid ?? null;
    const currentPath = location.pathname.replace(/\/+$/, '') || '/connect';
    if (prevUidRef.current && !currentUid && currentPath !== '/connect/reset-password') {
      setNotifDrawerOpen(false);
      navigate('/connect', { replace: true });
    }
    prevUidRef.current = currentUid;
  }, [authReady, user?.uid, location.pathname, navigate]);

  // Close Notification Center drawer on Escape key
  useEffect(() => {
    if (!notifDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [notifDrawerOpen]);

  // Load own RC Connect profile when authenticated
  useEffect(() => {
    if (!user) {
      setProfile(null);
      setConversations([]);
      setPendingRequestCount(0);
      setReceivedRequests([]);
      setNotifications([]);
      setNotificationsError(null);
      setNotifFeedback(null);
      setNotificationsLoading(false);
      setNotifProfiles({});
      setNotifDrawerOpen(false);
      setInspectedUser(null);
      setChatToast(null);
      convSnapshotsRef.current = new Map();
      convInitLoadedRef.current = false;
      setProfileLoading(false);
      setShowInlineMigration(false);
      return;
    }

    let active = true;
    setProfileLoading(true);
    void (async () => {
      try {
        const data = await getPublicProfile(user.uid);
        if (active) setProfile(data);
      } catch {
        if (active) setProfile(null);
      } finally {
        if (active) setProfileLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [user]);

  const legacyGoogleOnly = isGoogleOnlyUser(user);
  const needsEmailVerification = Boolean(
    user && !user.emailVerified && !legacyGoogleOnly,
  );

  // Subscribe to conversations, pending requests, and heartbeat presence only once verified (or migrating Google user).
  useEffect(() => {
    if (!user || !profile || needsEmailVerification) return;

    setConversationsLoading(true);
    convInitLoadedRef.current = false;
    convSnapshotsRef.current = new Map();
    const unsub = subscribeMyConversations(
      (rows) => {
        const { incoming, nextSnapshots } = detectNewIncomingMessages({
          prevSnapshots: convSnapshotsRef.current,
          nextConversations: rows,
          myUid: user.uid,
          isInitialLoad: !convInitLoadedRef.current,
        });
        convSnapshotsRef.current = nextSnapshots;
        convInitLoadedRef.current = true;

        setConversations(rows);
        setConversationsLoading(false);

        if (incoming.length > 0) {
          const latest = incoming[0];
          const senderUid = getOtherParticipant(latest.participants, user.uid);
          const previewText = latest.lastMessageText || 'নতুন একটি বার্তা পাঠিয়েছেন।';

          if (soundEnabledRef.current) {
            playIncomingMessageSound();
          }

          if (senderUid && !notifProfilesRef.current[senderUid]) {
            void getPublicProfilesByIds([senderUid])
              .then((fetched) => {
                if (Object.keys(fetched).length > 0) {
                  setNotifProfiles((prev) => ({ ...prev, ...fetched }));
                }
              })
              .catch(() => {});
          }

          const isViewingSameChat =
            activeChatIdRef.current === latest.id &&
            document.visibilityState === 'visible';

          if (!isViewingSameChat) {
            setChatToast({
              id: `${latest.id}_${latest.lastMessageId || latest.lastMessageAtMs}`,
              conversationId: latest.id,
              senderUid,
              text: previewText,
            });
            if (toastTimerRef.current !== null) {
              window.clearTimeout(toastTimerRef.current);
            }
            toastTimerRef.current = window.setTimeout(() => {
              setChatToast(null);
            }, 6000);
          }

          const senderName =
            notifProfilesRef.current[senderUid]?.displayName || 'Connect People সদস্য';
          showBrowserChatNotification({
            title: senderName,
            body: previewText,
            tag: `rc-chat-${latest.id}`,
            onClick: () => navigate(`/connect/chats/${encodeURIComponent(latest.id)}`),
          });
        }
      },
      () => setConversationsLoading(false),
    );

    const unsubReqs = subscribeReceivedRequests(
      (items) => {
        setReceivedRequests(items);
        setPendingRequestCount(items.length);
      },
      () => {},
    );

    const canTrackPresence =
      profile.privacy.showOnlineStatus || profile.privacy.showLastActive;
    let interval: number | undefined;
    if (canTrackPresence) {
      void touchPresence(
        profile.privacy.showOnlineStatus,
        profile.privacy.showLastActive,
      );
      interval = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void touchPresence(
            profile.privacy.showOnlineStatus,
            profile.privacy.showLastActive,
          );
        }
      }, 120000);
    }

    return () => {
      unsub();
      unsubReqs();
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [
    user,
    profile?.uid,
    profile?.privacy.showOnlineStatus,
    profile?.privacy.showLastActive,
    needsEmailVerification,
  ]);

  // Separate real-time notification listener so retries stay isolated from chat/request listeners
  useEffect(() => {
    if (!user || !profile || needsEmailVerification) return;
    setNotificationsLoading(true);
    setNotificationsError(null);
    const unsub = subscribeMyNotifications(
      (rows) => {
        setNotifications(rows);
        setNotificationsError(null);
        setNotificationsLoading(false);
      },
      () => {
        setNotificationsLoading(false);
        setNotificationsError('নোটিফিকেশন লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।');
      },
    );
    return () => unsub();
  }, [user, profile?.uid, needsEmailVerification, notifRetryKey]);

  // Silently sync FCM device push token whenever permission is already granted.
  useEffect(() => {
    if (!user || !profile || needsEmailVerification) return;
    if (browserNotifPerm !== 'granted') return;
    void registerRcPushToken();
  }, [user?.uid, profile?.uid, needsEmailVerification, browserNotifPerm]);

  // Fetch actor/sender profiles for Notification Center drawer cleanly
  useEffect(() => {
    if (!notifDrawerOpen || (notifications.length === 0 && receivedRequests.length === 0)) return;
    const ids = new Set<string>();
    notifications.forEach((n) => {
      if (n.actorUid) ids.add(n.actorUid);
    });
    receivedRequests.forEach((r) => {
      if (r.fromUid) ids.add(r.fromUid);
    });
    const missing = Array.from(ids).filter((id) => !notifProfiles[id]);
    if (missing.length === 0) return;
    let active = true;
    void (async () => {
      try {
        const fetched = await getPublicProfilesByIds(missing);
        if (active && Object.keys(fetched).length > 0) {
          setNotifProfiles((prev) => ({ ...prev, ...fetched }));
        }
      } catch {
        // Non-blocking enrichment
      }
    })();
    return () => {
      active = false;
    };
  }, [notifDrawerOpen, notifications, receivedRequests, notifProfiles]);

  // Redirect legacy ?tab=notifications, ?tab=received, and ?tab=connected links cleanly
  useEffect(() => {
    if (user && profile && !needsEmailVerification) {
      const params = new URLSearchParams(location.search);
      const tabParam = params.get('tab');
      if (tabParam === 'notifications' || (location.pathname.includes('/connect/connections') && tabParam === 'received')) {
        setNotifDrawerOpen(true);
        params.delete('tab');
        params.delete('highlight');
        navigate(
          { pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : '' },
          { replace: true },
        );
      } else if (location.pathname.includes('/connect/connections') && tabParam === 'connected') {
        navigate('/connect/profile#connected-people', { replace: true });
      }
    }
  }, [user, profile, needsEmailVerification, location.pathname, location.search, navigate]);

  const unreadMessageCount = user
    ? conversations.reduce((sum, c) => sum + (c.unreadCount[user.uid] || 0), 0)
    : 0;
  const unreadNotifCount = notifications.filter((n) => !n.read).length;
  const representedReqIds = new Set<string>();
  notifications.forEach((n) => {
    if (n.type === 'connection_request') {
      const match = receivedRequests.find((r) => r.id === n.refId || r.fromUid === n.actorUid);
      if (match) representedReqIds.add(match.id);
    }
  });
  const unnotifiedPendingCount = receivedRequests.filter((r) => !representedReqIds.has(r.id)).length;
  const bellUnreadCount = unreadNotifCount + unnotifiedPendingCount;

  const ensureActorProfile = (uid: string) => {
    if (!uid || notifProfiles[uid]) return;
    void getPublicProfilesByIds([uid])
      .then((fetched) => {
        if (Object.keys(fetched).length > 0) {
          setNotifProfiles((prev) => ({ ...prev, ...fetched }));
        }
      })
      .catch(() => {});
  };

  const handleOpenNotification = (notif: RcNotification) => {
    if (!notif.read) {
      void markRcNotificationRead(notif.id).catch(() => {});
    }
    if (notif.type === 'connection_request') {
      const matchingReq =
        receivedRequests.find((r) => r.id === notif.refId || r.fromUid === notif.actorUid) || null;
      ensureActorProfile(notif.actorUid);
      setInspectedUser({
        uid: notif.actorUid,
        pendingRequest: matchingReq,
        notifId: notif.id,
      });
      return;
    }
    setNotifDrawerOpen(false);
    navigate(`/connect/chats/${encodeURIComponent(notif.refId)}`);
  };

  const handleAcceptFromNotif = async (req: RcConnectionRequest, notifId?: string) => {
    setNotifBusyId(notifId || req.id);
    setNotifFeedback(null);
    try {
      const pairId = await acceptConnectionRequest(req);
      if (notifId) {
        void markRcNotificationRead(notifId).catch(() => {});
      }
      setInspectedUser(null);
      setNotifDrawerOpen(false);
      navigate(`/connect/chats/${pairId}`);
    } catch (err) {
      setNotifFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'অনুরোধ গ্রহণ করা যায়নি।',
      });
    } finally {
      setNotifBusyId(null);
    }
  };

  const handleDeclineFromNotif = async (req: RcConnectionRequest, notifId?: string) => {
    setNotifBusyId(notifId || req.id);
    setNotifFeedback(null);
    try {
      await declineConnectionRequest(req);
      if (notifId) {
        void markRcNotificationRead(notifId).catch(() => {});
      }
      setInspectedUser(null);
      setNotifFeedback({ type: 'ok', text: 'অনুরোধ প্রত্যাখ্যান করা হয়েছে।' });
    } catch {
      setNotifFeedback({ type: 'err', text: 'অনুরোধ প্রত্যাখ্যান করা যায়নি।' });
    } finally {
      setNotifBusyId(null);
    }
  };

  const handleMarkNotifRead = async (notifId: string) => {
    setNotifBusyId(notifId);
    try {
      await markRcNotificationRead(notifId);
    } finally {
      setNotifBusyId(null);
    }
  };

  const handleMarkAllNotifsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    setMarkingAllNotifs(true);
    try {
      await markAllRcNotificationsRead(unreadIds);
    } finally {
      setMarkingAllNotifs(false);
    }
  };

  const path = location.pathname.replace(/\/+$/, '') || '/connect';
  const isLandingRoute = path === '/connect';
  const isResetRoute = path === '/connect/reset-password';
  const isAuthPageRoute =
    path === '/connect/login' ||
    path === '/connect/register' ||
    path === '/connect/forgot-password';

  const authPageMode: RcAuthMode =
    path === '/connect/register'
      ? 'register'
      : path === '/connect/forgot-password'
        ? 'forgot'
        : 'login';

  const handleAuthModeChange = (nextMode: RcAuthMode) => {
    const nextPath =
      nextMode === 'register'
        ? '/connect/register'
        : nextMode === 'forgot'
          ? '/connect/forgot-password'
          : '/connect/login';
    if (path !== nextPath) {
      navigate(nextPath);
    }
  };

  // Password reset / email verification link route works signed-in or signed-out.
  if (isResetRoute) {
    return (
      <RcLayout hideBottomNav hideSectionNav>
        <RcResetPasswordPage />
      </RcLayout>
    );
  }

  // Show loading skeleton while restoring auth session or own profile
  if (!authReady || (user && profileLoading)) {
    return (
      <RcLayout hideBottomNav hideSectionNav>
        <div className="mx-auto max-w-2xl space-y-4 py-6">
          <div className="h-9 w-48 animate-pulse rounded-lg bg-[#E7E4DF]" />
          <div className="h-44 animate-pulse rounded-2xl border border-[#E7E4DF] bg-white" />
        </div>
      </RcLayout>
    );
  }

  // Signed-out users see the public /connect landing page and Email/Password auth pages cleanly.
  if (!user) {
    return (
      <RcLayout hideBottomNav hideSectionNav fullBleed={isLandingRoute}>
        {isLandingRoute ? (
          <RcLandingPage />
        ) : (
          <RcAuthGate
            initialMode={isAuthPageRoute ? authPageMode : 'login'}
            onModeChange={handleAuthModeChange}
          />
        )}
      </RcLayout>
    );
  }

  // Require email verification for Email & Password accounts before accessing Meet People.
  if (needsEmailVerification) {
    return (
      <RcLayout hideBottomNav hideSectionNav>
        <RcEmailVerifyGate
          email={user.email || ''}
          onVerified={bumpAuthRevision}
        />
      </RcLayout>
    );
  }

  const needsOnboarding = !profile;
  const isProfileRoute = path === '/connect/profile';
  const isOnboardingRoute = path === '/connect/onboarding';

  return (
    <RcLayout
      unreadCount={unreadMessageCount}
      pendingRequestCount={pendingRequestCount}
      hideBottomNav={isChatView || needsOnboarding || isOnboardingRoute}
      hideSectionNav={needsOnboarding || isOnboardingRoute}
      notificationBell={
        profile
          ? {
              unreadCount: bellUnreadCount,
              active: notifDrawerOpen,
              onClick: () => setNotifDrawerOpen((prev) => !prev),
            }
          : undefined
      }
    >
      {/* Safe migration notice for existing Google-only accounts (preserves same UID & all data) */}
      {legacyGoogleOnly && !isProfileRoute && !isLandingRoute && (
        <div className="mx-auto mb-5 max-w-3xl space-y-3">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#F3D1D5] bg-[#FFF8F8] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C90016]" />
              <div className="text-[13px] leading-[1.5] text-[#52525B]">
                <p className="font-bold text-[#18181B]">
                  আপনার অ্যাকাউন্টটি ইমেইল ও পাসওয়ার্ডে আপগ্রেড করুন
                </p>
                <p className="mt-0.5">
                  কোনো ডেটা না হারিয়েই একই অ্যাকাউন্টে পাসওয়ার্ড সেট করতে পারবেন।
                </p>
              </div>
            </div>
            {profile ? (
              <Link
                to="/connect/profile#account-security"
                className="inline-flex h-[38px] shrink-0 items-center justify-center rounded-xl bg-[#C90016] px-4 text-[13px] font-semibold text-white hover:bg-[#A80012]"
              >
                পাসওয়ার্ড সেট করুন
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setShowInlineMigration((p) => !p)}
                className="inline-flex h-[38px] shrink-0 items-center justify-center rounded-xl bg-[#C90016] px-4 text-[13px] font-semibold text-white hover:bg-[#A80012]"
              >
                {showInlineMigration ? 'বন্ধ করুন' : 'পাসওয়ার্ড সেট করুন'}
              </button>
            )}
          </div>

          {!profile && showInlineMigration && (
            <RcAccountSecuritySection
              user={user}
              onAccountUpdated={() => {
                setShowInlineMigration(false);
                bumpAuthRevision();
              }}
            />
          )}
        </div>
      )}

      <Routes>
        <Route
          index
          element={
            <RcHomePage
              profile={profile}
              conversations={conversations}
              receivedRequests={receivedRequests}
              notifications={notifications}
              unreadMessageCount={unreadMessageCount}
              unreadNotificationCount={bellUnreadCount}
              onOpenNotifications={() => setNotifDrawerOpen(true)}
            />
          }
        />
        <Route path="login" element={<Navigate to="/connect" replace />} />
        <Route
          path="register"
          element={
            <Navigate
              to={needsOnboarding ? '/connect/onboarding' : '/connect'}
              replace
            />
          }
        />
        <Route path="forgot-password" element={<Navigate to="/connect" replace />} />
        <Route
          path="onboarding"
          element={<RcOnboardingPage onProfileSaved={setProfile} />}
        />
        <Route
          path="connections"
          element={
            needsOnboarding ? (
              <Navigate to="/connect/onboarding" replace />
            ) : (
              <RcConnectionsPage
                conversations={conversations}
                conversationsLoading={conversationsLoading}
              />
            )
          }
        />
        <Route
          path="nearby"
          element={
            needsOnboarding ? (
              <Navigate to="/connect/onboarding" replace />
            ) : (
              <RcNearbyPage
                profile={profile}
                onProfileUpdated={setProfile}
                onPendingCountChange={setPendingRequestCount}
              />
            )
          }
        />
        <Route
          path="profile"
          element={
            needsOnboarding ? (
              <Navigate to="/connect/onboarding" replace />
            ) : (
              <RcProfilePage
                profile={profile}
                onAccountUpdated={bumpAuthRevision}
              />
            )
          }
        />
        <Route
          path="profile/edit"
          element={
            needsOnboarding ? (
              <Navigate to="/connect/onboarding" replace />
            ) : (
              <RcEditProfilePage
                profile={profile}
                onProfileSaved={setProfile}
              />
            )
          }
        />
        <Route
          path="chats/:conversationId"
          element={
            needsOnboarding ? (
              <Navigate to="/connect/onboarding" replace />
            ) : (
              <RcChatPage />
            )
          }
        />
        <Route path="*" element={<Navigate to="/connect" replace />} />
      </Routes>

      {/* Single Notification Center drawer triggered from the main Rajshahi Connect Header bell */}
      {notifDrawerOpen && profile && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="নোটিফিকেশন সেন্টার"
          onClick={() => setNotifDrawerOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-[#E7E4DF] bg-[#FAF9F7] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#E7E4DF] bg-white px-5 py-3.5">
              <h2 className="text-[17px] font-bold text-[#18181B]">নোটিফিকেশন</h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleSound}
                  aria-label={soundEnabled ? 'চ্যাট সাউন্ড বন্ধ করুন' : 'চ্যাট সাউন্ড চালু করুন'}
                  title={soundEnabled ? 'চ্যাট সাউন্ড চালু আছে' : 'চ্যাট সাউন্ড বন্ধ আছে'}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                    soundEnabled
                      ? 'bg-[#FDF2F3] text-[#C90016]'
                      : 'text-[#71717A] hover:bg-[#F4F2EF] hover:text-[#18181B]'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="h-[18px] w-[18px]" />
                  ) : (
                    <VolumeX className="h-[18px] w-[18px]" />
                  )}
                </button>
                {browserNotifPerm === 'default' && (
                  <button
                    type="button"
                    onClick={() => void handleEnableBrowserNotifs()}
                    aria-label="ব্রাউজার নোটিফিকেশন চালু করুন"
                    title="ব্রাউজার নোটিফিকেশন চালু করুন"
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E7E4DF] px-2.5 text-[12px] font-semibold text-[#18181B] hover:border-[#C90016] hover:text-[#C90016]"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">চালু করুন</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifDrawerOpen(false)}
                  aria-label="নোটিফিকেশন বন্ধ করুন"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F2EF] hover:text-[#18181B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              <RcNotificationCenter
                notifications={notifications}
                receivedRequests={receivedRequests}
                profiles={notifProfiles}
                loading={notificationsLoading}
                error={notificationsError}
                actionFeedback={notifFeedback}
                busyId={notifBusyId}
                markingAll={markingAllNotifs}
                onRetry={retryNotifications}
                onOpen={handleOpenNotification}
                onMarkRead={(id) => void handleMarkNotifRead(id)}
                onMarkAllRead={() => void handleMarkAllNotifsRead()}
                onAcceptRequest={(req, notifId) => void handleAcceptFromNotif(req, notifId)}
                onDeclineRequest={(req, notifId) => void handleDeclineFromNotif(req, notifId)}
                onInspectRequest={(req) => {
                  ensureActorProfile(req.fromUid);
                  setInspectedUser({ uid: req.fromUid, pendingRequest: req });
                }}
              />
            </div>
          </div>
        </div>
      )}

      {inspectedUser && (
        <RcUserProfileModal
          open
          profile={notifProfiles[inspectedUser.uid] || null}
          pendingRequest={inspectedUser.pendingRequest}
          busy={
            Boolean(inspectedUser.notifId && notifBusyId === inspectedUser.notifId) ||
            Boolean(inspectedUser.pendingRequest && notifBusyId === inspectedUser.pendingRequest.id)
          }
          onClose={() => setInspectedUser(null)}
          onAcceptRequest={(req) => void handleAcceptFromNotif(req, inspectedUser.notifId)}
          onDeclineRequest={(req) => void handleDeclineFromNotif(req, inspectedUser.notifId)}
        />
      )}
      {chatToast && (() => {
        const sender = notifProfiles[chatToast.senderUid];
        const senderName = sender?.displayName || 'নতুন বার্তা';
        return (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-16 right-4 left-4 z-[70] mx-auto max-w-sm sm:left-auto sm:mx-0 sm:w-full"
          >
            <div className="flex items-start gap-3 rounded-2xl border border-[#EFE3E5] bg-white p-3.5 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  const convId = chatToast.conversationId;
                  setChatToast(null);
                  navigate(`/connect/chats/${encodeURIComponent(convId)}`);
                }}
                className="flex min-w-0 flex-1 items-start gap-3 text-left"
              >
                <RcAvatar name={senderName} src={sender?.photoUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold text-[#18181B]">
                    {senderName}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-[1.45] text-[#52525B]">
                    {chatToast.text}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setChatToast(null)}
                aria-label="নোটিফিকেশন সরান"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#F4F2EF] hover:text-[#18181B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })()}
    </RcLayout>
  );
}
