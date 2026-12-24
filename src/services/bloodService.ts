import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  deleteDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../lib/firebase';
import {
  canonicalBdMobile,
  normalizeBdMobile,
  type BloodGroup,
} from '../utils/bloodValidation';

export type DonorStatus = 'active' | 'suspended';
export type RequestStatus = 'active' | 'fulfilled' | 'expired';

export interface PublicDonorRecord {
  id: string;
  displayName: string;
  bloodGroup: BloodGroup;
  area: string;
  lastDonationDate: string;
  publicPhoneVisible: boolean;
  publicPhone: string;
  status: DonorStatus;
  createdAtMs: number;
}

export interface ModeratorDonorRecord extends PublicDonorRecord {
  fullName: string;
  mobile: string;
  contactConsent: boolean;
  publicPhoneConsent: boolean;
  dedupeKey: string;
}

export interface PublicBloodRequestRecord {
  id: string;
  patientName: string;
  bloodGroup: BloodGroup;
  hospitalLocation: string;
  requiredDate: string;
  bags: number;
  isEmergency: boolean;
  status: RequestStatus;
  createdAtMs: number;
}

export interface ModeratorBloodRequestRecord extends PublicBloodRequestRecord {
  contactMobile: string;
  dedupeKey: string;
}

export interface UserRoleRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'moderator';
  active: boolean;
  grantedBy: string;
  createdAtMs: number;
}

const COOLDOWN_MS = 30_000;
const DONOR_COOLDOWN_KEY = 'rc_blood_donor_last_submit';
const REQUEST_COOLDOWN_KEY = 'rc_blood_request_last_submit';

function readMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return 0;
}

function checkClientCooldown(storageKey: string): void {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return;
    const elapsed = Date.now() - Number(raw);
    if (elapsed >= 0 && elapsed < COOLDOWN_MS) {
      const waitSec = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
      throw new Error(`অনুগ্রহ করে ${waitSec} সেকেন্ড পর আবার চেষ্টা করুন।`);
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('সেকেন্ড')) {
      throw err;
    }
  }
}

function markClientCooldown(storageKey: string): void {
  try {
    window.localStorage.setItem(storageKey, String(Date.now()));
  } catch {
    // Ignore storage quota errors
  }
}

function generateId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
      : Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
  return `${prefix}_${randomPart}`;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeDonorDedupeKey(mobile: string): Promise<string> {
  const hash = await sha256Hex(`rc:donor:${canonicalBdMobile(mobile)}`);
  return `dl_${hash}`;
}

export async function computeRequestDedupeKey(
  mobile: string,
  bloodGroup: BloodGroup,
  requiredDate: string,
): Promise<string> {
  const hash = await sha256Hex(
    `rc:req:${canonicalBdMobile(mobile)}|${bloodGroup}|${requiredDate}`,
  );
  return `rl_${hash}`;
}

function isDuplicateWriteError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code || '';
  const message = error instanceof Error ? error.message : String(error);
  return (
    code === 'already-exists' ||
    code === 'permission-denied' ||
    message.includes('ALREADY_EXISTS') ||
    message.includes('PERMISSION_DENIED')
  );
}

// --- Public Write Operations (NO sign-in required, NO approval queue) ---

