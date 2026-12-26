import express from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID?.trim() || 'rajshahiconnect';
const FIRESTORE_DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID?.trim() ||
  'ai-studio-rajshahiconnect-ad3cc8db-1304-4bda-8912-f87fa1e0b5d4';

const NOTIF_ID_RE = /^[a-zA-Z0-9_-]{4,160}$/;
const MAX_NOTIF_AGE_MS = 10 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 25;

// Initialize Firebase Admin SDK once using Application Default Credentials (no key files).
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: FIREBASE_PROJECT_ID });

const adminAuth = getAuth(adminApp);
const adminDb =
  FIRESTORE_DATABASE_ID && FIRESTORE_DATABASE_ID !== '(default)'
    ? getFirestore(adminApp, FIRESTORE_DATABASE_ID)
    : getFirestore(adminApp);
const adminMessaging = getMessaging(adminApp);

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(uid: string): boolean {
  const now = Date.now();
  const current = rateBuckets.get(uid);
  if (!current || now >= current.resetAt) {
    rateBuckets.set(uid, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    if (rateBuckets.size > 2000) {
      for (const [k, v] of rateBuckets) {
        if (now >= v.resetAt) rateBuckets.delete(k);
      }
    }
    return true;
  }
  if (current.count >= RATE_LIMIT_MAX) {
    return false;
  }
  current.count += 1;
  return true;
}

function getBearerToken(headerValue: string | undefined): string | null {
  if (!headerValue) return null;
  const match = headerValue.match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}

function toMillis(ts: unknown): number {
  if (!ts || typeof ts !== 'object') return 0;
  const maybe = ts as { toMillis?: () => number; seconds?: number };
  if (typeof maybe.toMillis === 'function') return maybe.toMillis();
  if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  return 0;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: unknown; message?: unknown };
  const code = String(e.code ?? '');
  const message = String(e.message ?? '');
  return (
    code === '7' ||
    code === 'permission-denied' ||
    code === 'PERMISSION_DENIED' ||
    code.includes('permission-denied') ||
    message.includes('PERMISSION_DENIED') ||
    message.includes('Missing or insufficient permissions') ||
    message.includes('has not been used in project') ||
    message.includes('Caller does not have required permission')
  );
}

function isPermanentTokenError(code: string | undefined): boolean {
  return (
    code === 'messaging/registration-token-not-registered' ||
    code === 'messaging/invalid-registration-token'
  );
}

function buildDestinationPath(type: string, refId: string): string {
  const safeRef = encodeURIComponent(refId);
  if (type === 'connection_request') {
    return `/connect/connections?tab=received&highlight=${safeRef}`;
  }
  return `/connect/chats/${safeRef}`;
}

