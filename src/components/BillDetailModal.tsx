import { useEffect } from 'react';
import {
  Banknote,
  Copy,
  MessageCircle,
  Printer,
  Smartphone,
  Trash2,
  WalletCards,
  X,
} from 'lucide-react';
import { PAYMENT_MODE_LABELS, type PaymentMode } from '../data/catalog';
import type { Bill } from '../db/database';
import { formatDisplayDate, formatDisplayTime, formatINR } from '../utils/format';

interface BillDetailModalProps {
  bill: Bill;
  onClose: () => void;
  onPrint: (bill: Bill) => void;
  onWhatsApp: (bill: Bill) => void;
  onUpdatePaymentMode: (billId: number, mode: PaymentMode) => void;
  onDuplicateToBilling: (bill: Bill) => void;
  onRequestDelete: (bill: Bill) => void;
}

const PAY_MODES: { id: PaymentMode; icon: typeof Banknote }[] = [
  { id: 'cash', icon: Banknote },
  { id: 'upi', icon: Smartphone },
  { id: 'credit', icon: WalletCards },
];

export function BillDetailModal({
  bill,
  onClose,
  onPrint,
  onWhatsApp,
  onUpdatePaymentMode,
  onDuplicateToBilling,
  onRequestDelete,
}: BillDetailModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#8B1E1E] px-4 py-3 text-white">
          <div>
            <h3 className="text-base font-extrabold">
              Token #{bill.tokenNumber}{' '}
              <span className="ml-1 text-xs font-semibold text-[#FDE68A]">
                • {formatDisplayDate(bill.dateKey)} {formatDisplayTime(bill.createdAt)}
              </span>
            </h3>
            {(bill.customerName || bill.customerPhone) && (
              <p className="text-xs text-white/85">
                {bill.customerName} {bill.customerPhone ? `(${bill.customerPhone})` : ''}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Itemized List */}
          <div className="overflow-hidden rounded-xl border border-[#E7E2D9]">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-[#FAF8F5] text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="w-8 px-2 py-2 text-center">#</th>
                  <th className="px-2 py-2 text-left">Item</th>
                  <th className="px-2 py-2 text-right">Qty</th>
                  <th className="px-2 py-2 text-right">Amt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1ECE3]">
                {bill.items.map((item, i) => (
                  <tr key={item.id} className={item.category === 'mill' ? 'bg-[#FFFBEB]' : ''}>
                    <td className="px-2 py-1.5 text-center text-xs text-slate-400">{i + 1}</td>
                    <td className="px-2 py-1.5">
                      <span className="font-semibold text-[#1E293B]">
                        {item.nameTa || item.nameEn}
                      </span>
                      {item.nameTa && item.nameEn && item.nameTa !== item.nameEn && (
                        <span className="ml-1 text-xs text-slate-500">/ {item.nameEn}</span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-right text-xs text-slate-600">{item.qtyLabel}</td>
                    <td className="px-2 py-1.5 text-right font-bold text-[#1E293B]">
                      {formatINR(item.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="mt-3 rounded-xl bg-[#F0FDF4] p-3 ring-1 ring-[#15803D]/20">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Store Sales / மளிகை: {formatINR(bill.storeTotal)}</span>
              <span className="text-[#B45309]">Mill / அரவை: {formatINR(bill.millTotal)}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between border-t border-[#15803D]/20 pt-1.5">
              <span className="text-sm font-extrabold text-[#166534]">Grand Total / மொத்தம்</span>
              <span className="text-2xl font-black text-[#15803D]">
                {formatINR(bill.grandTotal)}
              </span>
            </div>
          </div>

          {/* Update Payment Mode */}
          {bill.id !== undefined && (
            <div className="mt-3">
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Payment Mode (click to update if Credit paid)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {PAY_MODES.map(({ id, icon: Icon }) => {
                  const active = bill.paymentMode === id;
                  const lbl = PAYMENT_MODE_LABELS[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdatePaymentMode(bill.id!, id)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold transition cursor-pointer ${
                        active
                          ? id === 'credit'
                            ? 'border-[#D97706] bg-[#FFFBEB] text-[#B45309]'
                            : 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                          : 'border-[#E7E2D9] bg-[#FAF8F5] text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{lbl.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="grid grid-cols-2 gap-2 border-t border-[#E7E2D9] bg-[#FAF8F5] p-3 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => onPrint(bill)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#8B1E1E] px-3 py-2 text-xs font-bold text-white hover:bg-[#6D1515] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button
            type="button"
            onClick={() => onWhatsApp(bill)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3 py-2 text-xs font-bold text-white hover:bg-[#166534] cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => onDuplicateToBilling(bill)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E7E2D9] bg-white px-3 py-2 text-xs font-bold text-[#1E293B] hover:bg-slate-50 cursor-pointer"
          >
            <Copy className="h-4 w-4" />
            Reuse
          </button>
          {bill.id !== undefined && (
            <button
              type="button"
              onClick={() => onRequestDelete(bill)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