export async function registerBloodDonor(input: {
  fullName: string;
  mobile: string;
  bloodGroup: BloodGroup;
  area: string;
  lastDonationDate: string;
  contactConsent: boolean;
  publicPhoneConsent: boolean;
}): Promise<PublicDonorRecord> {
  checkClientCooldown(DONOR_COOLDOWN_KEY);

  const donorId = generateId('dnr');
  const cleanName = input.fullName.trim();
  const cleanMobile = normalizeBdMobile(input.mobile);
  const cleanArea = input.area.trim();
  const cleanDate = input.lastDonationDate || '';
  const publicPhone = input.publicPhoneConsent ? cleanMobile : '';
  const dedupeKey = await computeDonorDedupeKey(cleanMobile);

  const publicRef = doc(db, 'public_donors', donorId);
  const privateRef = doc(db, 'donor_private', donorId);
  const dedupeRef = doc(db, 'donor_dedupe', dedupeKey);

  const batch = writeBatch(db);
  batch.set(dedupeRef, {
    recordId: donorId,
    createdAt: serverTimestamp(),
  });
  batch.set(privateRef, {
    fullName: cleanName,
    mobile: cleanMobile,
    bloodGroup: input.bloodGroup,
    area: cleanArea,
    lastDonationDate: cleanDate,
    contactConsent: input.contactConsent,
    publicPhoneConsent: input.publicPhoneConsent,
    dedupeKey,
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(publicRef, {
    displayName: cleanName,
    bloodGroup: input.bloodGroup,
    area: cleanArea,
    lastDonationDate: cleanDate,
    publicPhoneVisible: input.publicPhoneConsent,
    publicPhone,
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    markClientCooldown(DONOR_COOLDOWN_KEY);
    return {
      id: donorId,
      displayName: cleanName,
      bloodGroup: input.bloodGroup,
      area: cleanArea,
      lastDonationDate: cleanDate,
      publicPhoneVisible: input.publicPhoneConsent,
      publicPhone,
      status: 'active',
      createdAtMs: Date.now(),
    };
  } catch (error) {
    if (isDuplicateWriteError(error)) {
      throw new Error('এই মোবাইল নম্বর দিয়ে আগেই রক্তদাতা নিবন্ধন করা হয়েছে বা তথ্য সঠিক নয়।');
    }
    handleFirestoreError(error, OperationType.WRITE, `public_donors/${donorId}`);
  }
}

export async function createBloodRequest(input: {
  patientName: string;
  bloodGroup: BloodGroup;
  hospitalLocation: string;
  requiredDate: string;
  bags: number;
  contactMobile: string;
  isEmergency?: boolean;
}): Promise<PublicBloodRequestRecord> {
  checkClientCooldown(REQUEST_COOLDOWN_KEY);

  const requestId = generateId('req');
  const cleanPatient = input.patientName.trim();
  const cleanHospital = input.hospitalLocation.trim();
  const cleanMobile = normalizeBdMobile(input.contactMobile);
  const isEmergency = Boolean(input.isEmergency);
  const dedupeKey = await computeRequestDedupeKey(
    cleanMobile,
    input.bloodGroup,
    input.requiredDate,
  );

  const requestRef = doc(db, 'blood_requests', requestId);
  const contactRef = doc(db, 'blood_request_contacts', requestId);
  const dedupeRef = doc(db, 'request_dedupe', dedupeKey);

  const batch = writeBatch(db);
  batch.set(dedupeRef, {
    recordId: requestId,
    createdAt: serverTimestamp(),
  });
  batch.set(contactRef, {
    contactMobile: cleanMobile,
    dedupeKey,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(requestRef, {
    patientName: cleanPatient,
    bloodGroup: input.bloodGroup,
    hospitalLocation: cleanHospital,
    requiredDate: input.requiredDate,
    bags: input.bags,
    isEmergency,
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    markClientCooldown(REQUEST_COOLDOWN_KEY);
    return {
      id: requestId,
      patientName: cleanPatient,
      bloodGroup: input.bloodGroup,
      hospitalLocation: cleanHospital,
      requiredDate: input.requiredDate,
      bags: input.bags,
      isEmergency,
      status: 'active',
      createdAtMs: Date.now(),
    };
  } catch (error) {
    if (isDuplicateWriteError(error)) {
      throw new Error('এই নম্বর, রক্তের গ্রুপ ও তারিখে একই অনুরোধ আগেই জমা দেওয়া হয়েছে বা তথ্য সঠিক নয়।');
    }
    handleFirestoreError(error, OperationType.WRITE, `blood_requests/${requestId}`);
  }
}

// --- Public Read Operations (Strictly public, PII-safe collections only) ---

export async function searchPublicDonors(filters: {
  bloodGroup?: string;
  area?: string;
}): Promise<PublicDonorRecord[]> {
  const path = 'public_donors';
  try {
    const constraints = [where('status', '==', 'active')];
    if (filters.bloodGroup) {
      constraints.push(where('bloodGroup', '==', filters.bloodGroup));
    }
    const q = query(collection(db, path), ...constraints, limit(50));
    const snap = await getDocs(q);

    const rows: PublicDonorRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        displayName: String(data.displayName || ''),
        bloodGroup: data.bloodGroup as BloodGroup,
        area: String(data.area || ''),
        lastDonationDate: String(data.lastDonationDate || ''),
        publicPhoneVisible: data.publicPhoneVisible === true,
        publicPhone: data.publicPhoneVisible === true ? String(data.publicPhone || '') : '',
        status: data.status as DonorStatus,
        createdAtMs: readMillis(data.createdAt),
      };
    });

    const filtered = filters.area
      ? rows.filter((row) => row.area === filters.area)
      : rows;

    return filtered.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listPublicBloodRequests(filters?: {
  bloodGroup?: string;
}): Promise<PublicBloodRequestRecord[]> {
  const path = 'blood_requests';
  try {
    const constraints = [where('status', 'in', ['active', 'fulfilled'])];
    if (filters?.bloodGroup) {
      constraints.push(where('bloodGroup', '==', filters.bloodGroup));
    }
    const q = query(collection(db, path), ...constraints, limit(50));
    const snap = await getDocs(q);

    const rows: PublicBloodRequestRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        patientName: String(data.patientName || ''),
        bloodGroup: data.bloodGroup as BloodGroup,
        hospitalLocation: String(data.hospitalLocation || ''),
        requiredDate: String(data.requiredDate || ''),
        bags: Number(data.bags || 1),
        isEmergency: data.isEmergency === true,
        status: data.status as RequestStatus,
        createdAtMs: readMillis(data.createdAt),
      };
    });

    return rows.sort((a, b) => {
      // Active before fulfilled
      if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
      // Emergency first
      if (a.isEmergency !== b.isEmergency) return a.isEmergency ? -1 : 1;
      return b.createdAtMs - a.createdAtMs;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Moderator / Admin Operations ---

export async function listAllDonorsForModerator(): Promise<ModeratorDonorRecord[]> {
  try {
    const [privSnap, pubSnap] = await Promise.all([
      getDocs(query(collection(db, 'donor_private'), limit(100))),
      getDocs(query(collection(db, 'public_donors'), limit(100))),
    ]);

    const pubMap = new Map(pubSnap.docs.map((d) => [d.id, d.data()]));

    const rows: ModeratorDonorRecord[] = privSnap.docs.map((d) => {
      const priv = d.data();
      const pub = pubMap.get(d.id);
      return {
        id: d.id,
        fullName: String(priv.fullName || ''),
        displayName: String(pub?.displayName || priv.fullName || ''),
        mobile: String(priv.mobile || ''),
        bloodGroup: priv.bloodGroup as BloodGroup,
        area: String(priv.area || ''),
        lastDonationDate: String(priv.lastDonationDate || ''),
        contactConsent: priv.contactConsent === true,
        publicPhoneConsent: priv.publicPhoneConsent === true,
        dedupeKey: String(priv.dedupeKey || ''),
        publicPhoneVisible: pub?.publicPhoneVisible === true,
        publicPhone: pub?.publicPhoneVisible === true ? String(pub?.publicPhone || '') : '',
        status: (pub?.status || priv.status || 'active') as DonorStatus,
        createdAtMs: readMillis(priv.createdAt),
      };
    });

    return rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donor_private');
  }
}

export async function setDonorStatus(
  donorId: string,
  status: DonorStatus,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'public_donors', donorId), {
    status,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'donor_private', donorId), {
    status,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `public_donors/${donorId}`);
  }
}

export async function deleteDonor(donorId: string, dedupeKey: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'public_donors', donorId));
  batch.delete(doc(db, 'donor_private', donorId));
  if (dedupeKey) {
    batch.delete(doc(db, 'donor_dedupe', dedupeKey));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `public_donors/${donorId}`);
  }
}

export async function listAllRequestsForModerator(): Promise<ModeratorBloodRequestRecord[]> {
  try {
    const [reqSnap, contactSnap] = await Promise.all([
      getDocs(query(collection(db, 'blood_requests'), limit(100))),
      getDocs(query(collection(db, 'blood_request_contacts'), limit(100))),
    ]);

    const contactMap = new Map(contactSnap.docs.map((d) => [d.id, d.data()]));

    const rows: ModeratorBloodRequestRecord[] = reqSnap.docs.map((d) => {
      const data = d.data();
      const contact = contactMap.get(d.id);
      return {
        id: d.id,
        patientName: String(data.patientName || ''),
        bloodGroup: data.bloodGroup as BloodGroup,
        hospitalLocation: String(data.hospitalLocation || ''),
        requiredDate: String(data.requiredDate || ''),
        bags: Number(data.bags || 1),
        isEmergency: data.isEmergency === true,
        status: data.status as RequestStatus,
        contactMobile: String(contact?.contactMobile || ''),
        dedupeKey: String(contact?.dedupeKey || ''),
        createdAtMs: readMillis(data.createdAt),
      };
    });

    return rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blood_requests');
  }
}

export async function setBloodRequestStatus(
  requestId: string,
  status: RequestStatus,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'blood_requests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `blood_requests/${requestId}`);
  }
}

