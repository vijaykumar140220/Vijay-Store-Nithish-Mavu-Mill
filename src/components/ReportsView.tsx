import { memo, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  Banknote,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cog,
  Download,
  FileSpreadsheet,
  HardDriveDownload,
  MessageCircle,
  ReceiptIndianRupee,
  Search,
  Smartphone,
  Store,
  Trash2,
  TrendingUp,
  Upload,
  WalletCards,
} from 'lucide-react';
import { PAYMENT_MODE_LABELS, SHOP_INFO, type PaymentMode } from '../data/catalog';
import { db, type BackupPayload, type Bill } from '../db/database';
import {
  downloadDailyCsv,
  downloadMonthlyCsv,
  formatDisplayDate,
  formatDisplayTime,
  formatINR,
  formatMonthLabel,
  getDaysInMonth,
  getLocalDateKey,
  getLocalMonthKey,
} from '../utils/format';
import { BillDetailModal } from './BillDetailModal';
import { DeletePasswordModal } from './DeletePasswordModal';
import { RestoreModal } from './RestoreModal';

interface ReportsViewProps {
  todayBills: Bill[];
  adminPin: string;
  lastBackupAt: string | null;
  onBackup: () => void;
  onOpenBackupDrawer: () => void;
  onRestore: (payload: BackupPayload, mode: 'merge' | 'replace') => Promise<void>;
  onPrintBill: (bill: Bill) => void;
  onWhatsAppBill: (bill: Bill) => void;
  onDuplicateToBilling: (bill: Bill) => void;
  onUpdatePaymentMode: (billId: number, mode: PaymentMode) => Promise<void>;
  onDeleteBill: (billId: number) => Promise<void>;
}

type ReportSubTab = 'daily' | 'monthly' | 'credit';

