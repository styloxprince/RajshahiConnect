import {
  EmailAuthProvider,
  applyActionCode,
  browserLocalPersistence,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  linkWithCredential,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  verifyPasswordResetCode,
  type User,
} from 'firebase/auth';
import { auth } from '../../../lib/firebase';
import { removeCachedRcPushToken } from './rcPushService';

let persistenceInitPromise: Promise<void> | null = null;

/** Ensure Firebase Auth persists sessions across reloads in browser local storage. */
export function ensureRcAuthPersistence(): Promise<void> {
  if (!persistenceInitPromise) {
    persistenceInitPromise = setPersistence(auth, browserLocalPersistence).catch(() => {
      // Fall back to SDK default persistence if storage is restricted (e.g. strict private mode).
      persistenceInitPromise = null;
    });
  }
  return persistenceInitPromise;
}

export function getProviderIds(user: User | null): string[] {
  if (!user) return [];
  return user.providerData.map((p) => p.providerId);
}

export function hasPasswordProvider(user: User | null): boolean {
  return getProviderIds(user).includes('password');
}

export function hasGoogleProvider(user: User | null): boolean {
  return getProviderIds(user).includes('google.com');
}

/** True for legacy Google-authenticated users who have not yet linked Email & Password. */
export function isGoogleOnlyUser(user: User | null): boolean {
  return Boolean(user && hasGoogleProvider(user) && !hasPasswordProvider(user));
}

export function mapRcAuthErrorBn(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'এই ইমেইলটি দিয়ে আগেই একটি অ্যাকাউন্ট তৈরি করা হয়েছে। অনুগ্রহ করে লগইন করুন অথবা "পাসওয়ার্ড ভুলে গেছেন?" ব্যবহার করুন।';
    case 'auth/credential-already-in-use':
      return 'এই ইমেইল ও পাসওয়ার্ডটি অন্য একটি অ্যাকাউন্টে আগেই যুক্ত আছে। ডুপ্লিকেট অ্যাকাউন্ট এড়াতে সাপোর্টে যোগাযোগ করুন।';
    case 'auth/provider-already-linked':
      return 'এই অ্যাকাউন্টে আগেই ইমেইল ও পাসওয়ার্ড যুক্ত করা হয়েছে।';
    case 'auth/invalid-email':
      return 'সঠিক ইমেইল ঠিকানা লিখুন।';
    case 'auth/missing-password':
    case 'auth/missing-email':
      return 'ইমেইল ও পাসওয়ার্ড সঠিকভাবে পূরণ করুন।';
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-credential':
      return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।';
    case 'auth/weak-password':
      return 'পাসওয়ার্ডটি খুবই সহজ। কমপক্ষে ৮ অক্ষরের শক্তিশালী পাসওয়ার্ড ব্যবহার করুন।';
    case 'auth/too-many-requests':
      return 'অনেকবার চেষ্টা করা হয়েছে। নিরাপত্তার জন্য কিছুক্ষণ পরে আবার চেষ্টা করুন।';
    case 'auth/network-request-failed':
      return 'ইন্টারনেট সংযোগে সমস্যা হচ্ছে। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।';
    case 'auth/user-disabled':
      return 'এই অ্যাকাউন্টটি সাময়িকভাবে নিষ্ক্রিয় করা হয়েছে।';
    case 'auth/requires-recent-login':
      return 'নিরাপত্তার জন্য আবার লগইন করা প্রয়োজন। অনুগ্রহ করে লগআউট করে পুনরায় লগইন করুন।';
    case 'auth/expired-action-code':
      return 'এই লিংকটির মেয়াদ শেষ হয়ে গেছে। নতুন লিংকের জন্য আবার অনুরোধ করুন।';
    case 'auth/invalid-action-code':
      return 'এই লিংকটি সঠিক নয় অথবা আগেই ব্যবহৃত হয়েছে।';
    case 'auth/operation-not-allowed':
      return 'Email/Password লগইন এখনো চালু করা হয়নি। Firebase Console থেকে Email/Password provider চালু করুন।';
    case 'auth/account-exists-with-different-credential':
      return 'এই ইমেইল দিয়ে অন্য পদ্ধতিতে অ্যাকাউন্ট রয়েছে। বিদ্যমান অ্যাকাউন্টে লগইন করে ইমেইল/পাসওয়ার্ড যুক্ত করুন।';
    default:
      return 'প্রক্রিয়াটি সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
}

export async function registerRcWithEmail(
  email: string,
  password: string,
): Promise<User> {
  await ensureRcAuthPersistence();
  const cleanEmail = email.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  // Send verification email right after account creation.
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function loginRcWithEmail(
  email: string,
  password: string,
): Promise<User> {
  await ensureRcAuthPersistence();
  const cleanEmail = email.trim().toLowerCase();
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return cred.user;
}

export async function resendRcVerificationEmail(user?: User | null): Promise<void> {
  const target = user ?? auth.currentUser;
  if (!target) {
    throw new Error('প্রথমে লগইন করুন।');
  }
  await sendEmailVerification(target);
}

export async function refreshRcAuthUser(): Promise<User | null> {
  const current = auth.currentUser;
  if (!current) return null;
  await reload(current);
  // Force token refresh so Firestore security rules immediately reflect email_verified.
  await current.getIdToken(true);
  return auth.currentUser;
}

export async function sendRcPasswordReset(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  await sendPasswordResetEmail(auth, cleanEmail);
}

export async function verifyRcPasswordResetCode(oobCode: string): Promise<string> {
  return verifyPasswordResetCode(auth, oobCode);
}

export async function confirmRcPasswordReset(
  oobCode: string,
  newPassword: string,
): Promise<void> {
  await confirmPasswordReset(auth, oobCode, newPassword);
}

export async function applyRcEmailVerificationCode(oobCode: string): Promise<void> {
  await applyActionCode(auth, oobCode);
}

export async function changeRcPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.email) {
    throw new Error('প্রথমে লগইন করুন।');
  }
  const credential = EmailAuthProvider.credential(current.email, currentPassword);
  await reauthenticateWithCredential(current, credential);
  await updatePassword(current, newPassword);
}

/**
 * Safely links an Email & Password credential onto an existing Google-authenticated
 * Firebase Auth user WITHOUT changing the UID or any Firestore documents.
 */
export async function linkEmailPasswordToCurrentUser(
  email: string,
  newPassword: string,
): Promise<User> {
  const current = auth.currentUser;
  if (!current) {
    throw new Error('প্রথমে লগইন করুন।');
  }
  if (hasPasswordProvider(current)) {
    const err = new Error('provider-already-linked') as Error & { code: string };
    err.code = 'auth/provider-already-linked';
    throw err;
  }
  // Always prefer the existing account's verified Google email to prevent accidental mismatch.
  const targetEmail = (current.email || email).trim().toLowerCase();
  const credential = EmailAuthProvider.credential(targetEmail, newPassword);
  const result = await linkWithCredential(current, credential);
  await reload(result.user);
  await result.user.getIdToken(true);
  if (!result.user.emailVerified) {
    await sendEmailVerification(result.user);
  }
  return result.user;
}

export async function logoutRcAccount(): Promise<void> {
  await removeCachedRcPushToken(auth.currentUser?.uid);
  await signOut(auth);
}