function defaultBodyForType(type: string): string {
  if (type === 'connection_request') {
    return 'আপনাকে একটি নতুন কানেকশন অনুরোধ পাঠিয়েছেন।';
  }
  if (type === 'connection_accepted') {
    return 'আপনার কানেকশন অনুরোধ গ্রহণ করেছেন।';
  }
  return 'নতুন একটি বার্তা পাঠিয়েছেন।';
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json({ limit: '16kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/push/send', async (req, res) => {
  const idToken = getBearerToken(req.headers.authorization);
  if (!idToken) {
    res.status(401).json({ ok: false, error: 'Unauthorized' });
    return;
  }

  let callerUid: string;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    callerUid = decoded.uid;
  } catch {
    res.status(401).json({ ok: false, error: 'Invalid authentication token' });
    return;
  }

  if (!checkRateLimit(callerUid)) {
    res.status(429).json({ ok: false, error: 'Too many requests' });
    return;
  }

  const rawNotifId =
    req.body && typeof req.body === 'object' ? (req.body as { notifId?: unknown }).notifId : '';
  const notifId = typeof rawNotifId === 'string' ? rawNotifId.trim() : '';
  if (!NOTIF_ID_RE.test(notifId)) {
    res.status(400).json({ ok: false, error: 'Invalid notification ID' });
    return;
  }

  try {
    // Load the persisted notification server-side so callers cannot spoof recipient, title, body, or URL.
    const notifSnap = await adminDb.collection('rc_notifications').doc(notifId).get();
    if (!notifSnap.exists) {
      res.status(404).json({ ok: false, error: 'Notification not found' });
      return;
    }

    const notif = notifSnap.data() || {};
    const actorUid = typeof notif.actorUid === 'string' ? notif.actorUid : '';
    const recipientUid = typeof notif.recipientUid === 'string' ? notif.recipientUid : '';
    const type = typeof notif.type === 'string' ? notif.type : '';
    const refId = typeof notif.refId === 'string' ? notif.refId : '';
    const read = notif.read === true;

    if (!actorUid || actorUid !== callerUid) {
      res.status(403).json({ ok: false, error: 'Forbidden' });
      return;
    }

    if (
      !recipientUid ||
      recipientUid === callerUid ||
      read ||
      !refId ||
      !['connection_request', 'connection_accepted', 'message'].includes(type)
    ) {
      res.json({ ok: true, sent: 0, skipped: true });
      return;
    }

    // Prevent replay spam of stale notifications.
    const eventTimeMs = toMillis(notif.updatedAt) || toMillis(notif.createdAt);
    if (eventTimeMs > 0 && Date.now() - eventTimeMs > MAX_NOTIF_AGE_MS) {
      res.json({ ok: true, sent: 0, skipped: true });
      return;
    }

    // Respect blocks in both directions.
    const [blockAB, blockBA] = await Promise.all([
      adminDb.collection('rc_blocks').doc(`${actorUid}_${recipientUid}`).get(),
      adminDb.collection('rc_blocks').doc(`${recipientUid}_${actorUid}`).get(),
    ]);
    if (blockAB.exists || blockBA.exists) {
      res.json({ ok: true, sent: 0, skipped: true });
      return;
    }

    // Fetch recipient's registered device tokens (bounded read).
    const tokenSnap = await adminDb
      .collection('rc_push_tokens')
      .doc(recipientUid)
      .collection('devices')
      .limit(20)
      .get();

    if (tokenSnap.empty) {
      res.json({ ok: true, sent: 0 });
      return;
    }

    const tokenEntries: Array<{ id: string; token: string }> = [];
    for (const d of tokenSnap.docs) {
      const tokenVal = d.data()?.token;
      if (typeof tokenVal === 'string' && tokenVal.length >= 20 && tokenVal.length <= 512) {
        tokenEntries.push({ id: d.id, token: tokenVal });
      }
    }

    if (tokenEntries.length === 0) {
      res.json({ ok: true, sent: 0 });
      return;
    }

    // Fetch actor display name for the notification heading.
    const actorProfileSnap = await adminDb
      .collection('rc_public_profiles')
      .doc(callerUid)
      .get();
    const rawName = actorProfileSnap.data()?.displayName;
    const title =
      typeof rawName === 'string' && rawName.trim()
        ? rawName.trim().slice(0, 60)
        : 'Connect People';

    const storedText = typeof notif.text === 'string' ? notif.text.trim() : '';
    const body = (storedText || defaultBodyForType(type)).slice(0, 160);
    const linkPath = buildDestinationPath(type, refId);
    const tag = `rc-${type}-${refId}`;

    const multicastResp = await adminMessaging.sendEachForMulticast({
      tokens: tokenEntries.map((entry) => entry.token),
      notification: {
        title,
        body,
      },
      data: {
        title,
        body,
        url: linkPath,
        tag,
        type,
        refId,
      },
      webpush: {
        headers: {
          Urgency: 'high',
        },
        notification: {
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
        },
        fcmOptions: {
          link: linkPath,
        },
      },
    });

    // Prune permanently expired/unregistered tokens cleanly.
    const staleDeletions: Array<Promise<unknown>> = [];
    multicastResp.responses.forEach((resp, idx) => {
      if (!resp.success && isPermanentTokenError(resp.error?.code)) {
        const entry = tokenEntries[idx];
        if (entry) {
          staleDeletions.push(
            adminDb
              .collection('rc_push_tokens')
              .doc(recipientUid)
              .collection('devices')
              .doc(entry.id)
              .delete()
              .catch(() => {}),
          );
        }
      }
    });
    if (staleDeletions.length > 0) {
      await Promise.all(staleDeletions);
    }

    res.json({
      ok: true,
      sent: multicastResp.successCount,
      failed: multicastResp.failureCount,
    });
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      res.status(503).json({
        ok: false,
        reason: 'iam_not_configured',
      });
      return;
    }
    console.error('Push delivery failed:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ ok: false, error: 'Push delivery failed' });
  }
});

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, error: 'Not found' });
        return;
      }
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