export async function toggleBloodRequestEmergency(
  requestId: string,
  isEmergency: boolean,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'blood_requests', requestId), {
      isEmergency,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `blood_requests/${requestId}`);
  }
}

export async function deleteBloodRequest(
  requestId: string,
  dedupeKey: string,
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'blood_requests', requestId));
  batch.delete(doc(db, 'blood_request_contacts', requestId));
  if (dedupeKey) {
    batch.delete(doc(db, 'request_dedupe', dedupeKey));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `blood_requests/${requestId}`);
  }
}

// --- Admin Role Management ---

export async function listUserRoles(): Promise<UserRoleRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'user_roles'), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        email: String(data.email || ''),
        displayName: String(data.displayName || ''),
        role: data.role as 'admin' | 'moderator',
        active: data.active === true,
        grantedBy: String(data.grantedBy || ''),
        createdAtMs: readMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'user_roles');
  }
}

export async function grantUserRole(input: {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'moderator';
}): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid) throw new Error('অ্যাডমিন লগইন প্রয়োজন।');
  const cleanUid = input.uid.trim();
  const path = `user_roles/${cleanUid}`;
  try {
    await setDoc(doc(db, 'user_roles', cleanUid), {
      uid: cleanUid,
      email: input.email.trim().toLowerCase(),
      displayName: input.displayName.trim(),
      role: input.role,
      active: true,
      grantedBy: currentUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeUserRole(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'user_roles', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `user_roles/${uid}`);
  }
}
