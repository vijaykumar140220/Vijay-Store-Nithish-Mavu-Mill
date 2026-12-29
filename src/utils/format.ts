import { PAYMENT_MODE_LABELS, SHOP_INFO } from '../data/catalog';
import type { Bill } from '../db/database';

export function formatINR(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  const isWhole = Math.abs(num - Math.round(num)) < 0.005;
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatAmountPlain(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  const isWhole = Math.abs(num - Math.round(num)) < 0.005;
  return isWhole ? String(Math.round(num)) : num.toFixed(2);
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatDisplayDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDisplayTime(isoString: string): string {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate();
}

export function buildWhatsAppMessage(bill: Pick<
  Bill,
  'tokenNumber' | 'dateKey' | 'createdAt' | 'items' | 'storeTotal' | 'millTotal' | 'grandTotal' | 'paymentMode' | 'customerName'
>): string {
  const pay = PAYMENT_MODE_LABELS[bill.paymentMode];
  const lines: string[] = [];
  lines.push(`*${SHOP_INFO.nameEn}*`);
  lines.push(`${SHOP_INFO.nameTa}`);
  lines.push(`${SHOP_INFO.address}`);
  lines.push(`Ph: ${SHOP_INFO.phone}`);
  lines.push(`━━━━━━━━━━━━━━━━━━━━`);
  lines.push(`*Token #${bill.tokenNumber}*  |  ${formatDisplayDate(bill.dateKey)} ${formatDisplayTime(bill.createdAt)}`);
  if (bill.customerName?.trim()) {
    lines.push(`Customer: ${bill.customerName.trim()}`);
  }
  lines.push(`━━━━━━━━━━━━━━━━━━━━`);

  bill.items.forEach((item, idx) => {
    const label = item.nameTa && item.nameTa !== item.nameEn
      ? `${item.nameTa} / ${item.nameEn}`
      : item.nameEn || item.nameTa;
    lines.push(`${idx + 1}. ${label} (${item.qtyLabel}) - ₹${formatAmountPlain(item.amount)}`);
  });

  lines.push(`━━━━━━━━━━━━━━━━━━━━`);
  if (bill.storeTotal > 0 && bill.millTotal > 0) {
    lines.push(`Store / மளிகை: ₹${formatAmountPlain(bill.storeTotal)}`);
    lines.push(`Mill / அரவை கூலி: ₹${formatAmountPlain(bill.millTotal)}`);
  }
  lines.push(`*TOTAL / மொத்தம்: ₹${formatAmountPlain(bill.grandTotal)}*`);
  lines.push(`Payment / பணம்: ${pay.en} (${pay.ta})`);
  lines.push(`━━━━━━━━━━━━━━━━━━━━`);
  lines.push(`நன்றி! மீண்டும் வருக! 🙏`);
  lines.push(`Thank you! Visit again!`);

  return lines.join('\n');
}

export function openWhatsAppShare(
  bill: Pick<
    Bill,
    'tokenNumber' | 'dateKey' | 'createdAt' | 'items' | 'storeTotal' | 'millTotal' | 'grandTotal' | 'paymentMode' | 'customerName' | 'customerPhone'
  >,
): boolean {
  const text = encodeURIComponent(buildWhatsAppMessage(bill));
  const rawDigits = (bill.customerPhone ?? '').replace(/\D/g, '');
  let waUrl = `https://wa.me/?text=${text}`;
  if (rawDigits.length === 10) {
    waUrl = `https://wa.me/91${rawDigits}?text=${text}`;
  } else if (rawDigits.length > 10) {
    waUrl = `https://wa.me/${rawDigits}?text=${text}`;
  }
  const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
  return win !== null;
}

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadBillsCsv(filename: string, bills: Bill[]): void {
  const headers = [
    'Date',
    'Time',
    'Token #',
    'Customer Name',
    'Customer Phone',
    'Kit / Summary',
    'Items Count',
    'Items Detail (Tamil / English)',
    'Store Sales (₹)',
    'Mill Grinding (₹)',
    'Grand Total (₹)',
    'Payment Mode',
    'Red Chilli Rate (₹/kg)',
  ];

  const rows = bills
    .slice()
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((b) => {
      const detail = b.items
        .map((it) => `${it.nameTa || it.nameEn} (${it.qtyLabel}): ₹${formatAmountPlain(it.amount)}`)
        .join(' | ');
      const pay = PAYMENT_MODE_LABELS[b.paymentMode];
      return [
        b.dateKey,
        formatDisplayTime(b.createdAt),
        `#${b.tokenNumber}`,
        b.customerName ?? '',
        b.customerPhone ?? '',
        b.kitSummary ?? '',
        b.items.length,
        detail,
        formatAmountPlain(b.storeTotal),
        formatAmountPlain(b.millTotal),
        formatAmountPlain(b.grandTotal),
        `${pay.en} (${pay.ta})`,
        b.chilliRateUsed,
      ].map(escapeCsvCell);
    });

  const storeSum = bills.reduce((acc, b) => acc + b.storeTotal, 0);
  const millSum = bills.reduce((acc, b) => acc + b.millTotal, 0);
  const grandSum = bills.reduce((acc, b) => acc + b.grandTotal, 0);
  const cashSum = bills.filter((b) => b.paymentMode === 'cash').reduce((acc, b) => acc + b.grandTotal, 0);
  const upiSum = bills.filter((b) => b.paymentMode === 'upi').reduce((acc, b) => acc + b.grandTotal, 0);
  const creditSum = bills.filter((b) => b.paymentMode === 'credit').reduce((acc, b) => acc + b.grandTotal, 0);

  rows.push(
    [
      'TOTAL',
      '',
      `${bills.length} Bills`,
      '',
      '',
      '',
      '',
      `Cash: ₹${formatAmountPlain(cashSum)} | UPI: ₹${formatAmountPlain(upiSum)} | Credit: ₹${formatAmountPlain(creditSum)}`,
      formatAmountPlain(storeSum),
      formatAmountPlain(millSum),
      formatAmountPlain(grandSum),
      '',
      '',
    ].map(escapeCsvCell),
  );

  // UTF-8 BOM ensures Excel opens Tamil Unicode text properly
  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function downloadDailyCsv(dateKey: string, bills: Bill[]): void {
  downloadBillsCsv(`vijay-store-daily-${dateKey}.csv`, bills);
}

export function downloadMonthlyCsv(monthKey: string, bills: Bill[]): void {
  downloadBillsCsv(`vijay-store-sales-${monthKey}.csv`, bills);
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildDailyEmailSummary(dateKey: string, bills: Bill[]): string {
  const storeSum = bills.reduce((acc, b) => acc + b.storeTotal, 0);
  const millSum = bills.reduce((acc, b) => acc + b.millTotal, 0);
  const grandSum = bills.reduce((acc, b) => acc + b.grandTotal, 0);
  const cashSum = bills.filter((b) => b.paymentMode === 'cash').reduce((acc, b) => acc + b.grandTotal, 0);
  const upiSum = bills.filter((b) => b.paymentMode === 'upi').reduce((acc, b) => acc + b.grandTotal, 0);
  const creditSum = bills.filter((b) => b.paymentMode === 'credit').reduce((acc, b) => acc + b.grandTotal, 0);

  const lines: string[] = [
    `${SHOP_INFO.nameEn}`,
    `${SHOP_INFO.nameTa}`,
    `${SHOP_INFO.address} | Ph: ${SHOP_INFO.phone}`,
    `Email / Drive: ${SHOP_INFO.email}`,
    `----------------------------------------`,
    `Daily Sales Summary — ${formatDisplayDate(dateKey)}`,
    `Total Bills: ${bills.length}`,
    `Store Sales / மளிகை: ₹${formatAmountPlain(storeSum)}`,
    `Mill Grinding / அரவை: ₹${formatAmountPlain(millSum)}`,
    `GRAND TOTAL / மொத்தம்: ₹${formatAmountPlain(grandSum)}`,
    `----------------------------------------`,
    `Cash / ரொக்கம்: ₹${formatAmountPlain(cashSum)}`,
    `UPI / GPay: ₹${formatAmountPlain(upiSum)}`,
    `Credit / பற்று: ₹${formatAmountPlain(creditSum)}`,
    `----------------------------------------`,
  ];

  bills
    .slice()
    .sort((a, b) => a.tokenNumber - b.tokenNumber)
    .forEach((b) => {
      const cust = b.customerName ? ` | ${b.customerName}` : '';
      lines.push(
        `#${b.tokenNumber} (${formatDisplayTime(b.createdAt)}) — ${b.kitSummary || `${b.items.length} items`}${cust} — ₹${formatAmountPlain(b.grandTotal)} [${PAYMENT_MODE_LABELS[b.paymentMode].en}]`,
      );
    });

  lines.push(`----------------------------------------`);
  lines.push(`Note: Attach the downloaded vijay-store-backup-${dateKey}.json file to store in Google Drive.`);

  return lines.join('\n');
}

export function openGmailSalesSummary(dateKey: string, bills: Bill[]): void {
  const grandSum = bills.reduce((acc, b) => acc + b.grandTotal, 0);
  const subject = encodeURIComponent(
    `${SHOP_INFO.nameEn} — Sales Report ${dateKey} (₹${formatAmountPlain(grandSum)})`,
  );
  const body = encodeURIComponent(buildDailyEmailSummary(dateKey, bills));
  window.location.href = `mailto:${SHOP_INFO.email}?subject=${subject}&body=${body}`;
}

export async function shareBackupFile(
  jsonText: string,
  filename: string,
): Promise<'shared' | 'unsupported' | 'cancelled'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported';
  }
  try {
    const file = new File([jsonText], filename, { type: 'application/json' });
    const shareData: ShareData = {
      title: `${SHOP_INFO.nameEn} Backup (${filename})`,
      text: `POS Backup file for ${SHOP_INFO.email} — save to Google Drive or email.`,
      files: [file],
    };
    if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) {
      return 'unsupported';
    }
    await navigator.share(shareData);
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'unsupported';
  }
}
