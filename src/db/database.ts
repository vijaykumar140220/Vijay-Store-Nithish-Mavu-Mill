import Dexie, { type EntityTable } from 'dexie';
import {
  ADMIN_DELETE_PASSWORD,
  DEFAULT_CHILLI_RATE,
  type AsafoetidaOption,
  type ChilliPowderOption,
  type ItemCategory,
  type MasalaKit,
  type MillRateOption,
  type PaymentMode,
  type SeeyakaiKit,
} from '../data/catalog';
import { getLocalDateKey } from '../utils/format';

export interface BillItem {
  id: string;
  nameEn: string;
  nameTa: string;
  qtyLabel: string;
  amount: number;
  category: ItemCategory;
  isDynamicChilli?: boolean;
  chilliWeightKg?: number;
  chilliRatePerKg?: number;
  isAsafoetida?: boolean;
  asafoetidaId?: 'small' | 'medium' | 'big';
  manualPriceOverride?: boolean;
  kitTag?: string;
  kitGroup?: 'chilli' | 'seeyakai';
  baseQtyLabel?: string;
  baseAmount?: number;
}

export interface Bill {
  id?: number;
  syncId?: string;
  updatedAt?: string;
  tokenNumber: number;
  dateKey: string; // YYYY-MM-DD (local)
  monthKey: string; // YYYY-MM (local)
  createdAt: string; // ISO string
  items: BillItem[];
  storeTotal: number;
  millTotal: number;
  grandTotal: number;
  paymentMode: PaymentMode;
  customerName?: string;
  customerPhone?: string;
  chilliRateUsed: number;
  kitSummary?: string;
}

export function makeBillSyncId(
  bill: Pick<Bill, 'syncId' | 'dateKey' | 'tokenNumber' | 'createdAt'>,
): string {
  if (bill.syncId && bill.syncId.trim()) return bill.syncId.trim();
  const safeTime = bill.createdAt.replace(/[^0-9A-Za-z]/g, '');
  return `${bill.dateKey}-t${bill.tokenNumber}-${safeTime}`;
}

export interface AppSetting {
  key: string;
  value: string;
}

export interface BackupPayload {
  app: 'vijay-billing';
  version: number;
  exportedAt: string;
  settings: AppSetting[];
  bills: Bill[];
}

class VijayBillingDB extends Dexie {
  bills!: EntityTable<Bill, 'id'>;
  settings!: EntityTable<AppSetting, 'key'>;

  constructor() {
    super('VijayStoreBillingDB');
    this.version(1).stores({
      bills: '++id, tokenNumber, dateKey, monthKey, paymentMode, createdAt',
      settings: 'key',
    });
    this.version(2).stores({
      bills: '++id, syncId, tokenNumber, dateKey, monthKey, paymentMode, createdAt',
      settings: 'key',
    });
  }
}

export const db = new VijayBillingDB();

export const SETTING_KEYS = {
  chilliRate: 'daily_chilli_rate',
  lastBackupAt: 'last_backup_at',
  priceOverrides: 'price_overrides',
  adminPin: 'admin_pin',
  googleClientId: 'google_client_id',
  firebaseConfig: 'firebase_config',
} as const;

export async function getFirebaseConfigRaw(): Promise<string> {
  const row = await db.settings.get(SETTING_KEYS.firebaseConfig);
  return row?.value?.trim() ?? '';
}

export async function saveFirebaseConfigRaw(raw: string): Promise<void> {
  const clean = raw.trim();
  if (!clean) {
    await db.settings.delete(SETTING_KEYS.firebaseConfig);
    return;
  }
  await db.settings.put({ key: SETTING_KEYS.firebaseConfig, value: clean });
}

export async function getAdminPin(): Promise<string> {
  const row = await db.settings.get(SETTING_KEYS.adminPin);
  const val = row?.value?.trim();
  return val && val.length >= 4 ? val : ADMIN_DELETE_PASSWORD;
}

