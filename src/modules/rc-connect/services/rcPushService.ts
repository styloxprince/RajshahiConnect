import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { getMessaging, getToken, isSupported as isMessagingSupported } from 'firebase/messaging';
import { app, auth, db, FIREBASE_VAPID_KEY } from '../../../lib/firebase';

const PUSH_SW_PATH = '/firebase-messaging-sw.js';
const PUSH_SW_SCOPE = '/firebase-cloud-messaging-push-scope';
const CACHE_KEY_PREFIX = 'rc_push_token_synced_v1:';

export type PushRegistrationStatus =
  | 'registered'
  | 'unsupported'
  | 'permission_denied'
  | 'permission_default'
  | 'failed';

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window &&
    typeof crypto !== 'undefined' &&
    Boolean(crypto.subtle)
  );
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function getPushServiceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration(PUSH_SW_SCOPE);
  if (existing) {
    return existing;
  }
  return navigator.serviceWorker.register(PUSH_SW_PATH, {
    scope: PUSH_SW_SCOPE,
  });
}

function getCachedTokenHash(uid: string): string | null {
  try {
    return window.sessionStorage.getItem(`${CACHE_KEY_PREFIX}${uid}`);
  } catch {
    return null;
  }
}

function setCachedTokenHash(uid: string, tokenHash: string | null): void {
  try {
    if (tokenHash) {
      window.sessionStorage.setItem(`${CACHE_KEY_PREFIX}${uid}`, tokenHash);
    } else {
      window.sessionStorage.removeItem(`${CACHE_KEY_PREFIX}${uid}`);
    }
  } catch {
    // Non-critical cache storage
  }
}

/**
 * Registers the current browser/device for closed-app FCM push notifications
 * and stores the token under /rc_push_tokens/{uid}/devices/{tokenHash}.
 */
export async function registerRcPushToken(options?: {
  force?: boolean;
}): Promise<PushRegistrationStatus> {
  const uid = auth.currentUser?.uid;
  if (!uid || !isWebPushSupported()) return 'unsupported';

  if (Notification.permission === 'denied') return 'permission_denied';
  if (Notification.permission !== 'granted') return 'permission_default';
  if (!FIREBASE_VAPID_KEY) return 'failed';

  try {
    const supported = await isMessagingSupported();
    if (!supported) return 'unsupported';

    const registration = await getPushServiceWorkerRegistration();
    const messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey: FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (!token || token.length < 20 || token.length > 512) {
      return 'failed';
    }

    const tokenHash = await sha256Hex(token);
    if (!options?.force && getCachedTokenHash(uid) === tokenHash) {
      return 'registered';
    }

    const userAgent = (navigator.userAgent || 'web').slice(0, 200);
    const tokenRef = doc(db, 'rc_push_tokens', uid, 'devices', tokenHash);
    const existingSnap = await getDoc(tokenRef);
    if (existingSnap.exists()) {
      await updateDoc(tokenRef, {
        userAgent,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(tokenRef, {
        uid,
        token,
        platform: 'web',
        userAgent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    setCachedTokenHash(uid, tokenHash);
    return 'registered';
  } catch {
    return 'failed';
  }
}

/** Removes the cached device push token (safe to call on explicit disable/sign-out). */
export async function removeCachedRcPushToken(uid?: string): Promise<void> {
  const targetUid = uid || auth.currentUser?.uid;
  if (!targetUid) return;
  const cachedHash = getCachedTokenHash(targetUid);
  if (!cachedHash) return;

  setCachedTokenHash(targetUid, null);
  try {
    await deleteDoc(doc(db, 'rc_push_tokens', targetUid, 'devices', cachedHash));
  } catch {
    // Best-effort cleanup
  }
}

/**
 * Triggers server-side FCM push delivery for a persisted notification ID.
 * Fire-and-forget so chat/request actions never fail if push is unavailable.
 */
export function triggerRcPushForNotification(notifId: string): void {
  const user = auth.currentUser;
  if (!user || !notifId) return;

  void (async () => {
    try {
      const idToken = await user.getIdToken();
      await fetch('/api/push/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ notifId }),
      });
    } catch {
      // Non-blocking background push trigger
    }
  })();
}
