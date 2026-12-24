import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../../../lib/firebase';
import { tsToMillis, type RcNotification } from '../types';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');
  return uid;
}

/** Deterministic IDs guarantee duplicate prevention for the same event. */
export function makeRequestNotificationId(pairId: string, actorUid: string): string {
  return `req_${pairId}_${actorUid}`;
}

export function makeAcceptedNotificationId(pairId: string, actorUid: string): string {
  return `acc_${pairId}_${actorUid}`;
}

export function makeMessageNotificationId(conversationId: string, messageId: string): string {
  return `msg_${conversationId}_${messageId}`;
}

function mapNotification(data: Record<string, unknown>, id: string): RcNotification {
  return {
    id,
    recipientUid: String(data.recipientUid || ''),
    actorUid: String(data.actorUid || ''),
    type: (data.type || 'connection_request') as RcNotification['type'],
    refId: String(data.refId || ''),
    text: String(data.text || ''),
    read: data.read === true,
    createdAtMs: tsToMillis(data.createdAt),
  };
}

/** Real-time recipient-only notification stream (sorted newest-first client-side). */
export function subscribeMyNotifications(
  onUpdate: (items: RcNotification[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const uid = requireUid();
  const q = query(
    collection(db, 'rc_notifications'),
    where('recipientUid', '==', uid),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => mapNotification(d.data(), d.id))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(rows);
    },
    (err) => onError?.(err),
  );
}

export async function markRcNotificationRead(notifId: string): Promise<void> {
  requireUid();
  await updateDoc(doc(db, 'rc_notifications', notifId), {
    read: true,
    updatedAt: serverTimestamp(),
  });
}

/** Marks all provided unread notifications as read in safe sequential chunks of 25. */
export async function markAllRcNotificationsRead(unreadIds: string[]): Promise<void> {
  requireUid();
  const uniqueIds = Array.from(new Set(unreadIds.filter(Boolean)));
  if (uniqueIds.length === 0) return;

  for (let i = 0; i < uniqueIds.length; i += 25) {
    const chunk = uniqueIds.slice(i, i + 25);
    const batch = writeBatch(db);
    chunk.forEach((id) => {
      batch.update(doc(db, 'rc_notifications', id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  }
}

export function getNotificationDestination(notif: RcNotification): {
  kind: 'received_request' | 'conversation';
  path: string;
} {
  if (notif.type === 'connection_request') {
    return {
      kind: 'received_request',
      path: `/connect/connections?tab=received&highlight=${encodeURIComponent(notif.refId)}`,
    };
  }
  return {
    kind: 'conversation',
    path: `/connect/chats/${encodeURIComponent(notif.refId)}`,
  };
}