export async function saveAdminPin(pin: string): Promise<void> {
  const clean = pin.trim();
  if (!clean) {
    await db.settings.delete(SETTING_KEYS.adminPin);
    return;
  }
  await db.settings.put({ key: SETTING_KEYS.adminPin, value: clean });
}

export async function getGoogleClientId(): Promise<string> {
  const row = await db.settings.get(SETTING_KEYS.googleClientId);
  return row?.value?.trim() ?? '';
}

export async function saveGoogleClientId(clientId: string): Promise<void> {
  const clean = clientId.trim();
  if (!clean) {
    await db.settings.delete(SETTING_KEYS.googleClientId);
    return;
  }
  await db.settings.put({ key: SETTING_KEYS.googleClientId, value: clean });
}

export interface PriceOverrides {
  kits?: Partial<Record<MasalaKit['id'], Record<string, number>>>;
  seeyakaiKits?: Partial<Record<SeeyakaiKit['id'], Record<string, number>>>;
  chilliPowder?: Partial<Record<ChilliPowderOption['id'], number>>;
  millRates?: Partial<Record<MillRateOption['id'], number>>;
  asafoetida?: Partial<Record<AsafoetidaOption['id'], number>>;
  chilliRateOptions?: number[];
}

export async function getPriceOverrides(): Promise<PriceOverrides | null> {
  const row = await db.settings.get(SETTING_KEYS.priceOverrides);
  if (!row) return null;
  try {
    const parsed = JSON.parse(row.value) as PriceOverrides;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export async function savePriceOverrides(overrides: PriceOverrides | null): Promise<void> {
  if (!overrides) {
    await db.settings.delete(SETTING_KEYS.priceOverrides);
    return;
  }
  await db.settings.put({
    key: SETTING_KEYS.priceOverrides,
    value: JSON.stringify(overrides),
  });
}

export async function getChilliRate(): Promise<number> {
  const row = await db.settings.get(SETTING_KEYS.chilliRate);
  if (!row) return DEFAULT_CHILLI_RATE;
  const parsed = Number(row.value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_CHILLI_RATE;
}

export async function saveChilliRate(rate: number): Promise<void> {
  const clean = Math.max(0, Math.round(rate));
  await db.settings.put({ key: SETTING_KEYS.chilliRate, value: String(clean) });
}

export async function getLastBackupAt(): Promise<string | null> {
  const row = await db.settings.get(SETTING_KEYS.lastBackupAt);
  return row ? row.value : null;
}

export async function getNextTokenNumber(dateKey: string = getLocalDateKey()): Promise<number> {
  const todaysBills = await db.bills.where('dateKey').equals(dateKey).toArray();
  if (todaysBills.length === 0) return 1;
  let maxToken = 0;
  for (const bill of todaysBills) {
    if (bill.tokenNumber > maxToken) maxToken = bill.tokenNumber;
  }
  return maxToken + 1;
}

export function calculateTotals(items: BillItem[]) {
  let storeTotal = 0;
  let millTotal = 0;
  for (const item of items) {
    const amt = Number.isFinite(item.amount) ? item.amount : 0;
    if (item.category === 'mill') {
      millTotal += amt;
    } else {
      storeTotal += amt;
    }
  }
  return {
    storeTotal: Math.round(storeTotal * 100) / 100,
    millTotal: Math.round(millTotal * 100) / 100,
    grandTotal: Math.round((storeTotal + millTotal) * 100) / 100,
  };
}

export async function exportBackupPayload(): Promise<BackupPayload> {
  const [bills, settings] = await Promise.all([
    db.bills.orderBy('createdAt').toArray(),
    db.settings.toArray(),
  ]);
  const exportedAt = new Date().toISOString();
  await db.settings.put({ key: SETTING_KEYS.lastBackupAt, value: exportedAt });
  return {
    app: 'vijay-billing',
    version: 1,
    exportedAt,
    settings,
    bills,
  };
}

export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid JSON backup file.');
  }
  const obj = raw as Partial<BackupPayload>;
  if (!Array.isArray(obj.bills)) {
    throw new Error('Backup file is missing bills data.');
  }
  const validBills: Bill[] = obj.bills
    .filter(
      (b): b is Bill =>
        Boolean(b) &&
        typeof b === 'object' &&
        typeof b.dateKey === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(b.dateKey) &&
        typeof b.tokenNumber === 'number' &&
        Number.isFinite(b.tokenNumber) &&
        Array.isArray(b.items) &&
        typeof b.grandTotal === 'number' &&
        Number.isFinite(b.grandTotal),
    )
    .map((b) => {
      const storeTotal = Number.isFinite(b.storeTotal) ? b.storeTotal : 0;
      const millTotal = Number.isFinite(b.millTotal) ? b.millTotal : 0;
      const paymentMode: PaymentMode =
        b.paymentMode === 'upi' || b.paymentMode === 'credit' ? b.paymentMode : 'cash';
      return {
        ...b,
        monthKey:
          typeof b.monthKey === 'string' && /^\d{4}-\d{2}$/.test(b.monthKey)
            ? b.monthKey
            : b.dateKey.slice(0, 7),
        createdAt: typeof b.createdAt === 'string' ? b.createdAt : `${b.dateKey}T00:00:00.000Z`,
        storeTotal,
        millTotal,
        grandTotal: Number.isFinite(b.grandTotal) ? b.grandTotal : storeTotal + millTotal,
        paymentMode,
        chilliRateUsed: Number.isFinite(b.chilliRateUsed) ? b.chilliRateUsed : DEFAULT_CHILLI_RATE,
      };
    });
  if (obj.bills.length > 0 && validBills.length === 0) {
    throw new Error('Backup file format is not recognized.');
  }
  const settings = Array.isArray(obj.settings) ? obj.settings : [];
  return {
    app: 'vijay-billing',
    version: typeof obj.version === 'number' ? obj.version : 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    settings,
    bills: validBills,
  };
}

export async function restoreBackupPayload(
  payload: BackupPayload,
  mode: 'merge' | 'replace',
): Promise<{ importedBills: number; skippedBills: number }> {
  return db.transaction('rw', db.bills, db.settings, async () => {
    if (mode === 'replace') {
      await db.bills.clear();
      await db.settings.clear();
      if (payload.settings.length > 0) {
        await db.settings.bulkPut(payload.settings);
      }
      const cleanBills = payload.bills.map(({ id: _id, ...rest }) => rest);
      if (cleanBills.length > 0) {
        await db.bills.bulkAdd(cleanBills);
      }
      return { importedBills: cleanBills.length, skippedBills: 0 };
    }

    // Merge mode: avoid duplicates by dateKey + tokenNumber + createdAt + grandTotal
    const existing = await db.bills.toArray();
    const existingKeys = new Set(
      existing.map((b) => `${b.dateKey}|${b.tokenNumber}|${b.createdAt}|${b.grandTotal}`),
    );
    const toAdd: Omit<Bill, 'id'>[] = [];
    let skippedBills = 0;
    for (const bill of payload.bills) {
      const key = `${bill.dateKey}|${bill.tokenNumber}|${bill.createdAt}|${bill.grandTotal}`;
      if (!existingKeys.has(key)) {
        const { id: _id, ...rest } = bill;
        toAdd.push(rest);
        existingKeys.add(key);
      } else {
        skippedBills++;
      }
    }
    if (toAdd.length > 0) {
      await db.bills.bulkAdd(toAdd);
    }
    for (const setting of payload.settings) {
      if (
        setting.key === SETTING_KEYS.chilliRate ||
        setting.key === SETTING_KEYS.priceOverrides ||
        setting.key === SETTING_KEYS.adminPin ||
        setting.key === SETTING_KEYS.googleClientId
      ) {
        await db.settings.put(setting);
      }
    }
    return { importedBills: toAdd.length, skippedBills };
  });
}
