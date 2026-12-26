import type { RcConversation } from '../types';

export interface ConversationSnapshot {
  lastMessageId: string;
  lastMessageAtMs: number;
  unread: number;
}

const SOUND_PREF_KEY = 'rc_chat_sound_enabled';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function isChatSoundEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    return raw !== '0';
  } catch {
    return true;
  }
}

export function setChatSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Non-critical preference storage
  }
}

/** Unlocks the Web Audio context after a user gesture so incoming chimes play cleanly. */
export function unlockMessageAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  } catch {
    // Ignore autoplay/context errors safely
  }
}

/** Plays a soft two-note incoming message chime via the Web Audio API (no external audio assets). */
export function playIncomingMessageSound(force = false): void {
  if (!force && !isChatSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    const notes = [
      { freq: 880, start: 0, duration: 0.11 }, // A5
      { freq: 1174.66, start: 0.1, duration: 0.18 }, // D6
    ];

    notes.forEach(({ freq, start, duration }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.11, now + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });
  } catch {
    // Safely ignore if audio output is unavailable
  }
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** Shows a native browser notification when permitted and the user is not actively focused on the tab. */
export function showBrowserChatNotification(params: {
  title: string;
  body: string;
  tag: string;
  onClick: () => void;
}): void {
  if (getBrowserNotificationPermission() !== 'granted') return;
  try {
    const isHidden =
      typeof document !== 'undefined' &&
      (document.visibilityState === 'hidden' || !document.hasFocus());
    if (!isHidden) return;

    const notif = new Notification(params.title, {
      body: params.body,
      tag: params.tag,
    });
    notif.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore iframe focus restriction
      }
      params.onClick();
      notif.close();
    };
  } catch {
    // Safely ignore restricted browser/iframe notification errors
  }
}

/**
 * Pure detector that compares the latest conversation snapshot against the previous one
 * and returns only genuinely new incoming messages from other users.
 */
export function detectNewIncomingMessages(params: {
  prevSnapshots: Map<string, ConversationSnapshot>;
  nextConversations: RcConversation[];
  myUid: string;
  isInitialLoad: boolean;
}): {
  incoming: RcConversation[];
  nextSnapshots: Map<string, ConversationSnapshot>;
} {
  const nextSnapshots = new Map<string, ConversationSnapshot>();
  const incoming: RcConversation[] = [];

  for (const conv of params.nextConversations) {
    const snap: ConversationSnapshot = {
      lastMessageId: conv.lastMessageId || '',
      lastMessageAtMs: conv.lastMessageAtMs || 0,
      unread: params.myUid ? conv.unreadCount[params.myUid] || 0 : 0,
    };
    nextSnapshots.set(conv.id, snap);

    if (params.isInitialLoad || !params.myUid) continue;
    if (!conv.lastMessageSenderId || conv.lastMessageSenderId === params.myUid) continue;
    if (!snap.lastMessageAtMs && !snap.lastMessageId) continue;

    const prev = params.prevSnapshots.get(conv.id);
    if (!prev) {
      if (snap.unread > 0 || Boolean(conv.lastMessageText)) {
        incoming.push(conv);
      }
      continue;
    }

    const idChanged = Boolean(snap.lastMessageId && snap.lastMessageId !== prev.lastMessageId);
    const timeAdvanced = !snap.lastMessageId && snap.lastMessageAtMs > prev.lastMessageAtMs;
    const unreadIncreased = snap.unread > prev.unread;

    if (idChanged || timeAdvanced || unreadIncreased) {
      incoming.push(conv);
    }
  }

  return { incoming, nextSnapshots };
}
