import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../../../lib/firebase';
import {
  tsToMillis,
  type RcBlockRecord,
  type RcNotification,
  type RcReportCategory,
} from '../types';
import { makeBlockId, makePairId } from '../utils/rcHelpers';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');
  return uid;
}

export async function listMyBlocks(): Promise<RcBlockRecord[]> {
  const uid = requireUid();
  const snap = await getDocs(
    query(
      collection(db, 'rc_blocks'),
      where('blockerUid', '==', uid),
      limit(100),
    ),
  );
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      blockerUid: String(data.blockerUid || ''),
      blockedUid: String(data.blockedUid || ''),
      createdAtMs: tsToMillis(data.createdAt),
    };
  });
}

async function safeGetDoc(path: string, id: string) {
  try {
    const snap = await getDoc(doc(db, path, id));
    return snap.exists() ? snap : null;
  } catch {
    return null;
  }
}

export async function blockUser(targetUid: string): Promise<void> {
  const myUid = requireUid();
  if (myUid === targetUid) throw new Error('নিজেকে ব্লক করা যায় না।');

  const blockId = makeBlockId(myUid, targetUid);
  const pairId = makePairId(myUid, targetUid);

  const [blockSnap, connSnap, convSnap, reqSnap] = await Promise.all([
    safeGetDoc('rc_blocks', blockId),
    safeGetDoc('rc_connections', pairId),
    safeGetDoc('rc_conversations', pairId),
    safeGetDoc('rc_connection_requests', pairId),
  ]);

  const batch = writeBatch(db);
  let hasWrite = false;

  if (!blockSnap) {
    batch.set(doc(db, 'rc_blocks', blockId), {
      blockerUid: myUid,
      blockedUid: targetUid,
      createdAt: serverTimestamp(),
    });
    hasWrite = true;
  }
  if (connSnap) {
    batch.delete(doc(db, 'rc_connections', pairId));
    hasWrite = true;
  }
  if (convSnap && convSnap.data()?.active !== false) {
    batch.update(doc(db, 'rc_conversations', pairId), {
      active: false,
      updatedAt: serverTimestamp(),
    });
    hasWrite = true;
  }
  if (reqSnap) {
    batch.delete(doc(db, 'rc_connection_requests', pairId));
    hasWrite = true;
  }

  if (hasWrite) {
    await batch.commit();
  }
}

export async function unblockUser(targetUid: string): Promise<void> {
  const myUid = requireUid();
  await deleteDoc(doc(db, 'rc_blocks', makeBlockId(myUid, targetUid)));
}

export async function submitReport(params: {
  targetUid: string;
  category: RcReportCategory;
  reason: string;
  refId?: string;
}): Promise<void> {
  const myUid = requireUid();
  if (myUid === params.targetUid) throw new Error('নিজেকে রিপোর্ট করা যায় না।');
  await addDoc(collection(db, 'rc_reports'), {
    reporterUid: myUid,
    targetUid: params.targetUid,
    category: params.category,
    reason: params.reason.trim().slice(0, 500),
    refId: params.refId || '',
    status: 'open',
    createdAt: serverTimestamp(),
  });
}

export async function listMyNotifications(): Promise<RcNotification[]> {
  const uid = requireUid();
  const snap = await getDocs(
    query(
      collection(db, 'rc_notifications'),
      where('recipientUid', '==', uid),
      limit(30),
    ),
  );
  return snap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        recipientUid: String(data.recipientUid || ''),
        actorUid: String(data.actorUid || ''),
        type: (data.type || 'connection_request') as RcNotification['type'],
        refId: String(data.refId || ''),
        text: String(data.text || ''),
        read: data.read === true,
        createdAtMs: tsToMillis(data.createdAt),
      };
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function markNotificationRead(notifId: string): Promise<void> {
  await updateDoc(doc(db, 'rc_notifications', notifId), {
    read: true,
    updatedAt: serverTimestamp(),
  });
}
