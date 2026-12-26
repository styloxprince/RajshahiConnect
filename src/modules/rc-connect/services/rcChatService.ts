import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../../../lib/firebase';
import {
  tsToMillis,
  type RcConversation,
  type RcMessage,
  type RcMessageStatus,
  type RcMessageType,
} from '../types';
import { getOtherParticipant } from '../utils/rcHelpers';
import { makeMessageNotificationId } from './rcNotificationService';
import { triggerRcPushForNotification } from './rcPushService';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');
  return uid;
}

function mapConversation(data: Record<string, unknown>, id: string): RcConversation {
  const parts = Array.isArray(data.participants) ? data.participants.map(String) : [];
  const rawUnread = (data.unreadCount || {}) as Record<string, unknown>;
  const unreadCount: Record<string, number> = {};
  Object.entries(rawUnread).forEach(([k, v]) => {
    unreadCount[k] = typeof v === 'number' ? v : 0;
  });

  return {
    id,
    participants: [parts[0] || '', parts[1] || ''] as [string, string],
    active: data.active !== false,
    lastMessageId: data.lastMessageId ? String(data.lastMessageId) : undefined,
    lastMessageText: String(data.lastMessageText || ''),
    lastMessageSenderId: String(data.lastMessageSenderId || ''),
    lastMessageAtMs: tsToMillis(data.lastMessageAt),
    unreadCount,
    createdAtMs: tsToMillis(data.createdAt),
    updatedAtMs: tsToMillis(data.updatedAt),
  };
}

function mapMessage(data: Record<string, unknown>, id: string): RcMessage {
  return {
    id,
    senderId: String(data.senderId || ''),
    type: (data.type || 'text') as RcMessageType,
    text: String(data.text || ''),
    status: (data.status || 'sent') as RcMessageStatus,
    reactions:
      data.reactions && typeof data.reactions === 'object'
        ? (data.reactions as Record<string, string>)
        : {},
    mediaUrl: data.mediaUrl ? String(data.mediaUrl) : undefined,
    createdAtMs: tsToMillis(data.createdAt),
  };
}

export function subscribeMyConversations(
  onUpdate: (items: RcConversation[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const uid = requireUid();
  const q = query(
    collection(db, 'rc_conversations'),
    where('participants', 'array-contains', uid),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => mapConversation(d.data(), d.id))
        .filter((c) => c.active)
        .sort((a, b) => b.lastMessageAtMs - a.lastMessageAtMs);
      onUpdate(rows);
    },
    (err) => onError?.(err),
  );
}

export function subscribeConversation(
  conversationId: string,
  onUpdate: (item: RcConversation | null) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'rc_conversations', conversationId),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(mapConversation(snap.data(), snap.id));
    },
    (err) => onError?.(err),
  );
}

export function subscribeMessages(
  conversationId: string,
  onUpdate: (items: RcMessage[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'rc_conversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(150),
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => mapMessage(d.data(), d.id)));
    },
    (err) => onError?.(err),
  );
}

export async function sendTextMessage(params: {
  conversation: RcConversation;
  text: string;
}): Promise<void> {
  const myUid = requireUid();
  const cleanText = params.text.trim();
  if (!cleanText) return;
  const otherUid = getOtherParticipant(params.conversation.participants, myUid);

  const convRef = doc(db, 'rc_conversations', params.conversation.id);
  const msgRef = doc(collection(db, 'rc_conversations', params.conversation.id, 'messages'));

  const batch = writeBatch(db);
  batch.set(msgRef, {
    senderId: myUid,
    type: 'text',
    text: cleanText,
    status: 'sent',
    reactions: {},
    createdAt: serverTimestamp(),
  });
  batch.update(convRef, {
    lastMessageId: msgRef.id,
    lastMessageText: cleanText.slice(0, 120),
    lastMessageSenderId: myUid,
    lastMessageAt: serverTimestamp(),
    [`unreadCount.${otherUid}`]: increment(1),
    updatedAt: serverTimestamp(),
  });
  const notifId = makeMessageNotificationId(params.conversation.id, msgRef.id);
  batch.set(
    doc(db, 'rc_notifications', notifId),
    {
      recipientUid: otherUid,
      actorUid: myUid,
      type: 'message',
      refId: params.conversation.id,
      text: 'নতুন একটি বার্তা পাঠিয়েছেন।',
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  );

  await batch.commit();
  triggerRcPushForNotification(notifId);
}

export async function markConversationRead(params: {
  conversationId: string;
  unreadMessageIds: string[];
  resetUnreadCount: boolean;
}): Promise<string[]> {
  const myUid = auth.currentUser?.uid;
  if (!myUid) return [];

  const uniqueIds = Array.from(new Set(params.unreadMessageIds));
  if (!params.resetUnreadCount && uniqueIds.length === 0) return [];

  const marked: string[] = [];
  const convRef = doc(db, 'rc_conversations', params.conversationId);

  // Process all unread messages in safe sequential batches (max 25 per batch)
  const chunks: string[][] = [];
  for (let i = 0; i < uniqueIds.length; i += 25) {
    chunks.push(uniqueIds.slice(i, i + 25));
  }

  try {
    if (chunks.length === 0 && params.resetUnreadCount) {
      await updateDoc(convRef, {
        [`unreadCount.${myUid}`]: 0,
        updatedAt: serverTimestamp(),
      });
      return [];
    }

    for (let i = 0; i < chunks.length; i += 1) {
      const batch = writeBatch(db);
      if (i === 0 && params.resetUnreadCount) {
        batch.update(convRef, {
          [`unreadCount.${myUid}`]: 0,
          updatedAt: serverTimestamp(),
        });
      }
      chunks[i].forEach((id) => {
        batch.update(doc(db, 'rc_conversations', params.conversationId, 'messages', id), {
          status: 'read',
        });
      });
      await batch.commit();
      marked.push(...chunks[i]);
    }
    return marked;
  } catch {
    return marked;
  }
}