export const ReportsView = memo(function ReportsView({
  todayBills,
  adminPin,
  lastBackupAt,
  onBackup,
  onOpenBackupDrawer,
  onRestore,
  onPrintBill,
  onWhatsAppBill,
  onDuplicateToBilling,
  onUpdatePaymentMode,
  onDeleteBill,
}: ReportsViewProps) {
  const todayKey = getLocalDateKey();
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedMonth, setSelectedMonth] = useState(getLocalMonthKey());
  const [subTab, setSubTab] = useState<ReportSubTab>('daily');
  const [searchQuery, setSearchQuery] = useState('');
  const [creditCustomerFilter, setCreditCustomerFilter] = useState<string | null>(null);
  const [activeBillId, setActiveBillId] = useState<number | null>(null);
  const [billPendingDelete, setBillPendingDelete] = useState<Bill | null>(null);
  const [showRestoreModal, setShowRestoreModal] = useState(false);

  const backupDueToday =
    !lastBackupAt || getLocalDateKey(new Date(lastBackupAt)) !== todayKey;

  const dailyBills = useLiveQuery(
    () =>
      selectedDate === todayKey
        ? Promise.resolve(todayBills)
        : db.bills.where('dateKey').equals(selectedDate).toArray(),
    [selectedDate, todayKey, todayBills],
    [] as Bill[],
  );

  const monthlyBills = useLiveQuery(
    () => db.bills.where('monthKey').equals(selectedMonth).toArray(),
    [selectedMonth],
    [] as Bill[],
  );

  const pendingCreditBills = useLiveQuery(
    () => db.bills.where('paymentMode').equals('credit').toArray(),
    [],
    [] as Bill[],
  );

  const pendingCreditSummary = useMemo(() => {
    const sorted = pendingCreditBills
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const totalPending = sorted.reduce((acc, b) => acc + b.grandTotal, 0);
    const byCustomer = new Map<
      string,
      { key: string; label: string; phone?: string; count: number; total: number }
    >();
    for (const b of sorted) {
      const name = b.customerName?.trim();
      const phone = b.customerPhone?.trim();
      const key = phone || name || 'Walk-in (No name)';
      const label = name && phone ? `${name} (${phone})` : name || phone || 'Walk-in (No name)';
      const existing = byCustomer.get(key);
      if (existing) {
        existing.count += 1;
        existing.total += b.grandTotal;
      } else {
        byCustomer.set(key, { key, label, phone, count: 1, total: b.grandTotal });
      }
    }
    const customers = Array.from(byCustomer.values()).sort((a, b) => b.total - a.total);
    return { sorted, totalPending, customers };
  }, [pendingCreditBills]);

  const filteredCreditBills = useMemo(() => {
    if (!creditCustomerFilter) return pendingCreditSummary.sorted;
    return pendingCreditSummary.sorted.filter((b) => {
      const key = b.customerPhone?.trim() || b.customerName?.trim() || 'Walk-in (No name)';
      return key === creditCustomerFilter;
    });
  }, [pendingCreditSummary.sorted, creditCustomerFilter]);

  const activeBill = useMemo(() => {
    if (activeBillId === null) return null;
    return (
      dailyBills.find((b) => b.id === activeBillId) ??
      monthlyBills.find((b) => b.id === activeBillId) ??
      pendingCreditBills.find((b) => b.id === activeBillId) ??
      todayBills.find((b) => b.id === activeBillId) ??
      null
    );
  }, [activeBillId, dailyBills, monthlyBills, pendingCreditBills, todayBills]);

  const summarize = (bills: Bill[]) => {
    let total = 0;
    let store = 0;
    let mill = 0;
    let cash = 0;
    let upi = 0;
    let credit = 0;
    let cashCount = 0;
    let upiCount = 0;
    let creditCount = 0;
    for (const b of bills) {
      total += b.grandTotal;
      store += b.storeTotal;
      mill += b.millTotal;
      if (b.paymentMode === 'cash') {
        cash += b.grandTotal;
        cashCount++;
      } else if (b.paymentMode === 'upi') {
        upi += b.grandTotal;
        upiCount++;
      } else {
        credit += b.grandTotal;
        creditCount++;
      }
    }
    return {
      count: bills.length,
      total,
      store,
      mill,
      cash,
      upi,
      credit,
      cashCount,
      upiCount,
      creditCount,
    };
  };

  const todayStats = useMemo(() => summarize(todayBills), [todayBills]);
  const dailyStats = useMemo(() => summarize(dailyBills), [dailyBills]);
  const monthlyStats = useMemo(() => summarize(monthlyBills), [monthlyBills]);

  const filteredDailyBills = useMemo(() => {
    const sorted = dailyBills.slice().sort((a, b) => b.tokenNumber - a.tokenNumber);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      (b) =>
        String(b.tokenNumber).includes(q) ||
        `#${b.tokenNumber}`.includes(q) ||
        (b.customerName ?? '').toLowerCase().includes(q) ||
        (b.customerPhone ?? '').includes(q) ||
        (b.kitSummary ?? '').toLowerCase().includes(q),
    );
  }, [dailyBills, searchQuery]);

  // Day-by-day breakdown for selected month
  const monthlyDailyRows = useMemo(() => {
    const numDays = getDaysInMonth(selectedMonth);
    const map = new Map<string, { dateKey: string; day: number; count: number; store: number; mill: number; total: number }>();
    for (let d = 1; d <= numDays; d++) {
      const dk = `${selectedMonth}-${String(d).padStart(2, '0')}`;
      map.set(dk, { dateKey: dk, day: d, count: 0, store: 0, mill: 0, total: 0 });
    }
    for (const b of monthlyBills) {
      const entry = map.get(b.dateKey);
      if (entry) {
        entry.count += 1;
        entry.store += b.storeTotal;
        entry.mill += b.millTotal;
        entry.total += b.grandTotal;
      }
    }
    return Array.from(map.values());
  }, [monthlyBills, selectedMonth]);

  const maxDayTotal = useMemo(
    () => Math.max(100, ...monthlyDailyRows.map((r) => r.total)),
    [monthlyDailyRows],
  );

  const shiftDate = (deltaDays: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d + deltaDays);
    setSelectedDate(getLocalDateKey(dt));
  };

  const todayStorePct =
    todayStats.total > 0 ? Math.round((todayStats.store / todayStats.total) * 100) : 0;
  const todayMillPct = todayStats.total > 0 ? 100 - todayStorePct : 0;

  return (
    <div className="mx-auto max-w-[1440px] 2xl:max-w-[1840px] space-y-4 sm:space-y-5 px-3 py-4 sm:px-5 sm:py-5 2xl:px-8">
      {/* Page Title & Backup Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black tracking-tight text-[#1E293B]">
            Sales Reports <span className="text-[#8B1E1E]">/ விற்பனை கணக்கு</span>
          </h2>
          <p className="text-xs text-slate-500">
            100% offline IndexedDB ledger • {formatDisplayDate(todayKey)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenBackupDrawer}
            className="flex items-center gap-1.5 rounded-xl bg-[#8B1E1E] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#6D1515] min-h-[40px] cursor-pointer sm:text-sm"
          >
            <HardDriveDownload className="h-4 w-4 text-[#FDE68A]" />
            <span>Mail / Drive Backup</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRestoreModal(true)}
            className="flex items-center gap-1.5 rounded-xl border border-[#E7E2D9] bg-white px-3.5 py-2 text-xs font-bold text-[#1E293B] shadow-xs transition hover:bg-[#FAF8F5] min-h-[40px] cursor-pointer sm:text-sm"
          >
            <Upload className="h-4 w-4 text-[#8B1E1E]" />
            <span>Restore</span>
          </button>
        </div>
      </div>

      {/* Backup Status / Reminder Strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs ${
          backupDueToday
            ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
            : 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534]'
        }`}
      >
        <span className="flex items-center gap-2 font-semibold">
          {backupDueToday ? (
            <>
              <AlertCircle className="h-4 w-4 shrink-0 text-[#D97706]" />
              <span>
                <strong>Daily Backup Reminder:</strong> No JSON backup saved today for{' '}
                <em>{SHOP_INFO.email}</em>. Save it to your Google Drive folder.
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
              <span>
                <strong>Backed up today!</strong> Save a fresh copy after closing time if you bill more items.
              </span>
            </>
          )}
        </span>
        <span className="flex items-center gap-2 font-bold">
          <span>
            {lastBackupAt
              ? `Last backup: ${new Date(lastBackupAt).toLocaleString('en-IN')}`
              : 'No backup downloaded yet'}
          </span>
          {backupDueToday && (
            <button
              type="button"
              onClick={onBackup}
              className="rounded-lg bg-[#D97706] px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-[#B45309] cursor-pointer"
            >
              Backup Now
            </button>
          )}
        </span>
      </div>

      {/* Today's Summary Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total Billed Today */}
        <div className="rounded-2xl border-2 border-[#15803D]/25 bg-gradient-to-br from-[#15803D] to-[#166534] p-4 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-green-100">
              Total Billed Today / இன்று மொத்தம்
            </span>
            <TrendingUp className="h-5 w-5 text-green-200" />
          </div>
          <div className="mt-2 text-3xl font-black tracking-tight">
            {formatINR(todayStats.total)}
          </div>
          <div className="mt-1 text-xs font-semibold text-green-100">
            {todayStats.count} {todayStats.count === 1 ? 'bill' : 'bills'} • Avg{' '}
            {todayStats.count > 0 ? formatINR(todayStats.total / todayStats.count) : '₹0'}
          </div>
        </div>

        {/* Total Bills Count */}
        <div className="rounded-2xl border border-[#E7E2D9] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Today’s Bills / பில்கள்
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDF2F2] text-[#8B1E1E]">
              <ReceiptIndianRupee className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-3xl font-black text-[#1E293B]">{todayStats.count}</div>
          <div className="mt-1 text-xs text-slate-500">
            Token range:{' '}
            {todayStats.count > 0
              ? `#1 – #${Math.max(...todayBills.map((b) => b.tokenNumber))}`
              : 'No bills yet'}
          </div>
        </div>

        {/* Store vs Mill Split */}
        <div className="rounded-2xl border border-[#E7E2D9] bg-white p-4 shadow-sm">
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            Store vs. Mill / மளிகை vs. அரவை
          </div>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1 text-[#8B1E1E]">
              <Store className="h-3.5 w-3.5" />
              Store: {formatINR(todayStats.store)}
            </span>
            <span className="flex items-center gap-1 text-[#B45309]">
              <Cog className="h-3.5 w-3.5" />
              Mill: {formatINR(todayStats.mill)}
            </span>
          </div>
          <div className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-[#F1ECE3]">
            <div
              className="bg-[#8B1E1E] transition-all"
              style={{ width: `${todayStorePct}%` }}
              title={`Store: ${todayStorePct}%`}
            />
            <div
              className="bg-[#D97706] transition-all"
              style={{ width: `${todayMillPct}%` }}
              title={`Mill: ${todayMillPct}%`}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-slate-500">
            <span>{todayStorePct}% Store</span>
            <span>{todayMillPct}% Mill</span>
          </div>
        </div>

        {/* Payment Mode Breakdown */}
        <div className="rounded-2xl border border-[#E7E2D9] bg-white p-4 shadow-sm">
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            Payment Modes / பண வகை
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Banknote className="h-3.5 w-3.5 text-[#15803D]" />
                Cash / ரொக்கம் ({todayStats.cashCount})
              </span>
              <span className="font-extrabold text-[#15803D]">{formatINR(todayStats.cash)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Smartphone className="h-3.5 w-3.5 text-sky-600" />
                UPI / GPay ({todayStats.upiCount})
              </span>
              <span className="font-extrabold text-sky-700">{formatINR(todayStats.upi)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                <WalletCards className="h-3.5 w-3.5 text-[#D97706]" />
                Credit / பற்று ({todayStats.creditCount})
              </span>
              <span className="font-extrabold text-[#B45309]">{formatINR(todayStats.credit)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Sub-navigation: Daily Breakdown / Monthly Summary / Pending Credit */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E2D9] pb-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('daily')}
            className={`rounded-xl px-4 py-2 text-sm font-extrabold transition cursor-pointer ${subTab === 'daily'
                ? 'bg-[#8B1E1E] text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-[#E7E2D9] hover:text-[#8B1E1E]'
              }`}
          >
            Daily Breakdown / தினசரி
          </button>
          <button
            type="button"
            onClick={() => setSubTab('monthly')}
            className={`rounded-xl px-4 py-2 text-sm font-extrabold transition cursor-pointer ${subTab === 'monthly'
                ? 'bg-[#8B1E1E] text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-[#E7E2D9] hover:text-[#8B1E1E]'
              }`}
          >
            Monthly Summary / மாதாந்திரம்
          </button>
          <button
            type="button"
            onClick={() => setSubTab('credit')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-extrabold transition cursor-pointer ${subTab === 'credit'
                ? 'bg-[#D97706] text-white shadow-sm'
                : 'bg-white text-[#92400E] ring-1 ring-[#FCD34D] hover:bg-[#FFFBEB]'
              }`}
          >
            <WalletCards className="h-4 w-4" />
            <span>Pending Credit / பாக்கி</span>
            {pendingCreditSummary.sorted.length > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-black leading-none ${
                  subTab === 'credit'
                    ? 'bg-white text-[#B45309]'
                    : 'bg-[#D97706] text-white'
                }`}
              >
                {pendingCreditSummary.sorted.length}
              </span>
            )}
          </button>
        </div>

        {subTab === 'daily' ? (
          <button
            type="button"
            onClick={() => downloadDailyCsv(selectedDate, dailyBills)}
            className="flex items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#166534] cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Export Daily Excel/CSV</span>
          </button>
        ) : subTab === 'monthly' ? (
          <button
            type="button"
            onClick={() => downloadMonthlyCsv(selectedMonth, monthlyBills)}
            className="flex items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#166534] cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Export Monthly Excel/CSV</span>
          </button>
        ) : null}
      </div>

      {/* DAILY BREAKDOWN VIEW */}
      {subTab === 'daily' && (
        <section className="rounded-2xl border border-[#E7E2D9] bg-white shadow-sm">
          {/* Date Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E2D9] bg-[#FAF8F5] px-4 py-3 rounded-t-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => shiftDate(-1)}
                className="rounded-lg border border-[#E7E2D9] bg-white p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
                title="Previous day"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="relative flex items-center">
                <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-[#8B1E1E]" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="rounded-xl border border-[#E7E2D9] bg-white py-1.5 pl-9 pr-3 text-sm font-bold text-[#1E293B] focus:border-[#8B1E1E] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => shiftDate(1)}
                className="rounded-lg border border-[#E7E2D9] bg-white p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
                title="Next day"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              {selectedDate !== todayKey && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayKey)}
                  className="rounded-lg bg-[#FDF2F2] px-2.5 py-1.5 text-xs font-bold text-[#8B1E1E] hover:bg-[#8B1E1E] hover:text-white cursor-pointer"
                >
                  Today
                </button>
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search token, name, phone..."
                className="w-full rounded-xl border border-[#E7E2D9] bg-white py-1.5 pl-9 pr-3 text-sm text-[#1E293B] focus:border-[#8B1E1E] focus:outline-none"
              />
            </div>
          </div>

          {/* Selected Day Summary Strip */}
          <div className="grid grid-cols-2 gap-2 border-b border-[#E7E2D9] bg-white px-4 py-3 text-xs sm:grid-cols-6">
            <div>
              <span className="block text-slate-500">Bills</span>
              <span className="text-sm font-black text-[#1E293B]">{dailyStats.count}</span>
            </div>
            <div>
              <span className="block text-slate-500">Total / மொத்தம்</span>
              <span className="text-sm font-black text-[#15803D]">{formatINR(dailyStats.total)}</span>
            </div>
            <div>
              <span className="block text-slate-500">Store / மளிகை</span>
              <span className="text-sm font-black text-[#8B1E1E]">{formatINR(dailyStats.store)}</span>
            </div>
            <div>
              <span className="block text-slate-500">Mill / அரவை</span>
              <span className="text-sm font-black text-[#B45309]">{formatINR(dailyStats.mill)}</span>
            </div>
            <div>
              <span className="block text-slate-500">Cash / UPI</span>
              <span className="text-sm font-bold text-[#1E293B]">
                {formatINR(dailyStats.cash)} / {formatINR(dailyStats.upi)}
              </span>
            </div>
            <div>
              <span className="block text-slate-500">Credit / பற்று</span>
              <span className="text-sm font-bold text-[#B45309]">{formatINR(dailyStats.credit)}</span>
            </div>
          </div>

          {/* Bills Table */}
          {filteredDailyBills.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              No bills recorded for <strong>{formatDisplayDate(selectedDate)}</strong>.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead className="bg-[#FAF8F5] text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Token</th>
                    <th className="px-3 py-2.5">Time</th>
                    <th className="px-3 py-2.5">Summary / Customer</th>
                    <th className="px-3 py-2.5 text-right">Store (₹)</th>
                    <th className="px-3 py-2.5 text-right">Mill (₹)</th>
                    <th className="px-3 py-2.5 text-right">Total (₹)</th>
                    <th className="px-3 py-2.5 text-center">Payment</th>
                    <th className="w-16 px-3 py-2.5 text-center">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE3]">
                  {filteredDailyBills.map((bill) => {
                    const pay = PAYMENT_MODE_LABELS[bill.paymentMode];
                    return (
                      <tr
                        key={bill.id}
                        onClick={() => bill.id !== undefined && setActiveBillId(bill.id)}
                        className="cursor-pointer transition hover:bg-[#FAF8F5]"
                      >
                        <td className="px-4 py-2.5">
                          <span className="inline-flex rounded-lg bg-[#FDF2F2] px-2 py-0.5 text-xs font-black text-[#8B1E1E]">
                            #{bill.tokenNumber}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-xs font-semibold text-slate-500">
                          {formatDisplayTime(bill.createdAt)}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-[#1E293B]">
                            {bill.kitSummary || `${bill.items.length} items`}
                          </div>
                          {(bill.customerName || bill.customerPhone) && (
                            <div className="text-xs text-slate-500">
                              {bill.customerName} {bill.customerPhone ? `• ${bill.customerPhone}` : ''}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-[#8B1E1E]">
                          {formatINR(bill.storeTotal)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-[#B45309]">
                          {formatINR(bill.millTotal)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-black text-[#15803D]">
                          {formatINR(bill.grandTotal)}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${bill.paymentMode === 'credit'
                                ? 'bg-[#FFFBEB] text-[#B45309] ring-1 ring-[#D97706]/30'
                                : bill.paymentMode === 'upi'
                                  ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
                                  : 'bg-[#F0FDF4] text-[#15803D] ring-1 ring-[#15803D]/25'
                              }`}
                          >
                            {pay.en}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setBillPendingDelete(bill);
                            }}
                            title={`Delete Token #${bill.tokenNumber} (password required)`}
                            aria-label={`Delete Token #${bill.tokenNumber}`}
                            className="inline-flex items-center justify-center rounded-lg p-1.5 text-red-500 transition hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* MONTHLY SUMMARY VIEW */}
      {subTab === 'monthly' && (
        <div className="space-y-4">
          {/* Month Picker & KPIs */}
          <section className="rounded-2xl border border-[#E7E2D9] bg-white p-4 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <label className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  Select Month:
                </label>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                  className="rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] px-3 py-1.5 text-sm font-bold text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none"
                />
                <span className="hidden text-sm font-extrabold text-[#8B1E1E] sm:inline">
                  {formatMonthLabel(selectedMonth)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => downloadMonthlyCsv(selectedMonth, monthlyBills)}
                className="flex items-center gap-1.5 rounded-lg border border-[#15803D]/30 bg-[#F0FDF4] px-3 py-1.5 text-xs font-bold text-[#15803D] hover:bg-[#15803D] hover:text-white cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download CSV
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-[#F0FDF4] p-3 ring-1 ring-[#15803D]/20">
                <div className="text-[11px] font-bold uppercase text-[#166534]">Monthly Total</div>
                <div className="mt-1 text-2xl font-black text-[#15803D]">
                  {formatINR(monthlyStats.total)}
                </div>
                <div className="text-[11px] text-[#15803D]/80">{monthlyStats.count} bills</div>
              </div>
              <div className="rounded-xl bg-[#FDF2F2] p-3 ring-1 ring-[#8B1E1E]/15">
                <div className="text-[11px] font-bold uppercase text-[#8B1E1E]">Store Revenue</div>
                <div className="mt-1 text-2xl font-black text-[#8B1E1E]">
                  {formatINR(monthlyStats.store)}
                </div>
                <div className="text-[11px] text-slate-500">மளிகை விற்பனை</div>
              </div>
              <div className="rounded-xl bg-[#FFFBEB] p-3 ring-1 ring-[#D97706]/25">
                <div className="text-[11px] font-bold uppercase text-[#92400E]">Grinding Revenue</div>
                <div className="mt-1 text-2xl font-black text-[#B45309]">
                  {formatINR(monthlyStats.mill)}
                </div>
                <div className="text-[11px] text-[#B45309]/80">அரவை கூலி</div>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] p-3 ring-1 ring-[#E7E2D9]">
                <div className="text-[11px] font-bold uppercase text-slate-500">Payments</div>
                <div className="mt-1 space-y-0.5 text-xs font-bold text-[#1E293B]">
                  <div>Cash: {formatINR(monthlyStats.cash)}</div>
                  <div>UPI: {formatINR(monthlyStats.upi)}</div>
                  <div className="text-[#B45309]">Credit: {formatINR(monthlyStats.credit)}</div>
                </div>
              </div>
            </div>

            {/* Day-by-Day Bar Chart */}
            <div className="mt-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  Day-by-Day Revenue Chart / தினசரி வரைபடம்
                </h3>
                <div className="flex items-center gap-3 text-[11px] font-bold">
                  <span className="flex items-center gap-1 text-[#8B1E1E]">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#8B1E1E]" /> Store
                  </span>
                  <span className="flex items-center gap-1 text-[#D97706]">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" /> Mill Grinding
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto pb-2">
                <div className="flex h-48 min-w-[600px] items-end gap-1 rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] px-3 pb-2 pt-4">
                  {monthlyDailyRows.map((row) => {
                    const totalPct = row.total > 0 ? Math.max(4, (row.total / maxDayTotal) * 100) : 0;
                    const millShare = row.total > 0 ? (row.mill / row.total) * 100 : 0;
                    const storeShare = 100 - millShare;
                    return (
                      <button
                        key={row.dateKey}
                        type="button"
                        onClick={() => {
                          setSelectedDate(row.dateKey);
                          setSubTab('daily');
                        }}
                        title={`${formatDisplayDate(row.dateKey)}: ${formatINR(row.total)} (Store ${formatINR(row.store)}, Mill ${formatINR(row.mill)}, ${row.count} bills)`}
                        className="group flex h-full flex-1 flex-col items-center justify-end gap-1 cursor-pointer"
                      >
                        <div className="flex h-full w-full flex-col justify-end">
                          {row.total > 0 ? (
                            <div
                              className="flex w-full flex-col overflow-hidden rounded-t-md shadow-xs transition group-hover:opacity-85"
                              style={{ height: `${totalPct}%` }}
                            >
                              <div
                                className="w-full bg-[#D97706]"
                                style={{ height: `${millShare}%` }}
                              />
                              <div
                                className="w-full bg-[#8B1E1E]"
                                style={{ height: `${storeShare}%` }}
                              />
                            </div>
                          ) : (
                            <div className="h-[2px] w-full bg-[#E7E2D9]" />
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 group-hover:text-[#8B1E1E]">
                          {row.day}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Day-by-Day Table */}
          <section className="overflow-hidden rounded-2xl border border-[#E7E2D9] bg-white shadow-sm">
            <div className="border-b border-[#E7E2D9] bg-[#FAF8F5] px-4 py-3 text-sm font-extrabold text-[#1E293B]">
              Day-by-Day Sales Table — {formatMonthLabel(selectedMonth)}
            </div>
            <div className="max-h-[420px] overflow-x-auto overflow-y-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead className="sticky top-0 bg-white text-[11px] font-extrabold uppercase tracking-wide text-slate-500 shadow-[0_1px_0_#E7E2D9]">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-3 py-2.5 text-center">Bills</th>
                    <th className="px-3 py-2.5 text-right">Store Sales (₹)</th>
                    <th className="px-3 py-2.5 text-right">Mill Grinding (₹)</th>
                    <th className="px-4 py-2.5 text-right">Day Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE3]">
                  {monthlyDailyRows
                    .filter((r) => r.count > 0)
                    .map((row) => (
                      <tr
                        key={row.dateKey}
                        onClick={() => {
                          setSelectedDate(row.dateKey);
                          setSubTab('daily');
                        }}
                        className="cursor-pointer transition hover:bg-[#FAF8F5]"
                      >
                        <td className="px-4 py-2 font-bold text-[#1E293B]">
                          {formatDisplayDate(row.dateKey)}
                        </td>
                        <td className="px-3 py-2 text-center font-semibold text-slate-600">
                          {row.count}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-[#8B1E1E]">
                          {formatINR(row.store)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-[#B45309]">
                          {formatINR(row.mill)}
                        </td>
                        <td className="px-4 py-2 text-right font-black text-[#15803D]">
                          {formatINR(row.total)}
                        </td>
                      </tr>
                    ))}
                  {monthlyBills.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                        No bills found for {formatMonthLabel(selectedMonth)}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* PENDING CREDIT (பற்று / பாக்கி) VIEW */}
      {subTab === 'credit' && (
        <div className="space-y-4">
          {/* Summary Banner + Customer Chips */}
          <section className="rounded-2xl border-2 border-[#D97706]/30 bg-[#FFFBEB] p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wide text-[#92400E]">
                  Total Pending Credit / மொத்த பற்று பாக்கி
                </div>
                <div className="mt-1 text-3xl font-black text-[#B45309]">
                  {formatINR(pendingCreditSummary.totalPending)}
                </div>
                <div className="text-xs font-semibold text-[#92400E]/80">
                  {pendingCreditSummary.sorted.length} unpaid{' '}
                  {pendingCreditSummary.sorted.length === 1 ? 'bill' : 'bills'} across{' '}
                  {pendingCreditSummary.customers.length}{' '}
                  {pendingCreditSummary.customers.length === 1 ? 'customer' : 'customers'}
                </div>
              </div>

              {creditCustomerFilter && (
                <button
                  type="button"
                  onClick={() => setCreditCustomerFilter(null)}
                  className="rounded-xl border border-[#D97706]/40 bg-white px-3 py-1.5 text-xs font-bold text-[#92400E] hover:bg-amber-100 cursor-pointer"
                >
                  Show All Customers
                </button>
              )}
            </div>

            {pendingCreditSummary.customers.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {pendingCreditSummary.customers.map((c) => {
                  const active = creditCustomerFilter === c.key;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCreditCustomerFilter(active ? null : c.key)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'border-[#B45309] bg-[#B45309] text-white shadow-xs'
                          : 'border-[#FCD34D] bg-white text-[#92400E] hover:bg-[#FEF3C7]'
                      }`}
                    >
                      <span>{c.label}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${
                          active ? 'bg-white/20 text-white' : 'bg-[#FFFBEB] text-[#B45309]'
                        }`}
                      >
                        {formatINR(c.total)} ({c.count})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Pending Credit Bills Table */}
          <section className="overflow-hidden rounded-2xl border border-[#E7E2D9] bg-white shadow-sm">
            <div className="border-b border-[#E7E2D9] bg-[#FAF8F5] px-4 py-3 text-sm font-extrabold text-[#1E293B]">
              Unpaid Credit Bills / நிலுவை பற்று பில்கள்
            </div>

            {filteredCreditBills.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm font-semibold text-[#15803D]">
                ✓ No pending credit bills! / எந்த பற்று பாக்கியும் இல்லை!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead className="bg-[#FAF8F5] text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Date & Token</th>
                      <th className="px-3 py-2.5">Customer / Summary</th>
                      <th className="px-3 py-2.5 text-right">Amount (₹)</th>
                      <th className="px-4 py-2.5 text-center">Mark Paid / Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1ECE3]">
                    {filteredCreditBills.map((bill) => (
                      <tr
                        key={bill.id}
                        onClick={() => bill.id !== undefined && setActiveBillId(bill.id)}
                        className="cursor-pointer transition hover:bg-[#FFFBEB]/50"
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex rounded-lg bg-[#FFFBEB] px-2 py-0.5 text-xs font-black text-[#B45309] ring-1 ring-[#FCD34D]">
                              #{bill.tokenNumber}
                            </span>
                            <span className="text-xs font-semibold text-slate-600">
                              {formatDisplayDate(bill.dateKey)}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            {formatDisplayTime(bill.createdAt)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-[#1E293B]">
                            {bill.customerName || bill.customerPhone || 'Walk-in (No name)'}
                            {bill.customerName && bill.customerPhone && (
                              <span className="ml-1.5 text-xs font-semibold text-slate-500">
                                ({bill.customerPhone})
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            {bill.kitSummary || `${bill.items.length} items`}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-black text-[#B45309]">
                          {formatINR(bill.grandTotal)}
                        </td>
                        <td
                          className="px-4 py-2.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-center gap-1.5">
                            {bill.id !== undefined && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void onUpdatePaymentMode(bill.id!, 'cash')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#166534] cursor-pointer"
                                  title="Mark paid as Cash"
                                >
                                  <Banknote className="h-3.5 w-3.5" />
                                  Cash
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void onUpdatePaymentMode(bill.id!, 'upi')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-700 cursor-pointer"
                                  title="Mark paid as UPI / GPay"
                                >
                                  <Smartphone className="h-3.5 w-3.5" />
                                  UPI
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => onWhatsAppBill(bill)}
                              title="Send bill reminder on WhatsApp"
                              className="inline-flex items-center justify-center rounded-lg border border-[#15803D]/30 bg-[#F0FDF4] p-1.5 text-[#15803D] hover:bg-[#15803D] hover:text-white cursor-pointer"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setBillPendingDelete(bill)}
                              title={`Delete Token #${bill.tokenNumber} (password required)`}
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Bill Detail Modal */}
      {activeBill && (
        <BillDetailModal
          bill={activeBill}
          onClose={() => setActiveBillId(null)}
          onPrint={(b) => onPrintBill(b)}
          onWhatsApp={(b) => onWhatsAppBill(b)}
          onUpdatePaymentMode={async (id, mode) => {
            await onUpdatePaymentMode(id, mode);
          }}
          onDuplicateToBilling={(b) => {
            setActiveBillId(null);
            onDuplicateToBilling(b);
          }}
          onRequestDelete={(b) => {
            setBillPendingDelete(b);
          }}
        />
      )}

      {/* Password-Protected Delete Confirmation Modal */}
      {billPendingDelete && (
        <DeletePasswordModal
          bill={billPendingDelete}
          adminPin={adminPin}
          onCancel={() => setBillPendingDelete(null)}
          onConfirmDelete={async (id) => {
            await onDeleteBill(id);
            setBillPendingDelete(null);
            if (activeBillId === id) setActiveBillId(null);
          }}
        />
      )}

      {/* Restore Modal */}
      {showRestoreModal && (
        <RestoreModal
          adminPin={adminPin}
          onClose={() => setShowRestoreModal(false)}
          onConfirmRestore={onRestore}
        />
      )}
    </div>
  );
});
