import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  deleteDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../../../lib/firebase';
import {
  tsToMillis,
  type RcConnection,
  type RcConnectionRequest,
  type RcRequestStatus,
} from '../types';
import { makePairId } from '../utils/rcHelpers';
import {
  makeAcceptedNotificationId,
  makeRequestNotificationId,
} from './rcNotificationService';
import { triggerRcPushForNotification } from './rcPushService';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');
  return uid;
}

function mapRequest(data: Record<string, unknown>, id: string): RcConnectionRequest {
  return {
    id,
    fromUid: String(data.fromUid || ''),
    toUid: String(data.toUid || ''),
    status: (data.status || 'pending') as RcRequestStatus,
    note: String(data.note || ''),
    createdAtMs: tsToMillis(data.createdAt),
    updatedAtMs: tsToMillis(data.updatedAt),
  };
}

export async function listReceivedRequests(): Promise<RcConnectionRequest[]> {
  const uid = requireUid();
  const snap = await getDocs(
    query(
      collection(db, 'rc_connection_requests'),
      where('toUid', '==', uid),
      where('status', '==', 'pending'),
      limit(50),
    ),
  );
  return snap.docs
    .map((d) => mapRequest(d.data(), d.id))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function listSentRequests(): Promise<RcConnectionRequest[]> {
  const uid = requireUid();
  const snap = await getDocs(
    query(
      collection(db, 'rc_connection_requests'),
      where('fromUid', '==', uid),
      where('status', '==', 'pending'),
      limit(50),
    ),
  );
  return snap.docs
    .map((d) => mapRequest(d.data(), d.id))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function listMyConnections(): Promise<RcConnection[]> {
  const uid = requireUid();
  const snap = await getDocs(
    query(
      collection(db, 'rc_connections'),
      where('participants', 'array-contains', uid),
      limit(100),
    ),
  );
  return snap.docs
    .map((d) => {
      const data = d.data();
      const parts = Array.isArray(data.participants) ? data.participants.map(String) : [];
      return {
        id: d.id,
        participants: [parts[0] || '', parts[1] || ''] as [string, string],
        acceptedBy: String(data.acceptedBy || ''),
        createdAtMs: tsToMillis(data.createdAt),
      };
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export function subscribeReceivedRequests(
  onUpdate: (items: RcConnectionRequest[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const uid = requireUid();
  const q = query(
    collection(db, 'rc_connection_requests'),
    where('toUid', '==', uid),
    where('status', '==', 'pending'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs
          .map((d) => mapRequest(d.data(), d.id))
          .sort((a, b) => b.createdAtMs - a.createdAtMs),
      );
    },
    (err) => onError?.(err),
  );
}

export function subscribeSentRequests(
  onUpdate: (items: RcConnectionRequest[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const uid = requireUid();
  const q = query(
    collection(db, 'rc_connection_requests'),
    where('fromUid', '==', uid),
    where('status', '==', 'pending'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs
          .map((d) => mapRequest(d.data(), d.id))
          .sort((a, b) => b.createdAtMs - a.createdAtMs),
      );
    },
    (err) => onError?.(err),
  );
}

export function subscribeMyConnections(
  onUpdate: (items: RcConnection[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const uid = requireUid();
  const q = query(
    collection(db, 'rc_connections'),
    where('participants', 'array-contains', uid),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs
          .map((d) => {
            const data = d.data();
            const parts = Array.isArray(data.participants) ? data.participants.map(String) : [];
            return {
              id: d.id,
              participants: [parts[0] || '', parts[1] || ''] as [string, string],
              acceptedBy: String(data.acceptedBy || ''),
              createdAtMs: tsToMillis(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs),
      );
    },
    (err) => onError?.(err),
  );
}

export async function sendConnectionRequest(toUid: string, note = ''): Promise<void> {
  const fromUid = requireUid();
  if (fromUid === toUid) {
    throw new Error('নিজেকে কানেকশন অনুরোধ পাঠানো যায় না।');
  }
  const pairId = makePairId(fromUid, toUid);
  const reqRef = doc(db, 'rc_connection_requests', pairId);
  const existingReq = await getDoc(reqRef);

  const cleanNote = note.trim().slice(0, 160);
  if (existingReq.exists()) {
    const status = existingReq.data().status as RcRequestStatus;
    if (status === 'pending') {
      throw new Error('একটি অনুরোধ ইতিমধ্যেই অপেক্ষমাণ আছে।');
    }
    if (status === 'accepted') {
      throw new Error('আপনারা ইতিমধ্যেই কানেক্টেড।');
    }
    // Re-send allowed after prior decline/cancel via batch with notification
    const batch = writeBatch(db);
    batch.set(reqRef, {
      fromUid,
      toUid,
      status: 'pending',
      note: cleanNote,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const resendNotifId = makeRequestNotificationId(pairId, fromUid);
    batch.set(
      doc(db, 'rc_notifications', resendNotifId),
      {
        recipientUid: toUid,
        actorUid: fromUid,
        type: 'connection_request',
        refId: pairId,
        text: 'আপনাকে একটি নতুন কানেকশন অনুরোধ পাঠিয়েছেন।',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    );
    await batch.commit();
    triggerRcPushForNotification(resendNotifId);
    return;
  }

  const batch = writeBatch(db);
  batch.set(reqRef, {
    fromUid,
    toUid,
    status: 'pending',
    note: cleanNote,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const reqNotifId = makeRequestNotificationId(pairId, fromUid);
  batch.set(
    doc(db, 'rc_notifications', reqNotifId),
    {
      recipientUid: toUid,
      actorUid: fromUid,
      type: 'connection_request',
      refId: pairId,
      text: 'আপনাকে একটি নতুন কানেকশন অনুরোধ পাঠিয়েছেন।',
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  );
  await batch.commit();
  triggerRcPushForNotification(reqNotifId);
}

export async function acceptConnectionRequest(req: RcConnectionRequest): Promise<string> {
  const myUid = requireUid();
  if (req.toUid !== myUid) {
    throw new Error('এই অনুরোধ গ্রহণ করার অনুমতি নেই।');
  }
  const pairId = makePairId(req.fromUid, req.toUid);
  const sortedParticipants: [string, string] =
    req.fromUid < req.toUid ? [req.fromUid, req.toUid] : [req.toUid, req.fromUid];

  const convRef = doc(db, 'rc_conversations', pairId);
  const existingConv = await getDoc(convRef);

  const batch = writeBatch(db);
  batch.update(doc(db, 'rc_connection_requests', pairId), {
    status: 'accepted',
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'rc_connections', pairId), {
    pairId,
    participants: sortedParticipants,
    acceptedBy: myUid,
    createdAt: serverTimestamp(),
  });

  if (existingConv.exists()) {
    // Reactivate existing conversation safely, preserving message history & original createdAt
    batch.update(convRef, {
      active: true,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(convRef, {
      pairId,
      participants: sortedParticipants,
      active: true,
      lastMessageId: '',
      lastMessageText: '',
      lastMessageSenderId: '',
      lastMessageAt: serverTimestamp(),
      unreadCount: {
        [sortedParticipants[0]]: 0,
        [sortedParticipants[1]]: 0,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const accNotifId = makeAcceptedNotificationId(pairId, myUid);
  batch.set(
    doc(db, 'rc_notifications', accNotifId),
    {
      recipientUid: req.fromUid,
      actorUid: myUid,
      type: 'connection_accepted',
      refId: pairId,
      text: 'আপনার কানেকশন অনুরোধ গ্রহণ করেছেন।',
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  );

  await batch.commit();
  triggerRcPushForNotification(accNotifId);
  return pairId;
}

export async function declineConnectionRequest(req: RcConnectionRequest): Promise<void> {
  const myUid = requireUid();
  if (req.toUid !== myUid) throw new Error('অনুমতি নেই।');
  await updateDoc(doc(db, 'rc_connection_requests', req.id), {
    status: 'declined',
    updatedAt: serverTimestamp(),
  });
}

export async function cancelSentRequest(req: RcConnectionRequest): Promise<void> {
  const myUid = requireUid();
  if (req.fromUid !== myUid) throw new Error('অনুমতি নেই।');
  await deleteDoc(doc(db, 'rc_connection_requests', req.id));
}

export async function removeConnection(pairId: string): Promise<void> {
  requireUid();
  const batch = writeBatch(db);
  batch.delete(doc(db, 'rc_connections', pairId));
  batch.update(doc(db, 'rc_conversations', pairId), {
    active: false,
    updatedAt: serverTimestamp(),
  });
  batch.delete(doc(db, 'rc_connection_requests', pairId));
  await batch.commit();
}
