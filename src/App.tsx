import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDown, CheckCircle2, Info, X } from 'lucide-react';
import {
  ADMIN_DELETE_PASSWORD,
  DEFAULT_CHILLI_RATE,
  PAYMENT_MODE_LABELS,
  SHOP_INFO,
  resolveCatalog,
  type AsafoetidaOption,
  type ChilliPowderOption,
  type ItemCategory,
  type MasalaKit,
  type MillRateOption,
  type MillSubItem,
  type PaymentMode,
  type QuickExtraItem,
  type SeeyakaiKit,
} from './data/catalog';
import {
  calculateTotals,
  db,
  exportBackupPayload,
  getAdminPin,
  getChilliRate,
  getFirebaseConfigRaw,
  getGoogleClientId,
  getLastBackupAt,
  getNextTokenNumber,
  getPriceOverrides,
  makeBillSyncId,
  restoreBackupPayload,
  saveAdminPin,
  saveChilliRate,
  saveFirebaseConfigRaw,
  saveGoogleClientId,
  savePriceOverrides,
  SETTING_KEYS,
  type BackupPayload,
  type Bill,
  type BillItem,
  type PriceOverrides,
} from './db/database';
import type { CloudSyncStatus, FirebaseWebConfig } from './utils/firebaseSync';
import {
  uploadBackupToGoogleDrive,
  type CustomerSuggestion,
} from './utils/googleDrive';
import {
  formatINR,
  getLocalDateKey,
  getLocalMonthKey,
  openWhatsAppShare,
  shareBackupFile,
  triggerDownload,
} from './utils/format';
import {
  calculateScaledAmount,
  getWeightInKg,
  parseQuantity,
  stepQuantity,
} from './utils/quantity';
import { Header, type ActiveTab } from './components/Header';
import { KitButtons } from './components/KitButtons';
import { SeeyakaiKitButtons } from './components/SeeyakaiKitButtons';
import { MillCalculator } from './components/MillCalculator';
import { QuickAddItem } from './components/QuickAddItem';
import { BillTable } from './components/BillTable';
import { BillActions } from './components/BillActions';
import { DeletedItemsTray } from './components/DeletedItemsTray';
import { ThermalReceipt } from './components/ThermalReceipt';
import {
  ConfirmActionModal,
  type ConfirmActionType,
} from './components/ConfirmActionModal';

