import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Info, X } from 'lucide-react';
import {
  DEFAULT_CHILLI_RATE,
  MASALA_KITS,
  PAYMENT_MODE_LABELS,
  type AsafoetidaOption,
  type ItemCategory,
  type MasalaKit,
  type MillRateOption,
  type PaymentMode,
  type QuickExtraItem,
} from './data/catalog';
import {
  calculateTotals,
  db,
  exportBackupPayload,
  getChilliRate,
  getLastBackupAt,
  getNextTokenNumber,
  restoreBackupPayload,
  saveChilliRate,
  type BackupPayload,
  type Bill,
  type BillItem,
} from './db/database';
import {
  formatINR,
  getLocalDateKey,
  getLocalMonthKey,
  openWhatsAppShare,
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
import { MillCalculator } from './components/MillCalculator';
import { QuickAddItem } from './components/QuickAddItem';
import { BillTable } from './components/BillTable';
import { BillActions } from './components/BillActions';
import { ThermalReceipt } from './components/ThermalReceipt';
import {
  ConfirmActionModal,
  type ConfirmActionType,
} from './components/ConfirmActionModal';

const ReportsView = lazy(() =>
  import('./components/ReportsView').then((m) => ({ default: m.ReportsView })),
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
    const kitCount = Math.max(1, Math.round(count / 14));
    parts.push(kitCount > 1 ? `${kitCount}× ${tag}` : tag);
  }
  if (hasStandaloneMill) parts.push('Mill Grinding');
  if (extraCount > 0) parts.push(`${extraCount} extra`);
  return parts.length > 0 ? parts.join(' + ') : `${items.length} items`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('billing');
  const [chilliRate, setChilliRate] = useState<number>(DEFAULT_CHILLI_RATE);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [tokenNumber, setTokenNumber] = useState<number>(1);
  const [billItems, setBillItems] = useState<BillItem[]>([]);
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

  const todayKey = getLocalDateKey();
  const todayBills = useLiveQuery(
    () => db.bills.where('dateKey').equals(todayKey).toArray(),
    [todayKey],
    [] as Bill[],
  );

  const todaySummary = useMemo(() => {
    const total = todayBills.reduce((acc, b) => acc + b.grandTotal, 0);
    return { total, count: todayBills.length };
  }, [todayBills]);

  const totals = useMemo(() => calculateTotals(billItems), [billItems]);

  const activeKitTag = useMemo(() => {
    const firstKitItem = billItems.find((it) => it.kitTag);
    return firstKitItem?.kitTag ?? null;
  }, [billItems]);

  const showToast = useCallback(
    (msg: string, tone: 'success' | 'info' = 'success', subMsg?: string, durationMs = 3000) => {
      setToast({ msg, subMsg, tone });
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), durationMs);
    },
    [],
  );

  // Load initial settings & token number
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [rate, backup, nextToken] = await Promise.all([
          getChilliRate(),
          getLastBackupAt(),
          getNextTokenNumber(todayKey),
        ]);
        if (!alive) return;
        setChilliRate(rate);
        setLastBackupAt(backup);
        setTokenNumber(nextToken);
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
    return () => {
      alive = false;
    };
  }, [todayKey, showToast]);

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
      void saveChilliRate(clean).catch((err) => {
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
          baseQtyLabel: tpl.qtyLabel,
          baseAmount: initialAmount,
        };
      });
      const hadPrevKit = activeKitTag !== null;
      const prevKitLabel = activeKitTag;
      setBillItems((prev) => {
        const nonKitRows = prev.filter((it) => !it.kitTag);
        return [...newRows, ...nonKitRows];
      });
      setSavedBillId(null);
      if (hadPrevKit && prevKitLabel !== kit.titleEn) {
        showToast(`Switched to ${kit.titleEn} / ${kit.titleTa} (replaced ${prevKitLabel})`);
      } else {
        showToast(`Loaded ${kit.titleEn} / ${kit.titleTa} (14 items)`);
      }
    },
    [activeKitTag, chilliRate, showToast],
  );

  // Add Nithish Mavu Mill Grinding charge
  const handleAddGrinding = useCallback(
    (option: MillRateOption, weightKg: number) => {
      const cleanWeight = Math.round(weightKg * 100) / 100;
      const amount = Math.round(cleanWeight * option.ratePerKg * 100) / 100;
      const row: BillItem = {
        id: makeId('mill'),
        nameEn: `${option.nameEn} grinding`,
        nameTa: `${option.nameTa} அரவை`,
        qtyLabel: `${cleanWeight} kg`,
        amount,
        category: 'mill',
        baseQtyLabel: '1 kg',
        baseAmount: option.ratePerKg,
      };
      setBillItems((prev) => [...prev, row]);
      setSavedBillId(null);
      showToast(`Added ${option.nameTa} (${cleanWeight} kg) — ₹${amount}`);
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
      const row: BillItem = {
        id: makeId(extra.id),
        nameEn: extra.nameEn,
        nameTa: extra.nameTa,
        qtyLabel: extra.qtyLabel,
        amount: extra.price,
        category: extra.category,
        isAsafoetida: extra.isAsafoetida,
        asafoetidaId: extra.asafoetidaId,
        baseQtyLabel: extra.qtyLabel,
        baseAmount: extra.price,
      };
      setBillItems((prev) => [...prev, row]);
      setSavedBillId(null);
      showToast(`Added ${extra.nameTa} / ${extra.nameEn} — ₹${extra.price}`);
    },
    [showToast],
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

  const handleDeleteItem = useCallback((id: string) => {
    setBillItems((prev) => prev.filter((it) => it.id !== id));
    setSavedBillId(null);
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

  // Persist current bill to Dexie (creates or updates saved bill)
  const ensureCurrentBillSaved = useCallback(async (): Promise<Bill | null> => {
    if (billItems.length === 0) return null;
    try {
      const data = buildCurrentBill();
      if (savedBillId !== null) {
        await db.bills.put({ ...data, id: savedBillId });
        return { ...data, id: savedBillId };
      }
      // Check fresh token number just in case date rolled over
      const today = getLocalDateKey();
      const existingWithToken = await db.bills
        .where('dateKey')
        .equals(today)
        .filter((b) => b.tokenNumber === tokenNumber)
        .count();
      const finalToken = existingWithToken > 0 ? await getNextTokenNumber(today) : tokenNumber;
      const payload: Omit<Bill, 'id'> = { ...data, tokenNumber: finalToken };
      const newId = await db.bills.add(payload);
      setTokenNumber(finalToken);
      setSavedBillId(Number(newId));
      setSavedCreatedAt(payload.createdAt);
      return { ...payload, id: Number(newId) };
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
  const triggerPrintWithSnapshot = useCallback((snapshot: Bill | Omit<Bill, 'id'>) => {
    setPrintBillSnapshot(snapshot);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  }, []);

  const handlePrintCurrent = useCallback(async () => {
    if (billItems.length === 0) return;
    const saved = await ensureCurrentBillSaved();
    if (!saved) return;
    triggerPrintWithSnapshot(saved);
    showToast(`Printing Token #${saved.tokenNumber}`);
  }, [billItems.length, ensureCurrentBillSaved, showToast, triggerPrintWithSnapshot]);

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
      const [rate, backupAt, nextToken] = await Promise.all([
        getChilliRate(),
        getLastBackupAt(),
        getNextTokenNumber(getLocalDateKey()),
      ]);
      setChilliRate(rate);
      setLastBackupAt(backupAt);
      setTokenNumber(nextToken);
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
        if (activeTab === 'billing' && billItems.length > 0 && !confirmAction) {
          e.preventDefault();
          requestConfirmAction('print');
        }
      } else if (e.altKey && activeTab === 'billing' && !confirmAction) {
        if (e.key === '1') {
          e.preventDefault();
          handleAddKit(MASALA_KITS[0]);
        } else if (e.key === '2') {
          e.preventDefault();
          handleAddKit(MASALA_KITS[1]);
        } else if (e.key === '3') {
          e.preventDefault();
          handleAddKit(MASALA_KITS[2]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, billItems.length, confirmAction, handleAddKit, requestConfirmAction]);

  // Reports callbacks
  const handleUpdateBillPaymentMode = useCallback(
    async (billId: number, mode: PaymentMode) => {
      try {
        await db.bills.update(billId, { paymentMode: mode });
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
        await db.bills.delete(billId);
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
          onChilliRateChange={handleChilliRateChange}
          onBackup={handleTriggerBackup}
          todayTotal={todaySummary.total}
          todayBillsCount={todaySummary.count}
        />

        <main className="flex-1">
          {activeTab === 'billing' ? (
            <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-4 px-3 py-4 sm:px-5 lg:grid-cols-12">
              {/* Left Panel: Fast Counter Entry */}
              <div className="space-y-4 lg:col-span-6 xl:col-span-6">
                <KitButtons
                  chilliRate={chilliRate}
                  activeKitTag={activeKitTag}
                  onAddKit={handleAddKit}
                />
                <MillCalculator onAddGrinding={handleAddGrinding} />
                <QuickAddItem
                  onAddCustom={handleAddCustom}
                  onAddQuickExtra={handleAddQuickExtra}
                />
              </div>

              {/* Right Panel: Active Bill & Print/WhatsApp */}
              <div className="lg:col-span-6 xl:col-span-6">
                <div className="lg:sticky lg:top-[84px]">
                  <BillTable
                    items={billItems}
                    tokenNumber={tokenNumber}
                    storeTotal={totals.storeTotal}
                    millTotal={totals.millTotal}
                    grandTotal={totals.grandTotal}
                    chilliRate={chilliRate}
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
                    onPaymentModeChange={handlePaymentModeChange}
                    onCustomerNameChange={handleCustomerNameChange}
                    onCustomerPhoneChange={handleCustomerPhoneChange}
                    onSaveAndNew={handleRequestSave}
                    onPrint={handleRequestPrint}
                    onWhatsApp={handleRequestWhatsApp}
                    onClear={handleClear}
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
                lastBackupAt={lastBackupAt}
                onBackup={handleTriggerBackup}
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
        <footer className="border-t border-[#E7E2D9] bg-white/70 px-4 py-2 text-center text-[11px] text-slate-500">
          Offline-first POS • Data stored locally in your browser (IndexedDB) • Shortcuts:{' '}
          <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">
            Alt+1/2/3
          </kbd>{' '}
          Kits •{' '}
          <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">
            Enter
          </kbd>{' '}
          Add •{' '}
          <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">
            Ctrl+P
          </kbd>{' '}
          Print 80mm
        </footer>
      </div>

      {/* 80mm Thermal Print Receipt (hidden on screen, visible on Ctrl+P / Print) */}
      <ThermalReceipt
        bill={
          printBillSnapshot ??
          (billItems.length > 0 ? buildCurrentBill() : null)
        }
      />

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

      {/* Prominent Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print toast-enter fixed left-1/2 top-20 z-[70] flex max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-white shadow-2xl ${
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
