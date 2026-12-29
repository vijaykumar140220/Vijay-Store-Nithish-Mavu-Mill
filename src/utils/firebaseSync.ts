import { initializeApp, deleteApp, type FirebaseApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  db,
  makeBillSyncId,
  SETTING_KEYS,
  type Bill,
} from '../db/database';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export type CloudSyncStatus = 'unconfigured' | 'connecting' | 'synced' | 'offline' | 'error';

const BILLS_COLLECTION = 'bills';
const SETTINGS_COLLECTION = 'settings';
const SYNCED_SETTING_KEYS = new Set<string>([
  SETTING_KEYS.chilliRate,
  SETTING_KEYS.priceOverrides,
  SETTING_KEYS.adminPin,
]);

let activeApp: FirebaseApp | null = null;
let activeDb: Firestore | null = null;
let unsubBills: Unsubscribe | null = null;
let unsubSettings: Unsubscribe | null = null;
let isSyncing = false;

/** Strip undefined values recursively because Firestore rejects `undefined`. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripUndefined(v)) as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

/** Read Firebase config from Vite/Netlify environment variables if set. */
export function getEnvFirebaseConfig(): FirebaseWebConfig | null {
  const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim();
  const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim();
  const appId = (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim();
  if (!apiKey || !projectId || !appId) return null;
  return {
    apiKey,
    projectId,
    appId,
    authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() || undefined,
    storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim() || undefined,
    messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined)?.trim() || undefined,
  };
}

/**
 * Parse either strict JSON or raw JS snippet copied directly from Firebase Console
 * (e.g., `const firebaseConfig = { apiKey: "...", projectId: "...", appId: "..." };`).
 */
export function parseFirebaseConfig(raw: string): FirebaseWebConfig {
  const text = raw.trim();
  if (!text) {
    throw new Error('Please paste your Firebase config.');
  }

  // Extract the `{ ... }` object block if wrapped in `const firebaseConfig = { ... };`
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Could not find `{ ... }` config object. Copy the full firebaseConfig block.');
  }
  let body = text.slice(start, end + 1);

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(body) as Record<string, unknown>;
  } catch {
    // Convert JS object literal (unquoted keys, single quotes, trailing commas) into strict JSON
    const jsonLike = body
      .replace(/\/\/[^\n]*/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g, '$1"$2":')
      .replace(/'([^']*)'/g, '"$1"')
      .replace(/,\s*([}\]])/g, '$1');
    try {
      parsed = JSON.parse(jsonLike) as Record<string, unknown>;
    } catch {
      throw new Error('Invalid Firebase config format. Check braces, quotes, and keys.');
    }
  }

  const apiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
  const projectId = typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
  const appId = typeof parsed.appId === 'string' ? parsed.appId.trim() : '';
  if (!apiKey || !projectId || !appId) {
    throw new Error('Firebase config must include apiKey, projectId, and appId.');
  }

  return {
    apiKey,
    projectId,
    appId,
    authDomain: typeof parsed.authDomain === 'string' ? parsed.authDomain.trim() : undefined,
    storageBucket: typeof parsed.storageBucket === 'string' ? parsed.storageBucket.trim() : undefined,
    messagingSenderId:
      typeof parsed.messagingSenderId === 'string' ? parsed.messagingSenderId.trim() : undefined,
  };
}

export async function disconnectFirebaseSync(): Promise<void> {
  if (unsubBills) {
    unsubBills();
    unsubBills = null;
  }
  if (unsubSettings) {
    unsubSettings();
    unsubSettings = null;
  }
  isSyncing = false;
  activeDb = null;
  if (activeApp) {
    const toDelete = activeApp;
    activeApp = null;
    await deleteApp(toDelete).catch(() => {
      // Ignore cleanup error
    });
  }
}

export async function pushBillToCloud(bill: Bill): Promise<void> {
  if (!activeDb) return;
  const syncId = makeBillSyncId(bill);
  const { id: _localId, ...rest } = bill;
  const payload = stripUndefined({
    ...rest,
    syncId,
    updatedAt: bill.updatedAt ?? new Date().toISOString(),
  });
  await setDoc(doc(activeDb, BILLS_COLLECTION, syncId), payload, { merge: true });
}

export async function deleteBillFromCloud(bill: Pick<Bill, 'syncId' | 'dateKey' | 'tokenNumber' | 'createdAt'>): Promise<void> {
  if (!activeDb) return;
  const syncId = makeBillSyncId(bill);
  await deleteDoc(doc(activeDb, BILLS_COLLECTION, syncId));
}

export async function pushSettingToCloud(key: string, value: string | null): Promise<void> {
  if (!activeDb || !SYNCED_SETTING_KEYS.has(key)) return;
  const ref = doc(activeDb, SETTINGS_COLLECTION, key);
  if (value === null) {
    await deleteDoc(ref);
  } else {
    await setDoc(ref, { key, value, updatedAt: new Date().toISOString() }, { merge: true });
  }
}