const ReportsView = lazy(() =>
  import('./components/ReportsView').then((m) => ({ default: m.ReportsView })),
);
const EditPricesModal = lazy(() =>
  import('./components/EditPricesModal').then((m) => ({ default: m.EditPricesModal })),
);
const MailDriveDrawer = lazy(() =>
  import('./components/MailDriveDrawer').then((m) => ({ default: m.MailDriveDrawer })),
);
const RestoreModal = lazy(() =>
  import('./components/RestoreModal').then((m) => ({ default: m.RestoreModal })),
);

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function summarizeBillKits(items: BillItem[]): string {
  const tags = new Map<string, number>();
  let hasStandaloneMill = false;
  let extraCount = 0;

  for (const it of items) {
    if (it.kitTag) {
      tags.set(it.kitTag, (tags.get(it.kitTag) ?? 0) + 1);
    } else if (it.category === 'mill') {
      hasStandaloneMill = true;
    } else {
      extraCount++;
    }
  }

  const parts: string[] = [];
  for (const [tag, count] of tags.entries()) {
    const unitSize = tag.toLowerCase().includes('seeyakai') ? 18 : 14;
    const kitCount = Math.max(1, Math.round(count / unitSize));
    parts.push(kitCount > 1 ? `${kitCount}× ${tag}` : tag);
  }
  if (hasStandaloneMill) parts.push('Mill Grinding');
  if (extraCount > 0) parts.push(`${extraCount} extra`);
  return parts.length > 0 ? parts.join(' + ') : `${items.length} items`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('billing');
  const [chilliRate, setChilliRate] = useState<number>(DEFAULT_CHILLI_RATE);
  const [adminPin, setAdminPin] = useState<string>(ADMIN_DELETE_PASSWORD);
  const [googleClientId, setGoogleClientId] = useState<string>('');
  const [firebaseConfigRaw, setFirebaseConfigRaw] = useState<string>('');
  const [isEnvFirebase, setIsEnvFirebase] = useState<boolean>(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('unconfigured');
  const [cloudSyncMessage, setCloudSyncMessage] = useState<string | null>(null);
  const [priceOverrides, setPriceOverrides] = useState<PriceOverrides | null>(null);
  const [showEditPrices, setShowEditPrices] = useState(false);
  const [showBackupDrawer, setShowBackupDrawer] = useState(false);
  const [showRestoreFromDrawer, setShowRestoreFromDrawer] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [tokenNumber, setTokenNumber] = useState<number>(1);
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [deletedEntries, setDeletedEntries] = useState<{ item: BillItem; originalIndex: number }[]>([]);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('cash');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [savedBillId, setSavedBillId] = useState<number | null>(null);
  const [savedCreatedAt, setSavedCreatedAt] = useState<string | null>(null);
  const [printBillSnapshot, setPrintBillSnapshot] = useState<Omit<Bill, 'id'> | Bill | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmActionType | null>(null);
  const [toast, setToast] = useState<{
    msg: string;
    subMsg?: string;
    tone: 'success' | 'info';
  } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const billSectionRef = useRef<HTMLDivElement>(null);

  const scrollToBillSection = useCallback((onlyOnMobile = true) => {
    if (onlyOnMobile && window.innerWidth >= 1024) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        billSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }, []);

  const todayKey = getLocalDateKey();
  const todayBills = useLiveQuery(
    () => db.bills.where('dateKey').equals(todayKey).toArray(),
    [todayKey],
    [] as Bill[],
  );

  // Build unique repeat-customer list for auto-complete (#3)
  const customers = useLiveQuery(
    async (): Promise<CustomerSuggestion[]> => {
      try {
        const all = await db.bills.toArray();
        const map = new Map<string, CustomerSuggestion>();
        for (const b of all) {
          const name = (b.customerName ?? '').trim();
          const phone = (b.customerPhone ?? '').trim();
          if (!name && !phone) continue;
          const key = phone || name.toLowerCase();
          const existing = map.get(key);
          if (existing) {
            existing.count += 1;
            if (name && !existing.name) existing.name = name;
            if (phone && !existing.phone) existing.phone = phone;
          } else {
            map.set(key, { key, name, phone, count: 1 });
          }
        }
        return Array.from(map.values()).sort((a, b) => b.count - a.count);
      } catch (err) {
        console.error('Failed to load customer suggestions:', err);
        return [];
      }
    },
    [],
    [] as CustomerSuggestion[],
  );

  const deletedItems = useMemo(() => deletedEntries.map((e) => e.item), [deletedEntries]);

  const todaySummary = useMemo(() => {
    const total = todayBills.reduce((acc, b) => acc + b.grandTotal, 0);
    return { total, count: todayBills.length };
  }, [todayBills]);

  const catalog = useMemo(() => resolveCatalog(priceOverrides), [priceOverrides]);

  const totals = useMemo(() => calculateTotals(billItems), [billItems]);

  const activeKitTag = useMemo(() => {
    const firstChilli = billItems.find(
      (it) => it.kitGroup === 'chilli' || (it.kitTag && !it.kitTag.toLowerCase().includes('seeyakai')),
    );
    return firstChilli?.kitTag ?? null;
  }, [billItems]);

  const activeSeeyakaiTag = useMemo(() => {
    const firstSeeyakai = billItems.find(
      (it) => it.kitGroup === 'seeyakai' || (it.kitTag && it.kitTag.toLowerCase().includes('seeyakai')),
    );
    return firstSeeyakai?.kitTag ?? null;
  }, [billItems]);

  const showToast = useCallback(
    (msg: string, tone: 'success' | 'info' = 'success', subMsg?: string, durationMs = 3000) => {
      setToast({ msg, subMsg, tone });
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), durationMs);
    },
    [],
  );

  const backupDueToday = useMemo(
    () => !lastBackupAt || getLocalDateKey(new Date(lastBackupAt)) !== todayKey,
    [lastBackupAt, todayKey],
  );

  // Connect helper: dynamically loads firebaseSync so unconfigured offline devices stay instant
  const connectFirebase = useCallback(
    async (config: FirebaseWebConfig) => {
      const mod = await import('./utils/firebaseSync');
      await mod.startFirebaseSync(config, {
        onStatus: (status, message) => {
          setCloudSyncStatus(status);
          setCloudSyncMessage(message ?? null);
        },
        onRemoteSetting: (key, value) => {
          if (key === SETTING_KEYS.chilliRate) {
            const parsed = Number(value);
            if (Number.isFinite(parsed) && parsed > 0) setChilliRate(parsed);
          } else if (key === SETTING_KEYS.priceOverrides) {
            try {
              setPriceOverrides(JSON.parse(value) as PriceOverrides);
            } catch {
              // ignore malformed remote override
            }
          } else if (key === SETTING_KEYS.adminPin) {
            if (value.trim().length >= 4) setAdminPin(value.trim());
          }
        },
        onBillsUpdated: () => {
          void getNextTokenNumber(getLocalDateKey())
            .then((next) => setTokenNumber(next))
            .catch(() => {});
        },
      });
    },
    [],
  );

  // Load initial settings, request persistent offline storage, get next token & auto-connect Firebase
  useEffect(() => {
    let alive = true;
    // Ask browser not to auto-evict IndexedDB offline data when disk is low
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      void navigator.storage.persist().catch(() => {
        // Optional browser API; ignore if unsupported
      });
    }
    (async () => {
      try {
        const [rate, backup, nextToken, overrides, pin, clientId, fbRaw] = await Promise.all([
          getChilliRate(),
          getLastBackupAt(),
          getNextTokenNumber(todayKey),
          getPriceOverrides(),
          getAdminPin(),
          getGoogleClientId(),
          getFirebaseConfigRaw(),
        ]);
        if (!alive) return;
        setChilliRate(rate);
        setLastBackupAt(backup);
        setTokenNumber(nextToken);
        setPriceOverrides(overrides);
        setAdminPin(pin);
        setGoogleClientId(clientId);
        setFirebaseConfigRaw(fbRaw);

        // Auto-connect to Firebase if env vars or saved config exist
        const mod = await import('./utils/firebaseSync');
        const envCfg = mod.getEnvFirebaseConfig();
        if (envCfg) {
          setIsEnvFirebase(true);
          await connectFirebase(envCfg);
        } else if (fbRaw) {
          try {
            const parsedCfg = mod.parseFirebaseConfig(fbRaw);
            await connectFirebase(parsedCfg);
          } catch (cfgErr) {
            setCloudSyncStatus('error');
            setCloudSyncMessage(
              cfgErr instanceof Error ? cfgErr.message : 'Invalid saved Firebase config.',
            );
          }
        }
      } catch (err) {
        console.error('Failed to load initial POS state:', err);
        if (alive) {
          showToast(
            'Could not open local storage (IndexedDB)',
            'info',
            'Please allow site storage / exit incognito mode',
            5000,
          );
        }
      }
    })();

    const onOnline = () => {
      void import('./utils/firebaseSync').then((mod) => {
        if (mod.isFirebaseConnected()) {
          setCloudSyncStatus('synced');
          setCloudSyncMessage(null);
          void mod.pushAllLocalBillsToCloud().catch(() => {});
        }
      });
    };
    const onOffline = () => {
      void import('./utils/firebaseSync').then((mod) => {
        if (mod.isFirebaseConnected()) {
          setCloudSyncStatus('offline');
          setCloudSyncMessage('Working offline — bills will sync automatically when online.');
        }
      });
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      alive = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [todayKey, showToast, connectFirebase]);

  // Keep token number synced if a new day starts while app stays open or bills deleted
  const refreshNextToken = useCallback(async () => {
    try {
      const next = await getNextTokenNumber(getLocalDateKey());
      setTokenNumber(next);
    } catch (err) {
      console.error('Failed to refresh token number:', err);
    }
  }, []);

  // Handle Daily Red Chilli Rate change (updates active linked Red Chilli rows too!)
  const handleChilliRateChange = useCallback(
    (newRate: number) => {
      const clean = Math.max(0, Math.round(newRate));
      setChilliRate(clean);
      void saveChilliRate(clean)
        .then(() => import('./utils/firebaseSync').then((m) => m.pushSettingToCloud(SETTING_KEYS.chilliRate, String(clean))))
        .catch((err) => {
          console.error('Failed to save chilli rate:', err);
          showToast('Could not save chilli rate locally', 'info');
        });

      setBillItems((prev) => {
        let changed = false;
        const next = prev.map((item) => {
          if (item.isDynamicChilli && !item.manualPriceOverride) {
            const newAmt = Math.round((item.chilliWeightKg ?? 0) * clean);
            if (newAmt !== item.amount || item.chilliRatePerKg !== clean) changed = true;
            return {
              ...item,
              chilliRatePerKg: clean,
              amount: newAmt,
            };
          }
          return item;
        });
        if (changed) setSavedBillId(null);
        return next;
      });
    },
    [showToast],
  );

  // Load or replace with one of the 3 14-item Chilli Masala Kits
  // Keeps standalone Mill grinding / custom extra items intact
  const handleAddKit = useCallback(
    (kit: MasalaKit) => {
      const newRows: BillItem[] = kit.items.map((tpl) => {
        const initialAmount = tpl.isDynamicChilli
          ? Math.round((tpl.chilliWeightKg ?? 0) * chilliRate)
          : tpl.price;
        return {
          id: makeId(tpl.key),
          nameEn: tpl.nameEn,
          nameTa: tpl.nameTa,
          qtyLabel: tpl.qtyLabel,
          amount: initialAmount,
          category: tpl.category,
          isDynamicChilli: tpl.isDynamicChilli,
          chilliWeightKg: tpl.chilliWeightKg,
          chilliRatePerKg: tpl.isDynamicChilli ? chilliRate : undefined,
          isAsafoetida: tpl.isAsafoetida,
          asafoetidaId: tpl.asafoetidaId,
          manualPriceOverride: false,
          kitTag: kit.titleEn,
          kitGroup: 'chilli' as const,
          baseQtyLabel: tpl.qtyLabel,
          baseAmount: initialAmount,
        };
      });
      const hadPrevKit = activeKitTag !== null;
      const prevKitLabel = activeKitTag;
      setBillItems((prev) => {
        const nonChilliRows = prev.filter(
          (it) =>
            !(
              it.kitGroup === 'chilli' ||
              (!it.kitGroup && it.kitTag && !it.kitTag.toLowerCase().includes('seeyakai'))
            ),
        );
        return [...newRows, ...nonChilliRows];
      });
      setDeletedEntries((prev) =>
        prev.filter(
          (entry) =>
            !(
              entry.item.kitGroup === 'chilli' ||
              (!entry.item.kitGroup && entry.item.kitTag && !entry.item.kitTag.toLowerCase().includes('seeyakai'))
            ),
        ),
      );
      setSavedBillId(null);
      if (hadPrevKit && prevKitLabel !== kit.titleEn) {
        showToast(`Switched to ${kit.titleEn} / ${kit.titleTa} (replaced ${prevKitLabel})`);
      } else {
        showToast(`Loaded ${kit.titleEn} / ${kit.titleTa} (14 items)`);
      }
      scrollToBillSection(true);
    },
    [activeKitTag, chilliRate, scrollToBillSection, showToast],
  );

  // Load or replace with one of the 3 18-item Seeyakai Kits
  // Keeps Chilli kit, standalone Mill grinding, and custom extra items intact
  const handleAddSeeyakaiKit = useCallback(
    (kit: SeeyakaiKit) => {
      const newRows: BillItem[] = kit.items.map((tpl) => ({
        id: makeId(`sk-${tpl.key}`),
        nameEn: tpl.nameEn,
        nameTa: tpl.nameTa,
        qtyLabel: tpl.qtyLabel,
        amount: tpl.price,
        category: tpl.category,
        kitTag: kit.titleEn,
        kitGroup: 'seeyakai' as const,
        baseQtyLabel: tpl.qtyLabel,
        baseAmount: tpl.price,
      }));
      const hadPrev = activeSeeyakaiTag !== null;
      const prevLabel = activeSeeyakaiTag;
      setBillItems((prev) => {
        const otherRows = prev.filter(
          (it) =>
            !(
              it.kitGroup === 'seeyakai' ||
              (!it.kitGroup && it.kitTag && it.kitTag.toLowerCase().includes('seeyakai'))
            ),
        );
        const chilliRows = otherRows.filter(
          (it) =>
            it.kitGroup === 'chilli' ||
            (!it.kitGroup && it.kitTag && !it.kitTag.toLowerCase().includes('seeyakai')),
        );
        const restRows = otherRows.filter(
          (it) =>
            !(
              it.kitGroup === 'chilli' ||
              (!it.kitGroup && it.kitTag && !it.kitTag.toLowerCase().includes('seeyakai'))
            ),
        );
        return [...chilliRows, ...newRows, ...restRows];
      });
      setDeletedEntries((prev) =>
        prev.filter(
          (entry) =>
            !(
              entry.item.kitGroup === 'seeyakai' ||
              (!entry.item.kitGroup && entry.item.kitTag && entry.item.kitTag.toLowerCase().includes('seeyakai'))
            ),
        ),
      );
      setSavedBillId(null);
      if (hadPrev && prevLabel !== kit.titleEn) {
        showToast(`Switched to ${kit.titleEn} / ${kit.titleTa} (replaced ${prevLabel})`);
      } else {
        showToast(`Loaded ${kit.titleEn} / ${kit.titleTa} (18 items)`);
      }
      scrollToBillSection(true);
    },
    [activeSeeyakaiTag, scrollToBillSection, showToast],
  );

  // Add Nithish Mavu Mill Grinding charge
  const handleAddGrinding = useCallback(
    (option: MillRateOption, weightKg: number, subItem?: MillSubItem) => {
      const cleanWeight = Math.round(weightKg * 100) / 100;
      const amount = Math.round(cleanWeight * option.ratePerKg * 100) / 100;
      const labelEn = subItem?.nameEn ?? option.nameEn;
      const labelTa = subItem?.nameTa ?? option.nameTa;
      const row: BillItem = {
        id: makeId('mill'),
        nameEn: `${labelEn} grinding`,
        nameTa: `${labelTa} அரவை`,
        qtyLabel: `${cleanWeight} kg`,
        amount,
        category: 'mill',
        baseQtyLabel: '1 kg',
        baseAmount: option.ratePerKg,
      };
      setBillItems((prev) => [...prev, row]);
      setSavedBillId(null);
      showToast(`Added ${labelTa} (${cleanWeight} kg) — ₹${amount}`);
    },
    [showToast],
  );

  // Add ready Chilli Masala Powder packet (250g / 1/2 kg / 1 kg)
  const handleAddChilliPowder = useCallback(
    (opt: ChilliPowderOption) => {
      const row: BillItem = {
        id: makeId(`cp-${opt.id}`),
        nameEn: opt.nameEn,
        nameTa: opt.nameTa,
        qtyLabel: opt.qtyLabel,
        amount: opt.price,
        category: 'store',
        baseQtyLabel: opt.qtyLabel,
        baseAmount: opt.price,
      };
      setBillItems((prev) => [...prev, row]);
      setSavedBillId(null);
      showToast(`Added ${opt.nameTa} (${opt.qtyLabel}) — ₹${opt.price}`);
    },
    [showToast],
  );

  // Add custom item
  const handleAddCustom = useCallback(
    (item: { nameEn: string; nameTa: string; qtyLabel: string; amount: number; category: ItemCategory }) => {
      const row: BillItem = {
        id: makeId('extra'),
        ...item,
        baseQtyLabel: item.qtyLabel,
        baseAmount: item.amount,
      };
      setBillItems((prev) => [...prev, row]);
      setSavedBillId(null);
      showToast(`Added ${item.nameEn} — ₹${item.amount}`);
    },
    [showToast],
  );

  // Add quick extra chip
  const handleAddQuickExtra = useCallback(
    (extra: QuickExtraItem) => {
      const resolvedAsa =
        extra.isAsafoetida && extra.asafoetidaId
          ? catalog.asafoetidaOptions.find((o) => o.id === extra.asafoetidaId)
          : undefined;
      const price = resolvedAsa ? resolvedAsa.price : extra.price;
      const row: BillItem = {
        id: makeId(extra.id),
        nameEn: resolvedAsa ? resolvedAsa.nameEn : extra.nameEn,
        nameTa: resolvedAsa ? resolvedAsa.nameTa : extra.nameTa,
        qtyLabel: extra.qtyLabel,
        amount: price,
        category: extra.category,
        isAsafoetida: extra.isAsafoetida,
        asafoetidaId: extra.asafoetidaId,
        baseQtyLabel: extra.qtyLabel,
        baseAmount: price,
      };
      setBillItems((prev) => [...prev, row]);
      setSavedBillId(null);
      showToast(`Added ${row.nameTa} / ${row.nameEn} — ₹${price}`);
    },
    [catalog.asafoetidaOptions, showToast],
  );

  // Helper: recompute a single BillItem when its quantity string changes
  const applyQtyChange = useCallback(
    (item: BillItem, newQtyLabel: string): BillItem => {
      const baseLabel = item.baseQtyLabel ?? item.qtyLabel;
      const baseAmt = item.baseAmount ?? item.amount;

      if (item.isDynamicChilli && !item.manualPriceOverride) {
        const kg = getWeightInKg(newQtyLabel, 'kg');
        if (kg !== null) {
          const rowRate = item.chilliRatePerKg ?? chilliRate;
          return {
            ...item,
            qtyLabel: newQtyLabel,
            chilliWeightKg: kg,
            chilliRatePerKg: rowRate,
            amount: Math.round(kg * rowRate),
            baseQtyLabel: item.baseQtyLabel ?? item.qtyLabel,
            baseAmount: item.baseAmount ?? item.amount,
          };
        }
      }

      const scaled = calculateScaledAmount(newQtyLabel, baseLabel, baseAmt);
      if (scaled !== null) {
        return {
          ...item,
          qtyLabel: newQtyLabel,
          amount: scaled,
          baseQtyLabel: baseLabel,
          baseAmount: baseAmt,
        };
      }

      return { ...item, qtyLabel: newQtyLabel };
    },
    [chilliRate],
  );

  // Edit row fields
  const handleUpdateQty = useCallback(
    (id: string, qtyLabel: string) => {
      setBillItems((prev) => prev.map((it) => (it.id === id ? applyQtyChange(it, qtyLabel) : it)));
      setSavedBillId(null);
    },
    [applyQtyChange],
  );

  const handleStepQty = useCallback(
    (id: string, direction: 1 | -1) => {
      setBillItems((prev) =>
        prev.map((it) => {
          if (it.id !== id) return it;
          const stepped = stepQuantity(it.qtyLabel, it.baseQtyLabel, direction);
          if (!stepped) return it;
          return applyQtyChange(it, stepped.nextLabel);
        }),
      );
      setSavedBillId(null);
    },
    [applyQtyChange],
  );

  const handleUpdateAmount = useCallback((id: string, amount: number) => {
    setBillItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              amount,
              manualPriceOverride: it.isDynamicChilli ? true : it.manualPriceOverride,
              // Update unit basis so subsequent qty +/- scales from this custom price
              baseQtyLabel: it.qtyLabel,
              baseAmount: amount,
            }
          : it,
      ),
    );
    setSavedBillId(null);
  }, []);

  const handleSelectChilliRate = useCallback(
    (id: string, ratePerKg: number) => {
      setChilliRate(ratePerKg);
      void saveChilliRate(ratePerKg);
      setBillItems((prev) =>
        prev.map((it) => {
          if (it.id !== id) return it;
          const weightKg = it.chilliWeightKg ?? getWeightInKg(it.qtyLabel, 'kg') ?? 1;
          return {
            ...it,
            chilliWeightKg: weightKg,
            chilliRatePerKg: ratePerKg,
            manualPriceOverride: false,
            amount: Math.round(weightKg * ratePerKg),
          };
        }),
      );
      setSavedBillId(null);
      showToast(`Chilli rate set to ₹${ratePerKg}/kg`);
    },
    [showToast],
  );

  const handleSelectAsafoetida = useCallback(
    (id: string, option: AsafoetidaOption) => {
      setBillItems((prev) =>
        prev.map((it) => {
          if (it.id !== id) return it;
          const parsed = parseQuantity(it.qtyLabel, 'piece');
          const count = parsed && parsed.unit === 'piece' ? parsed.value : 1;
          return {
            ...it,
            nameEn: option.nameEn,
            nameTa: option.nameTa,
            asafoetidaId: option.id,
            baseQtyLabel: '1 piece',
            baseAmount: option.price,
            amount: Math.round(count * option.price * 100) / 100,
          };
        }),
      );
      setSavedBillId(null);
      showToast(`Perungayam: ${option.shortEn} / ${option.shortTa} — ₹${option.price}`);
    },
    [showToast],
  );

  const handleToggleCategory = useCallback((id: string) => {
    setBillItems((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, category: it.category === 'mill' ? 'store' : 'mill' } : it,
      ),
    );
    setSavedBillId(null);
  }, []);

  const handleDeleteItem = useCallback(
    (id: string) => {
      const originalIndex = billItems.findIndex((it) => it.id === id);
      if (originalIndex === -1) return;
      const target = billItems[originalIndex];
      setBillItems((prev) => prev.filter((it) => it.id !== id));
      setDeletedEntries((delPrev) =>
        delPrev.some((d) => d.item.id === target.id)
          ? delPrev
          : [{ item: target, originalIndex }, ...delPrev],
      );
      setSavedBillId(null);
      showToast(
        `Moved to Deleted Items: ${target.nameTa || target.nameEn}`,
        'info',
        'Tap + Add below Save & New Bill to restore',
        2600,
      );
    },
    [billItems, showToast],
  );

  const handleRestoreDeletedItem = useCallback(
    (id: string) => {
      const entry = deletedEntries.find((d) => d.item.id === id);
      if (!entry) return;
      setDeletedEntries((prev) => prev.filter((d) => d.item.id !== id));
      setBillItems((billPrev) => {
        if (billPrev.some((b) => b.id === entry.item.id)) return billPrev;
        const next = billPrev.slice();
        const insertAt = Math.min(Math.max(0, entry.originalIndex), next.length);
        next.splice(insertAt, 0, entry.item);
        return next;
      });
      setSavedBillId(null);
      showToast(`Added back at #${Math.min(entry.originalIndex, billItems.length) + 1}: ${entry.item.nameTa || entry.item.nameEn}`);
    },
    [billItems.length, deletedEntries, showToast],
  );

  const handleRestoreAllDeleted = useCallback(() => {
    if (deletedEntries.length === 0) return;
    const toRestore = deletedEntries.slice().sort((a, b) => a.originalIndex - b.originalIndex);
    setDeletedEntries([]);
    setBillItems((billPrev) => {
      const existingIds = new Set(billPrev.map((b) => b.id));
      const next = billPrev.slice();
      for (const entry of toRestore) {
        if (!existingIds.has(entry.item.id)) {
          const insertAt = Math.min(Math.max(0, entry.originalIndex), next.length);
          next.splice(insertAt, 0, entry.item);
          existingIds.add(entry.item.id);
        }
      }
      return next;
    });
    setSavedBillId(null);
    showToast(`Restored ${toRestore.length} item${toRestore.length === 1 ? '' : 's'} to original position`);
  }, [deletedEntries, showToast]);

  const handleClearDeleted = useCallback(() => {
    setDeletedEntries([]);
  }, []);

  // Build current bill object
  const buildCurrentBill = useCallback((): Omit<Bill, 'id'> => {
    const now = new Date();
    const currentTotals = calculateTotals(billItems);
    return {
      tokenNumber,
      dateKey: getLocalDateKey(now),
      monthKey: getLocalMonthKey(now),
      createdAt: savedCreatedAt ?? now.toISOString(),
      items: billItems,
      storeTotal: currentTotals.storeTotal,
      millTotal: currentTotals.millTotal,
      grandTotal: currentTotals.grandTotal,
      paymentMode,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      chilliRateUsed: chilliRate,
      kitSummary: summarizeBillKits(billItems),
    };
  }, [billItems, chilliRate, customerName, customerPhone, paymentMode, savedCreatedAt, tokenNumber]);

  // Persist current bill to Dexie (and push to Firebase Cloud Sync if connected)
  const ensureCurrentBillSaved = useCallback(async (): Promise<Bill | null> => {
    if (billItems.length === 0) return null;
    try {
      const data = buildCurrentBill();
      const updatedAt = new Date().toISOString();
      if (savedBillId !== null) {
        const existingLocal = await db.bills.get(savedBillId);
        const syncId = makeBillSyncId({
          syncId: existingLocal?.syncId,
          dateKey: data.dateKey,
          tokenNumber: data.tokenNumber,
          createdAt: data.createdAt,
        });
        const full: Bill = { ...data, id: savedBillId, syncId, updatedAt };
        await db.bills.put(full);
        void import('./utils/firebaseSync')
          .then((m) => m.pushBillToCloud(full))
          .catch(() => {});
        return full;
      }
      // Check fresh token number just in case date rolled over
      const today = getLocalDateKey();
      const existingWithToken = await db.bills
        .where('dateKey')
        .equals(today)
        .filter((b) => b.tokenNumber === tokenNumber)
        .count();
      const finalToken = existingWithToken > 0 ? await getNextTokenNumber(today) : tokenNumber;
      const syncId = makeBillSyncId({
        dateKey: data.dateKey,
        tokenNumber: finalToken,
        createdAt: data.createdAt,
      });
      const payload: Omit<Bill, 'id'> = { ...data, tokenNumber: finalToken, syncId, updatedAt };
      const newId = await db.bills.add(payload);
      const savedBill: Bill = { ...payload, id: Number(newId) };
      setTokenNumber(finalToken);
      setSavedBillId(Number(newId));
      setSavedCreatedAt(payload.createdAt);
      void import('./utils/firebaseSync')
        .then((m) => m.pushBillToCloud(savedBill))
        .catch(() => {});
      return savedBill;
    } catch (err) {
      console.error('Failed to save bill:', err);
      showToast(
        'Failed to save bill / பில் சேமிக்க முடியவில்லை',
        'info',
        'Browser storage may be full or blocked. Please backup and check storage.',
        5000,
      );
      return null;
    }
  }, [billItems.length, buildCurrentBill, savedBillId, showToast, tokenNumber]);

  // Reset to a fresh empty bill with next daily token
  const startNewBill = useCallback(async () => {
    setBillItems([]);
    setDeletedEntries([]);
    setCustomerName('');
    setCustomerPhone('');
    setPaymentMode('cash');
    setSavedBillId(null);
    setSavedCreatedAt(null);
    await refreshNextToken();
  }, [refreshNextToken]);

  // Save & New Bill button
  const handleSaveAndNew = useCallback(async () => {
    if (billItems.length === 0) return;
    if (savedBillId === null) {
      const saved = await ensureCurrentBillSaved();
      if (!saved) return;
      await startNewBill();
      const pay = PAYMENT_MODE_LABELS[saved.paymentMode];
      const nextTok = saved.tokenNumber + 1;
      showToast(
        `Bill Saved! Token #${saved.tokenNumber} — ${formatINR(saved.grandTotal)} (${pay.en})`,
        'success',
        `பில் சேமிக்கப்பட்டது • Ready for Token #${nextTok}`,
        4500,
      );
    } else {
      const prevTok = tokenNumber;
      await startNewBill();
      showToast(
        `Started New Bill — Token #${prevTok + 1}`,
        'success',
        'புதிய பில் தயார்!',
        3500,
      );
    }
  }, [billItems.length, ensureCurrentBillSaved, savedBillId, showToast, startNewBill, tokenNumber]);

  // Clear current bill
  const handleClear = useCallback(() => {
    if (billItems.length > 0 && savedBillId === null) {
      const ok = window.confirm('Clear all items from the current bill?');
      if (!ok) return;
    }
    void startNewBill();
  }, [billItems.length, savedBillId, startNewBill]);

  // Print 80mm thermal receipt
  const triggerPrintWithSnapshot = useCallback(
    (snapshot: Bill | Omit<Bill, 'id'>, onAfterPrint?: () => void) => {
      setPrintBillSnapshot(snapshot);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          let finished = false;
          const finish = () => {
            if (finished) return;
            finished = true;
            window.removeEventListener('afterprint', finish);
            onAfterPrint?.();
          };
          window.addEventListener('afterprint', finish, { once: true });
          try {
            window.print();
          } catch (err) {
            console.error('Print failed:', err);
            showToast(
              'Print is not supported in this browser',
              'info',
              'Bill is safely saved — open in Chrome/Edge to print',
              4500,
            );
          }
          // Fallback for browsers that return from print() without firing afterprint reliably
          window.setTimeout(finish, 300);
        });
      });
    },
    [showToast],
  );

  const handlePrintCurrent = useCallback(async () => {
    if (billItems.length === 0) return;
    const saved = await ensureCurrentBillSaved();
    if (!saved) return;
    const pay = PAYMENT_MODE_LABELS[saved.paymentMode];
    const nextTok = saved.tokenNumber + 1;
    triggerPrintWithSnapshot(saved, () => {
      void startNewBill();
      showToast(
        `Printed & Saved! Token #${saved.tokenNumber} — ${formatINR(saved.grandTotal)} (${pay.en})`,
        'success',
        `பில் அச்சிடப்பட்டது • Ready for Token #${nextTok}`,
        4500,
      );
    });
  }, [billItems.length, ensureCurrentBillSaved, showToast, startNewBill, triggerPrintWithSnapshot]);

  // WhatsApp share current bill
  const handleWhatsAppCurrent = useCallback(async () => {
    if (billItems.length === 0) return;
    const saved = await ensureCurrentBillSaved();
    if (!saved) return;
    const opened = openWhatsAppShare(saved);
    if (opened) {
      showToast(`Opened WhatsApp for Token #${saved.tokenNumber}`);
    } else {
      showToast(
        'Popup blocked by browser',
        'info',
        `Token #${saved.tokenNumber} saved — allow popups and resend from Reports`,
        5000,
      );
    }
  }, [billItems.length, ensureCurrentBillSaved, showToast]);

  // Backup JSON download (Google Drive friendly)
  const handleBackup = useCallback(async () => {
    try {
      const payload = await exportBackupPayload();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const filename = `vijay-store-backup-${getLocalDateKey()}.json`;
      triggerDownload(blob, filename);
      setLastBackupAt(payload.exportedAt);
      showToast(
        `Backup saved: ${filename}`,
        'success',
        `${payload.bills.length} bill${payload.bills.length === 1 ? '' : 's'} exported • Save in your Google Drive folder`,
        4500,
      );
    } catch {
      showToast('Backup failed — please try again', 'info');
    }
  }, [showToast]);

  // Restore JSON backup
  const handleRestore = useCallback(
    async (payload: BackupPayload, mode: 'merge' | 'replace') => {
      const { importedBills, skippedBills } = await restoreBackupPayload(payload, mode);
      const [rate, backupAt, nextToken, overrides, pin, clientId] = await Promise.all([
        getChilliRate(),
        getLastBackupAt(),
        getNextTokenNumber(getLocalDateKey()),
        getPriceOverrides(),
        getAdminPin(),
        getGoogleClientId(),
      ]);
      setChilliRate(rate);
      setLastBackupAt(backupAt);
      setTokenNumber(nextToken);
      setPriceOverrides(overrides);
      setAdminPin(pin);
      setGoogleClientId(clientId);
      if (mode === 'merge') {
        if (importedBills === 0) {
          showToast(
            'All bills already exist — 0 new bills added',
            'info',
            `Skipped ${skippedBills} duplicate(s)`,
            4000,
          );
        } else {
          showToast(
            `Restored ${importedBills} new bill${importedBills === 1 ? '' : 's'}!`,
            'success',
            skippedBills > 0
              ? `தரவு மீட்டமைக்கப்பட்டது • Skipped ${skippedBills} existing`
              : 'தரவு மீட்டமைக்கப்பட்டது',
            4500,
          );
        }
      } else {
        showToast(
          `Replaced all data with ${importedBills} bill${importedBills === 1 ? '' : 's'}!`,
          'success',
          'அனைத்து தரவும் மீட்டமைக்கப்பட்டது',
          4500,
        );
      }
    },
    [showToast],
  );

  // Confirm handler for Print / WhatsApp / Save & New Bill
  const requestConfirmAction = useCallback(
    (action: ConfirmActionType) => {
      if (billItems.length === 0) return;
      setConfirmAction(action);
    },
    [billItems.length],
  );

  const handleConfirmAction = useCallback(async () => {
    const action = confirmAction;
    if (!action) return;
    setConfirmAction(null);
    if (action === 'print') {
      await handlePrintCurrent();
    } else if (action === 'whatsapp') {
      await handleWhatsAppCurrent();
    } else if (action === 'save') {
      await handleSaveAndNew();
    }
  }, [confirmAction, handlePrintCurrent, handleSaveAndNew, handleWhatsAppCurrent]);

  // Global keyboard shortcuts: Ctrl+P to print (with confirmation), Alt+1/2/3 for kits
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        if (
          activeTab === 'billing' &&
          billItems.length > 0 &&
          !confirmAction &&
          !showEditPrices &&
          !showBackupDrawer &&
          !showRestoreFromDrawer
        ) {
          e.preventDefault();
          requestConfirmAction('print');
        }
      } else if (
        e.altKey &&
        activeTab === 'billing' &&
        !confirmAction &&
        !showEditPrices &&
        !showBackupDrawer &&
        !showRestoreFromDrawer
      ) {
        if (e.key === '1') {
          e.preventDefault();
          handleAddKit(catalog.kits[0]);
        } else if (e.key === '2') {
          e.preventDefault();
          handleAddKit(catalog.kits[1]);
        } else if (e.key === '3') {
          e.preventDefault();
          handleAddKit(catalog.kits[2]);
        } else if (e.key === '4') {
          e.preventDefault();
          handleAddSeeyakaiKit(catalog.seeyakaiKits[0]);
        } else if (e.key === '5') {
          e.preventDefault();
          handleAddSeeyakaiKit(catalog.seeyakaiKits[1]);
        } else if (e.key === '6') {
          e.preventDefault();
          handleAddSeeyakaiKit(catalog.seeyakaiKits[2]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    billItems.length,
    catalog.kits,
    catalog.seeyakaiKits,
    confirmAction,
    handleAddKit,
    handleAddSeeyakaiKit,
    requestConfirmAction,
    showBackupDrawer,
    showEditPrices,
    showRestoreFromDrawer,
  ]);

  const handleSavePriceOverrides = useCallback(
    async (overrides: PriceOverrides | null, newPin?: string) => {
      try {
        await savePriceOverrides(overrides);
        setPriceOverrides(overrides);
        void import('./utils/firebaseSync')
          .then((m) =>
            m.pushSettingToCloud(
              SETTING_KEYS.priceOverrides,
              overrides ? JSON.stringify(overrides) : null,
            ),
          )
          .catch(() => {});
        if (newPin && newPin.trim().length >= 4) {
          await saveAdminPin(newPin.trim());
          setAdminPin(newPin.trim());
          void import('./utils/firebaseSync')
            .then((m) => m.pushSettingToCloud(SETTING_KEYS.adminPin, newPin.trim()))
            .catch(() => {});
        }
        showToast(
          newPin
            ? 'Prices & Admin PIN updated! / சேமிக்கப்பட்டது'
            : overrides
              ? 'Default prices updated! / விலை சேமிக்கப்பட்டது'
              : 'Prices reset to original defaults',
          'success',
          overrides || newPin ? 'Saved offline & included in JSON backup' : undefined,
          4000,
        );
      } catch (err) {
        console.error('Failed to save price overrides:', err);
        showToast('Could not save prices — please try again', 'info');
      }
    },
    [showToast],
  );

  const handleSaveGoogleClientId = useCallback(
    async (clientId: string) => {
      try {
        await saveGoogleClientId(clientId);
        setGoogleClientId(clientId);
        showToast(
          clientId ? 'Google Client ID saved!' : 'Google Client ID cleared',
          'success',
          clientId ? 'Tap "Upload Directly to Google Drive" to connect' : undefined,
          3500,
        );
      } catch {
        showToast('Could not save Client ID', 'info');
      }
    },
    [showToast],
  );

  const handleDirectUploadDrive = useCallback(
    async (clientId: string) => {
      try {
        const payload = await exportBackupPayload();
        const jsonText = JSON.stringify(payload, null, 2);
        const filename = `vijay-store-backup-${getLocalDateKey()}.json`;
        const res = await uploadBackupToGoogleDrive({
          clientId,
          hintEmail: SHOP_INFO.email,
          filename,
          jsonText,
        });
        setLastBackupAt(payload.exportedAt);
        showToast(
          res.updated
            ? `Updated ${filename} in Google Drive!`
            : `Uploaded ${filename} to Google Drive!`,
          'success',
          `Saved in ${res.folderName} (${SHOP_INFO.email})`,
          5000,
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Google Drive upload failed.';
        showToast('Google Drive upload failed', 'info', msg, 5500);
      }
    },
    [showToast],
  );

  const handleSelectCustomer = useCallback((customer: CustomerSuggestion) => {
    setCustomerName(customer.name);
    setCustomerPhone(customer.phone);
    setSavedBillId(null);
  }, []);

  const handleRemoveChilliKit = useCallback(() => {
    if (!activeKitTag) return;
    setBillItems((prev) =>
      prev.filter(
        (it) =>
          !(
            it.kitGroup === 'chilli' ||
            (!it.kitGroup && it.kitTag && !it.kitTag.toLowerCase().includes('seeyakai'))
          ),
      ),
    );
    setDeletedEntries((prev) =>
      prev.filter(
        (entry) =>
          !(
            entry.item.kitGroup === 'chilli' ||
            (!entry.item.kitGroup && entry.item.kitTag && !entry.item.kitTag.toLowerCase().includes('seeyakai'))
          ),
      ),
    );
    setSavedBillId(null);
    showToast(`Removed ${activeKitTag}`, 'info');
  }, [activeKitTag, showToast]);

  const handleRemoveSeeyakaiKit = useCallback(() => {
    if (!activeSeeyakaiTag) return;
    setBillItems((prev) =>
      prev.filter(
        (it) =>
          !(
            it.kitGroup === 'seeyakai' ||
            (!it.kitGroup && it.kitTag && it.kitTag.toLowerCase().includes('seeyakai'))
          ),
      ),
    );
    setDeletedEntries((prev) =>
      prev.filter(
        (entry) =>
          !(
            entry.item.kitGroup === 'seeyakai' ||
            (!entry.item.kitGroup && entry.item.kitTag && entry.item.kitTag.toLowerCase().includes('seeyakai'))
          ),
      ),
    );
    setSavedBillId(null);
    showToast(`Removed ${activeSeeyakaiTag}`, 'info');
  }, [activeSeeyakaiTag, showToast]);

  const handleOpenEditPrices = useCallback(() => setShowEditPrices(true), []);
  const handleOpenBackupDrawer = useCallback(() => setShowBackupDrawer(true), []);

  const handleShareBackup = useCallback(async () => {
    try {
      const payload = await exportBackupPayload();
      const jsonText = JSON.stringify(payload, null, 2);
      const filename = `vijay-store-backup-${getLocalDateKey()}.json`;
      const result = await shareBackupFile(jsonText, filename);
      setLastBackupAt(payload.exportedAt);
      if (result === 'shared') {
        showToast(
          'Backup shared! / பேக்கப் பகிரப்பட்டது',
          'success',
          `Sent ${filename} — save in Google Drive (${SHOP_INFO.email})`,
          4500,
        );
      } else if (result === 'unsupported') {
        triggerDownload(new Blob([jsonText], { type: 'application/json' }), filename);
        showToast(
          `Downloaded ${filename}`,
          'info',
          `Your browser doesn't support direct file share — upload it to Drive (${SHOP_INFO.email})`,
          5000,
        );
      }
    } catch {
      showToast('Could not prepare backup file — please try again', 'info');
    }
  }, [showToast]);

  const handleSaveFirebaseConfig = useCallback(
    async (raw: string) => {
      try {
        const mod = await import('./utils/firebaseSync');
        const cfg = mod.parseFirebaseConfig(raw);
        await saveFirebaseConfigRaw(raw);
        setFirebaseConfigRaw(raw);
        await connectFirebase(cfg);
        showToast(
          'Connected to Firebase Live Sync!',
          'success',
          'Bills now sync automatically across Mobile, Laptop, Tablet & TV',
          5000,
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Invalid Firebase config.';
        setCloudSyncStatus('error');
        setCloudSyncMessage(msg);
        showToast('Firebase connection failed', 'info', msg, 5500);
      }
    },
    [connectFirebase, showToast],
  );

  const handleSyncAllNow = useCallback(async () => {
    try {
      const mod = await import('./utils/firebaseSync');
      if (!mod.isFirebaseConnected()) {
        showToast('Cloud sync is not connected yet', 'info');
        return;
      }
      const count = await mod.pushAllLocalBillsToCloud();
      setCloudSyncStatus('synced');
      setCloudSyncMessage(null);
      showToast(
        `Synced ${count} bill${count === 1 ? '' : 's'} to Cloud!`,
        'success',
        'All devices are now up to date',
        4000,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync failed — check internet.';
      showToast('Sync failed', 'info', msg, 5000);
    }
  }, [showToast]);

  const handleDisconnectFirebase = useCallback(async () => {
    const mod = await import('./utils/firebaseSync');
    await mod.disconnectFirebaseSync();
    await saveFirebaseConfigRaw('');
    setFirebaseConfigRaw('');
    setCloudSyncStatus('unconfigured');
    setCloudSyncMessage(null);
    showToast('Disconnected cloud sync (local bills kept safe)', 'info');
  }, [showToast]);

  // Reports callbacks
  const handleUpdateBillPaymentMode = useCallback(
    async (billId: number, mode: PaymentMode) => {
      try {
        const updatedAt = new Date().toISOString();
        await db.bills.update(billId, { paymentMode: mode, updatedAt });
        const updated = await db.bills.get(billId);
        if (updated) {
          void import('./utils/firebaseSync')
            .then((m) => m.pushBillToCloud(updated))
            .catch(() => {});
        }
        showToast(`Payment mode updated to ${mode.toUpperCase()}`);
      } catch (err) {
        console.error('Failed to update payment mode:', err);
        showToast('Could not update payment mode', 'info');
      }
    },
    [showToast],
  );

  const handleDeleteSavedBill = useCallback(
    async (billId: number) => {
      try {
        const existing = await db.bills.get(billId);
        await db.bills.delete(billId);
        if (existing) {
          void import('./utils/firebaseSync')
            .then((m) => m.deleteBillFromCloud(existing))
            .catch(() => {});
        }
        if (savedBillId === billId) {
          setSavedBillId(null);
        }
        await refreshNextToken();
        showToast('Bill deleted / பில் நீக்கப்பட்டது', 'info');
      } catch (err) {
        console.error('Failed to delete bill:', err);
        showToast('Could not delete bill — please try again', 'info');
      }
    },
    [refreshNextToken, savedBillId, showToast],
  );

  // Stable UI callbacks so memoized child cards avoid extra re-renders
  const handlePaymentModeChange = useCallback((m: PaymentMode) => {
    setPaymentMode(m);
    setSavedBillId(null);
  }, []);

  const handleCustomerNameChange = useCallback((v: string) => {
    setCustomerName(v);
    setSavedBillId(null);
  }, []);

  const handleCustomerPhoneChange = useCallback((v: string) => {
    setCustomerPhone(v);
    setSavedBillId(null);
  }, []);

  const handleRequestSave = useCallback(() => requestConfirmAction('save'), [requestConfirmAction]);
  const handleRequestPrint = useCallback(() => requestConfirmAction('print'), [requestConfirmAction]);
  const handleRequestWhatsApp = useCallback(
    () => requestConfirmAction('whatsapp'),
    [requestConfirmAction],
  );
  const handleTriggerBackup = useCallback(() => void handleBackup(), [handleBackup]);
  const handleWhatsAppSavedBill = useCallback(
    (bill: Bill) => {
      const opened = openWhatsAppShare(bill);
      if (!opened) {
        showToast('Popup blocked by browser — allow popups for WhatsApp', 'info', undefined, 4500);
      }
    },
    [showToast],
  );

  const handleDuplicateToBilling = useCallback(
    (bill: Bill) => {
      const clonedItems: BillItem[] = bill.items.map((it) => ({
        ...it,
        id: makeId('dup'),
      }));
      setBillItems(clonedItems);
      setPaymentMode(bill.paymentMode);
      setCustomerName(bill.customerName ?? '');
      setCustomerPhone(bill.customerPhone ?? '');
      setSavedBillId(null);
      setSavedCreatedAt(null);
      setActiveTab('billing');
      void refreshNextToken();
      showToast(`Loaded items from Token #${bill.tokenNumber}`, 'info');
    },
    [refreshNextToken, showToast],
  );

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1E293B]">
      {/* Screen UI */}
      <div className="no-print flex min-h-screen flex-col">
        <Header
          activeTab={activeTab}
          onTabChange={setActiveTab}
          chilliRate={chilliRate}
          chilliRateOptions={catalog.chilliRateOptions}
          onChilliRateChange={handleChilliRateChange}
          onOpenBackupDrawer={handleOpenBackupDrawer}
          backupDueToday={backupDueToday}
          cloudSyncStatus={cloudSyncStatus}
          todayTotal={todaySummary.total}
          todayBillsCount={todaySummary.count}
        />

        <main className={`flex-1 safe-mobile-pad ${activeTab === 'billing' && billItems.length > 0 ? 'pb-20 lg:pb-0' : ''}`}>
          {activeTab === 'billing' ? (
            <div className="mx-auto grid max-w-[1440px] 2xl:max-w-[1840px] grid-cols-1 gap-4 px-3 py-3 sm:px-5 sm:py-4 2xl:gap-6 2xl:px-8 lg:grid-cols-12">
              {/* Left Panel: Fast Counter Entry */}
              <div className="space-y-4 lg:col-span-6 xl:col-span-6">
                <KitButtons
                  kits={catalog.kits}
                  chilliRate={chilliRate}
                  activeKitTag={activeKitTag}
                  onAddKit={handleAddKit}
                  onRemoveKit={handleRemoveChilliKit}
                  onEditPrices={handleOpenEditPrices}
                />
                <MillCalculator
                  millRates={catalog.millRates}
                  onAddGrinding={handleAddGrinding}
                />
                <SeeyakaiKitButtons
                  kits={catalog.seeyakaiKits}
                  activeKitTag={activeSeeyakaiTag}
                  onAddKit={handleAddSeeyakaiKit}
                  onRemoveKit={handleRemoveSeeyakaiKit}
                  onEditPrices={handleOpenEditPrices}
                />
                <QuickAddItem
                  chilliPowderOptions={catalog.chilliPowderOptions}
                  onAddChilliPowder={handleAddChilliPowder}
                  onAddCustom={handleAddCustom}
                  onAddQuickExtra={handleAddQuickExtra}
                />
              </div>

              {/* Right Panel: Active Bill & Print/WhatsApp */}
              <div
                ref={billSectionRef}
                id="current-bill-section"
                className="scroll-mt-[126px] lg:col-span-6 lg:scroll-mt-[88px] xl:col-span-6"
              >
                <div className="lg:sticky lg:top-[84px]">
                  <BillTable
                    items={billItems}
                    tokenNumber={tokenNumber}
                    storeTotal={totals.storeTotal}
                    millTotal={totals.millTotal}
                    grandTotal={totals.grandTotal}
                    chilliRate={chilliRate}
                    chilliRateOptions={catalog.chilliRateOptions}
                    asafoetidaOptions={catalog.asafoetidaOptions}
                    onUpdateQty={handleUpdateQty}
                    onStepQty={handleStepQty}
                    onUpdateAmount={handleUpdateAmount}
                    onSelectChilliRate={handleSelectChilliRate}
                    onSelectAsafoetida={handleSelectAsafoetida}
                    onToggleCategory={handleToggleCategory}
                    onDeleteItem={handleDeleteItem}
                  />
                  <BillActions
                    hasItems={billItems.length > 0}
                    isSaved={savedBillId !== null}
                    paymentMode={paymentMode}
                    customerName={customerName}
                    customerPhone={customerPhone}
                    customers={customers}
                    onPaymentModeChange={handlePaymentModeChange}
                    onCustomerNameChange={handleCustomerNameChange}
                    onCustomerPhoneChange={handleCustomerPhoneChange}
                    onSelectCustomer={handleSelectCustomer}
                    onSaveAndNew={handleRequestSave}
                    onPrint={handleRequestPrint}
                    onWhatsApp={handleRequestWhatsApp}
                    onClear={handleClear}
                  />
                  <DeletedItemsTray
                    items={deletedItems}
                    onRestoreItem={handleRestoreDeletedItem}
                    onRestoreAll={handleRestoreAllDeleted}
                    onClearList={handleClearDeleted}
                  />
                </div>
              </div>
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="mx-auto max-w-[1440px] px-5 py-12 text-center text-sm font-bold text-[#8B1E1E]">
                  Loading Sales Reports / விற்பனை கணக்கு...
                </div>
              }
            >
              <ReportsView
                todayBills={todayBills}
                adminPin={adminPin}
                lastBackupAt={lastBackupAt}
                onBackup={handleTriggerBackup}
                onOpenBackupDrawer={handleOpenBackupDrawer}
                onRestore={handleRestore}
                onPrintBill={triggerPrintWithSnapshot}
                onWhatsAppBill={handleWhatsAppSavedBill}
                onDuplicateToBilling={handleDuplicateToBilling}
                onUpdatePaymentMode={handleUpdateBillPaymentMode}
                onDeleteBill={handleDeleteSavedBill}
              />
            </Suspense>
          )}
        </main>

        {/* Minimal Offline Footer */}
        <footer className="border-t border-[#E7E2D9] bg-white/70 px-3 py-2 text-center text-[11px] text-slate-500">
          Offline-first POS • {SHOP_INFO.email} •{' '}
          <span className="hidden sm:inline">
            Shortcuts:{' '}
            <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">
              Alt+1/2/3
            </kbd>{' '}
            Chilli Kits •{' '}
            <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">
              Alt+4/5/6
            </kbd>{' '}
            Seeyakai Kits •{' '}
            <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">
              Enter
            </kbd>{' '}
            Add •{' '}
            <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">
              Ctrl+P
            </kbd>{' '}
            Print 80mm
          </span>
          <span className="sm:hidden">Mobile • Tablet • TV Ready</span>
        </footer>
      </div>

      {/* 80mm Thermal Print Receipt (hidden on screen, visible on Ctrl+P / Print) */}
      <ThermalReceipt
        bill={
          printBillSnapshot ??
          (billItems.length > 0 ? buildCurrentBill() : null)
        }
      />

      {/* Lazy-Loaded Password-Protected Edit Default Prices Modal */}
      {showEditPrices && (
        <Suspense fallback={null}>
          <EditPricesModal
            adminPin={adminPin}
            currentOverrides={priceOverrides}
            onClose={() => setShowEditPrices(false)}
            onSave={handleSavePriceOverrides}
          />
        </Suspense>
      )}

      {/* Lazy-Loaded Mail & Google Drive Backup Drawer */}
      {showBackupDrawer && (
        <Suspense fallback={null}>
          <MailDriveDrawer
            lastBackupAt={lastBackupAt}
            googleClientId={googleClientId}
            cloudSyncStatus={cloudSyncStatus}
            cloudSyncMessage={cloudSyncMessage}
            firebaseConfigRaw={firebaseConfigRaw}
            isEnvFirebase={isEnvFirebase}
            todayBills={todayBills}
            onClose={() => setShowBackupDrawer(false)}
            onDownloadBackup={handleBackup}
            onShareBackup={handleShareBackup}
            onDirectUploadDrive={handleDirectUploadDrive}
            onSaveGoogleClientId={handleSaveGoogleClientId}
            onSaveFirebaseConfig={handleSaveFirebaseConfig}
            onSyncAllNow={handleSyncAllNow}
            onDisconnectFirebase={handleDisconnectFirebase}
            onOpenRestore={() => setShowRestoreFromDrawer(true)}
            onToast={showToast}
          />
        </Suspense>
      )}

      {/* Lazy-Loaded Restore Modal (when opened from Mail/Drive Drawer) */}
      {showRestoreFromDrawer && (
        <Suspense fallback={null}>
          <RestoreModal
            adminPin={adminPin}
            onClose={() => setShowRestoreFromDrawer(false)}
            onConfirmRestore={handleRestore}
          />
        </Suspense>
      )}

      {/* Confirmation Modal for Print / WhatsApp / Save & New Bill */}
      {confirmAction && (
        <ConfirmActionModal
          action={confirmAction}
          isAlreadySaved={savedBillId !== null}
          tokenNumber={tokenNumber}
          itemsCount={billItems.length}
          storeTotal={totals.storeTotal}
          millTotal={totals.millTotal}
          grandTotal={totals.grandTotal}
          paymentMode={paymentMode}
          customerName={customerName}
          customerPhone={customerPhone}
          onCancel={() => setConfirmAction(null)}
          onConfirm={() => void handleConfirmAction()}
        />
      )}

      {/* Floating Mobile/Tablet Quick Jump Bar to Current Bill */}
      {activeTab === 'billing' && billItems.length > 0 && !showBackupDrawer && !showEditPrices && !confirmAction && !showRestoreFromDrawer && (
        <div className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-[#E7E2D9] bg-white/95 px-3 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur-sm lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0 leading-tight">
              <div className="text-[11px] font-bold text-slate-500">
                Token #{tokenNumber} • {billItems.length} {billItems.length === 1 ? 'item' : 'items'}
              </div>
              <div className="text-lg font-black text-[#15803D]">
                {formatINR(totals.grandTotal)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => scrollToBillSection(false)}
              className="flex items-center gap-1.5 rounded-xl bg-[#8B1E1E] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#6D1515] min-h-[44px] cursor-pointer"
            >
              <span>View Bill / பில்</span>
              <ArrowDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Prominent Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print toast-enter fixed left-1/2 top-20 z-[70] flex w-[calc(100vw-24px)] max-w-lg -translate-x-1/2 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-white shadow-2xl ${
            toast.tone === 'success'
              ? 'border-[#86EFAC] bg-[#15803D]'
              : 'border-[#FCD34D] bg-[#1E293B]'
          }`}
        >
          {toast.tone === 'success' ? (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20">
              <CheckCircle2 className="h-5 w-5 text-white" />
            </div>
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Info className="h-5 w-5 text-[#FBBF24]" />
            </div>
          )}
          <div className="leading-snug">
            <div className="text-sm font-extrabold">{toast.msg}</div>
            {toast.subMsg && (
              <div className="text-xs font-semibold text-white/90">{toast.subMsg}</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
