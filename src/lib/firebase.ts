import { initializeApp } from 'firebase/app';
import { ReCaptchaV3Provider, initializeAppCheck } from 'firebase/app-check';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyCeMbRcXEAi5SbvBBqyEXjH7kR8XTzOpws',
  authDomain: 'rajshahiconnect-e8641.firebaseapp.com',
  projectId: 'rajshahiconnect',
  storageBucket: 'rajshahiconnect.firebasestorage.app',
  messagingSenderId: '805774115353',
  appId: '1:805774115353:web:b06b16fcb186a511ffa088',
  measurementId: 'G-4YT74GRT8K',
};

export const app = initializeApp(firebaseConfig);

// Firebase App Check activates only when a real reCAPTCHA v3 site key is configured.
const recaptchaSiteKey =
  (import.meta.env?.VITE_RECAPTCHA_SITE_KEY as string | undefined)?.trim() || '';

export const isAppCheckConfigured = Boolean(recaptchaSiteKey);

if (typeof window !== 'undefined' && isAppCheckConfigured) {
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

export const firestoreDatabaseId =
  'ai-studio-rajshahiconnect-ad3cc8db-1304-4bda-8912-f87fa1e0b5d4';

// Public Web Push certificate key (safe for browser clients; overridable via VITE_FIREBASE_VAPID_KEY).
export const FIREBASE_VAPID_KEY =
  (import.meta.env?.VITE_FIREBASE_VAPID_KEY as string | undefined)?.trim() ||
  'BI8yviLxX8K722k5N7WSxlo58CWiEmN8thuMvVaRR-5zF006p3cwYfhB0o6WT-QKJzfSLqJFj3u81DJEtT4VikM';

export const db = getFirestore(app, firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'islamprince033661@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
