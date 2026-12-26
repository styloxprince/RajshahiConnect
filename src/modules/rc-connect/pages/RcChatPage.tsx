import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCheck,
  Flag,
  Lock,
  MoreVertical,
  Send,
  Smile,
  UserMinus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import {
  isChatSoundEnabled,
  playIncomingMessageSound,
  setChatSoundEnabled,
  unlockMessageAudio,
} from '../utils/rcMessageAlert';
import { RC_QUICK_EMOJIS } from '../constants';
import { RcAvatar } from '../components/RcAvatar';
import { RcReportModal } from '../components/RcReportModal';
import {
  markConversationRead,
  sendTextMessage,
  subscribeConversation,
  subscribeMessages,
} from '../services/rcChatService';
import { removeConnection } from '../services/rcConnectionService';
import { getPublicProfile } from '../services/rcProfileService';
import { blockUser } from '../services/rcSafetyService';
import type { RcConversation, RcMessage, RcPublicProfile } from '../types';
import {
  formatChatClock,
  formatRelativeTimeBn,
  getOtherParticipant,
  isRecentlyActive,
} from '../utils/rcHelpers';
import { validateRcMessage } from '../utils/rcValidation';

export function RcChatPage() {
  const { conversationId = '' } = useParams();
  const { user } = useAuth();
  const myUid = user?.uid || '';
  const navigate = useNavigate();

  const [conversation, setConversation] = useState<RcConversation | null>(null);
  const [messages, setMessages] = useState<RcMessage[]>([]);
  const [partner, setPartner] = useState<RcPublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  const [draft, setDraft] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isChatSoundEnabled());

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const markedReadIdsRef = useRef<Set<string>>(new Set());
  const readInFlightRef = useRef(false);
  const justSentRef = useRef(false);
  const initialScrollDoneRef = useRef(false);

  useEffect(() => {
    if (!conversationId || !myUid) return;
    setLoading(true);
    setAccessError(null);

    markedReadIdsRef.current.clear();
    initialScrollDoneRef.current = false;

    const unsubConv = subscribeConversation(
      conversationId,
      (conv) => {
        setConversation(conv);
        setLoading(false);
        if (!conv) {
          setAccessError('এই কথোপকথনটি খুঁজে পাওয়া যায়নি।');
          return;
        }
        const otherUid = getOtherParticipant(conv.participants, myUid);
        if (otherUid) {
          void getPublicProfile(otherUid)
            .then((p) => setPartner(p))
            .catch(() => {});
        }
      },
      (err) => {
        setLoading(false);
        const code = (err as { code?: string })?.code || '';
        setAccessError(
          code === 'permission-denied'
            ? 'এই চ্যাটে প্রবেশ করার অনুমতি আপনার নেই।'
            : 'এই চ্যাটটি লোড করা যায়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।',
        );
      },
    );

    const unsubMsgs = subscribeMessages(
      conversationId,
      (list) => {
        setMessages(list);
      },
      () => {
        // Handled via conversation subscription error
      },
    );

    return () => {
      unsubConv();
      unsubMsgs();
    };
  }, [conversationId, myUid]);

  // Smart auto-scroll: only scroll on initial load, after sending, or if already near the bottom
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || messages.length === 0) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (!initialScrollDoneRef.current || justSentRef.current || distanceFromBottom < 140) {
      bottomRef.current?.scrollIntoView({
        behavior: initialScrollDoneRef.current ? 'smooth' : 'auto',
      });
      initialScrollDoneRef.current = true;
      justSentRef.current = false;
    }
  }, [messages.length]);

  // Deduplicated read-receipt & unread-reset synchronization
  useEffect(() => {
    if (!conversation || !myUid || readInFlightRef.current) return;
    const resetUnreadCount = (conversation.unreadCount[myUid] || 0) > 0;
    const unreadMessageIds = messages
      .filter(
        (m) =>
          m.senderId !== myUid &&
          m.status !== 'read' &&
          !markedReadIdsRef.current.has(m.id),
      )
      .map((m) => m.id);

    if (!resetUnreadCount && unreadMessageIds.length === 0) return;

    readInFlightRef.current = true;
    unreadMessageIds.forEach((id) => markedReadIdsRef.current.add(id));
    void markConversationRead({
      conversationId: conversation.id,
      unreadMessageIds,
      resetUnreadCount,
    }).finally(() => {
      readInFlightRef.current = false;
    });
  }, [messages, conversation?.id, conversation?.unreadCount[myUid], myUid]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!conversation || !conversation.active) return;
    const err = validateRcMessage(draft);
    if (err) {
      setSendError(err);
      return;
    }
    setSendError(null);
    setSending(true);
    const toSend = draft;
    setDraft('');
    setEmojiOpen(false);
    try {
      justSentRef.current = true;
      await sendTextMessage({ conversation, text: toSend });
    } catch {
      justSentRef.current = false;
      setDraft(toSend);
      setSendError('বার্তা পাঠানো যায়নি। কানেকশন সক্রিয় আছে কিনা যাচাই করুন।');
    } finally {
      setSending(false);
    }
  };

  const handleRemoveConnection = async () => {
    if (!conversation) return;
    setMenuOpen(false);
    try {
      await removeConnection(conversation.id);
      navigate('/connect/connections');
    } catch {
      setSendError('কানেকশন সরানো যায়নি।');
    }
  };

  const handleBlock = async () => {
    if (!partner) return;
    setMenuOpen(false);
    try {
      await blockUser(partner.uid);
      navigate('/connect/connections');
    } catch {
      setSendError('ব্লক করা যায়নি।');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-3">
        <div className="h-14 animate-pulse rounded-2xl border border-[#E7E4DF] bg-white" />
        <div className="h-[55vh] animate-pulse rounded-2xl border border-[#E7E4DF] bg-white" />
      </div>
    );
  }

  if (accessError || !conversation) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#E7E4DF] bg-white p-8 text-center">
        <Lock className="mx-auto h-7 w-7 text-[#C90016]" />
        <h1 className="mt-3 text-[17px] font-bold text-[#18181B]">চ্যাট পাওয়া যায়নি</h1>
        <p className="mt-1.5 text-[13.5px] text-[#52525B]">
          {accessError || 'এই কথোপকথনে প্রবেশ করা যাচ্ছে না।'}
        </p>
        <Link
          to="/connect/connections"
          className="mt-5 inline-flex h-[42px] items-center justify-center rounded-xl bg-[#C90016] px-5 text-[14px] font-semibold text-white hover:bg-[#A80012]"
        >
          Connections-এ ফিরুন
        </Link>
      </div>
    );
  }

  const otherOnline = Boolean(
    partner?.privacy.showOnlineStatus &&
      isRecentlyActive(partner.online, partner.lastActiveAtMs),
  );

  return (
    <div className="mx-auto flex h-[calc(100vh-112px)] max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white md:h-[calc(100vh-136px)]">
      {/* Chat Header */}
      <div className="relative flex items-center justify-between gap-2 border-b border-[#EFECE8] px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            to="/connect/connections"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F2EF] hover:text-[#18181B]"
            aria-label="Connections-এ ফিরুন"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <RcAvatar
            name={partner?.displayName || 'সদস্য'}
            src={partner?.photoUrl}
            size="sm"
            online={otherOnline}
          />
          <div className="min-w-0">
            <h1 className="truncate text-[15px] leading-tight font-bold text-[#18181B]">
              {partner?.displayName || 'RC Connect সদস্য'}
            </h1>
            <p className="text-[11.5px] text-[#71717A]">
              {otherOnline
                ? 'অনলাইন'
                : partner?.privacy.showLastActive && partner.lastActiveAtMs > 0
                  ? `সক্রিয়: ${formatRelativeTimeBn(partner.lastActiveAtMs)}`
                  : partner?.privacy.showLocation && partner.cityArea
                    ? partner.cityArea
                    : 'ব্যক্তিগত চ্যাট'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              setChatSoundEnabled(next);
              if (next) {
                unlockMessageAudio();
                playIncomingMessageSound(true);
              }
            }}
            aria-label={soundEnabled ? 'চ্যাট সাউন্ড বন্ধ করুন' : 'চ্যাট সাউন্ড চালু করুন'}
            title={soundEnabled ? 'চ্যাট সাউন্ড চালু আছে' : 'চ্যাট সাউন্ড বন্ধ আছে'}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
              soundEnabled
                ? 'text-[#C90016] hover:bg-[#FDF2F3]'
                : 'text-[#71717A] hover:bg-[#F4F2EF]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-[18px] w-[18px]" />
            ) : (
              <VolumeX className="h-[18px] w-[18px]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F2EF]"
            aria-label="চ্যাট অপশন"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>

        {menuOpen && (
          <div className="absolute top-12 right-3 z-20 w-48 overflow-hidden rounded-xl border border-[#E7E4DF] bg-white shadow-lg">
            <button
              type="button"
              onClick={() => void handleRemoveConnection()}
              className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-[13px] font-medium text-[#18181B] hover:bg-[#FAF9F7]"
            >
              <UserMinus className="h-4 w-4 text-[#71717A]" />
              কানেকশন সরান
            </button>
            {partner && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setReportOpen(true);
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-[13px] font-medium text-[#18181B] hover:bg-[#FAF9F7]"
                >
                  <Flag className="h-4 w-4 text-[#71717A]" />
                  রিপোর্ট করুন
                </button>
                <button
                  type="button"
                  onClick={() => void handleBlock()}
                  className="flex w-full items-center gap-2 border-t border-[#EFECE8] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#C90016] hover:bg-[#FDF2F3]"
                >
                  <Ban className="h-4 w-4" />
                  ব্লক করুন
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Messages Feed */}
      <div
        ref={scrollContainerRef}
        className="flex-1 space-y-2.5 overflow-y-auto bg-[#FAF9F7] p-4"
      >
        {messages.length === 0 ? (
          <p className="py-10 text-center text-[13.5px] text-[#71717A]">
            প্রথম বার্তা পাঠিয়ে কথোপকথন শুরু করুন।
          </p>
        ) : (
          messages.map((msg) => {
            const mine = msg.senderId === myUid;
            return (
              <div
                key={msg.id}
                className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-[14px] leading-[1.5] ${
                    mine
                      ? 'rounded-br-md bg-[#C90016] text-white'
                      : 'rounded-bl-md border border-[#E7E4DF] bg-white text-[#18181B]'
                  }`}
                >
                  <p className="break-words whitespace-pre-wrap">{msg.text}</p>
                  <div
                    className={`mt-1 flex items-center justify-end gap-1 text-[10.5px] tabular-nums ${
                      mine ? 'text-white/80' : 'text-[#71717A]'
                    }`}
                  >
                    <span>{formatChatClock(msg.createdAtMs)}</span>
                    {mine &&
                      (msg.status === 'read' ? (
                        <CheckCheck className="h-3.5 w-3.5" aria-label="পড়া হয়েছে" />
                      ) : (
                        <Check className="h-3.5 w-3.5" aria-label="পাঠানো হয়েছে" />
                      ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Locked notice or Composer */}
      {!conversation.active ? (
        <div className="border-t border-[#EFECE8] bg-[#FAF9F7] px-4 py-3 text-center text-[13px] text-[#52525B]">
          কানেকশনটি আর সক্রিয় না থাকায় নতুন বার্তা পাঠানো বন্ধ রয়েছে।
        </div>
      ) : (
        <div className="relative border-t border-[#EFECE8] bg-white p-3">
          {emojiOpen && (
            <div className="mb-2 grid grid-cols-8 gap-1 rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] p-2">
              {RC_QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setDraft((prev) => `${prev}${emoji}`)}
                  className="flex h-8 items-center justify-center rounded-lg text-[18px] hover:bg-white"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {sendError && (
            <p className="mb-2 rounded-lg bg-[#FDF2F3] px-3 py-1.5 text-[12px] text-[#C90016]">
              {sendError}
            </p>
          )}

          <form onSubmit={(e) => void handleSend(e)} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEmojiOpen((v) => !v)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DFDBD5] text-[#52525B] hover:bg-[#FAF9F7]"
              aria-label="ইমোজি যোগ করুন"
            >
              <Smile className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={2000}
              placeholder="বার্তা লিখুন..."
              className="h-10 min-w-0 flex-1 rounded-xl border border-[#DFDBD5] bg-white px-3.5 text-[14px] focus:border-[#C90016] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C90016] text-white transition-colors hover:bg-[#A80012] disabled:opacity-50"
              aria-label="পাঠান"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {partner && (
        <RcReportModal
          open={reportOpen}
          targetUid={partner.uid}
          targetName={partner.displayName}
          refId={conversation.id}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}