export async function pushAllLocalBillsToCloud(): Promise<number> {
  if (!activeDb) return 0;
  const bills = await db.bills.toArray();
  let count = 0;
  for (const bill of bills) {
    const syncId = makeBillSyncId(bill);
    if (!bill.syncId && bill.id !== undefined) {
      await db.bills.update(bill.id, { syncId });
    }
    await pushBillToCloud({ ...bill, syncId });
    count++;
  }
  // Push synced settings too
  for (const key of SYNCED_SETTING_KEYS) {
    const row = await db.settings.get(key);
    if (row) {
      await pushSettingToCloud(key, row.value);
    }
  }
  return count;
}

export function isFirebaseConnected(): boolean {
  return Boolean(activeDb && isSyncing);
}

interface StartSyncCallbacks {
  onStatus: (status: CloudSyncStatus, message?: string) => void;
  onRemoteSetting: (key: string, value: string) => void;
  onBillsUpdated: () => void;
}

export async function startFirebaseSync(
  config: FirebaseWebConfig,
  callbacks: StartSyncCallbacks,
): Promise<void> {
  await disconnectFirebaseSync();
  callbacks.onStatus('connecting', 'Connecting to Firebase...');

  try {
    const app = initializeApp(config, `vijay-pos-${Date.now()}`);
    let firestore: Firestore;
    try {
      firestore = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } catch {
      firestore = initializeFirestore(app, {});
    }

    activeApp = app;
    activeDb = firestore;
    isSyncing = true;

    // 1. Live listener on Bills collection (bi-directional merge into Dexie)
    unsubBills = onSnapshot(
      collection(firestore, BILLS_COLLECTION),
      { includeMetadataChanges: false },
      async (snapshot) => {
        try {
          const changes = snapshot.docChanges();
          if (changes.length > 0) {
            await db.transaction('rw', db.bills, async () => {
              for (const change of changes) {
                const docId = change.doc.id;
                const data = change.doc.data() as Omit<Bill, 'id'>;
                const syncId = data.syncId || docId;

                const existing = await db.bills.where('syncId').equals(syncId).first();

                if (change.type === 'removed') {
                  if (existing?.id !== undefined) {
                    await db.bills.delete(existing.id);
                  }
                  continue;
                }

                // Fallback match for legacy local bills without syncId yet
                let match = existing;
                if (!match) {
                  match = await db.bills
                    .where('dateKey')
                    .equals(data.dateKey)
                    .filter(
                      (b) =>
                        b.tokenNumber === data.tokenNumber &&
                        b.createdAt === data.createdAt,
                    )
                    .first();
                }

                const remoteUpdated = data.updatedAt ?? data.createdAt ?? '';
                const localUpdated = match?.updatedAt ?? match?.createdAt ?? '';

                const cleanRemote: Omit<Bill, 'id'> = {
                  ...data,
                  syncId,
                };

                if (!match) {
                  await db.bills.add(cleanRemote);
                } else if (match.id !== undefined && remoteUpdated >= localUpdated) {
                  await db.bills.put({ ...cleanRemote, id: match.id });
                }
              }
            });
            callbacks.onBillsUpdated();
          }
          callbacks.onStatus(navigator.onLine ? 'synced' : 'offline');
        } catch (err) {
          console.error('Firestore bills sync merge error:', err);
          callbacks.onStatus('error', err instanceof Error ? err.message : 'Sync merge error');
        }
      },
      (err) => {
        console.error('Firestore bills listener error:', err);
        callbacks.onStatus(
          navigator.onLine ? 'error' : 'offline',
          err.message || 'Check Firestore rules and internet connection.',
        );
      },
    );

    // 2. Live listener on Settings collection
    unsubSettings = onSnapshot(
      collection(firestore, SETTINGS_COLLECTION),
      async (snapshot) => {
        try {
          for (const change of snapshot.docChanges()) {
            if (change.type === 'removed') continue;
            const key = change.doc.id;
            const data = change.doc.data() as { value?: string };
            if (!SYNCED_SETTING_KEYS.has(key) || typeof data.value !== 'string') continue;
            const current = await db.settings.get(key);
            if (current?.value !== data.value) {
              await db.settings.put({ key, value: data.value });
              callbacks.onRemoteSetting(key, data.value);
            }
          }
        } catch (err) {
          console.error('Firestore settings sync error:', err);
        }
      },
      (err) => {
        console.error('Firestore settings listener error:', err);
      },
    );

    // 3. Push any existing unsynced local bills up to Firestore on initial connect
    void pushAllLocalBillsToCloud().catch((err) => {
      console.error('Initial local-to-cloud push error:', err);
    });
  } catch (err) {
    console.error('Failed to start Firebase sync:', err);
    await disconnectFirebaseSync();
    callbacks.onStatus(
      'error',
      err instanceof Error ? err.message : 'Could not connect to Firebase.',
    );
  }
}
