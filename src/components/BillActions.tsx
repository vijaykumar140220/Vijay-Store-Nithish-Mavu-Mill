import { memo } from 'react';
import {
  Banknote,
  CheckCircle2,
  MessageCircle,
  Phone,
  Printer,
  RotateCcw,
  Smartphone,
  User,
  WalletCards,
} from 'lucide-react';
import { PAYMENT_MODE_LABELS, type PaymentMode } from '../data/catalog';

interface BillActionsProps {
  hasItems: boolean;
  isSaved: boolean;
  paymentMode: PaymentMode;
  customerName: string;
  customerPhone: string;
  onPaymentModeChange: (mode: PaymentMode) => void;
  onCustomerNameChange: (val: string) => void;
  onCustomerPhoneChange: (val: string) => void;
  onSaveAndNew: () => void;
  onPrint: () => void;
  onWhatsApp: () => void;
  onClear: () => void;
}

const PAYMENT_OPTIONS: { id: PaymentMode; icon: typeof Banknote }[] = [
  { id: 'cash', icon: Banknote },
  { id: 'upi', icon: Smartphone },
  { id: 'credit', icon: WalletCards },
];

export const BillActions = memo(function BillActions({
  hasItems,
  isSaved,
  paymentMode,
  customerName,
  customerPhone,
  onPaymentModeChange,
  onCustomerNameChange,
  onCustomerPhoneChange,
  onSaveAndNew,
  onPrint,
  onWhatsApp,
  onClear,
}: BillActionsProps) {
  return (
    <div className="space-y-3 rounded-b-2xl border border-[#E7E2D9] bg-white p-4 shadow-sm">
      {/* Payment Mode */}
      <div>
        <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
          Payment Mode / பணம் செலுத்தும் முறை
        </div>
        <div className="grid grid-cols-3 gap-2">
          {PAYMENT_OPTIONS.map(({ id, icon: Icon }) => {
            const active = paymentMode === id;
            const labels = PAYMENT_MODE_LABELS[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => onPaymentModeChange(id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? id === 'credit'
                      ? 'border-[#D97706] bg-[#FFFBEB] text-[#B45309]'
                      : 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                    : 'border-[#E7E2D9] bg-[#FAF8F5] text-slate-600 hover:border-slate-300'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <div className="leading-tight text-left">
                  <div className="font-extrabold">{labels.en}</div>
                  <div className="text-[10px] font-semibold opacity-80">{labels.ta}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer Name & Phone */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="relative">
          <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={customerName}
            onChange={(e) => onCustomerNameChange(e.target.value)}
            placeholder="Customer name (optional)"
            className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] py-2 pl-9 pr-3 text-sm font-medium text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E1E]/15"
          />
        </div>
        <div className="relative">
          <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="tel"
            inputMode="numeric"
            value={customerPhone}
            onChange={(e) => onCustomerPhoneChange(e.target.value.replace(/[^\d+\s]/g, '').slice(0, 14))}
            placeholder="WhatsApp No. (10 digits)"
            className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] py-2 pl-9 pr-3 text-sm font-semibold text-[#1E293B] focus:border-[#15803D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/15"
          />
        </div>
      </div>

      {/* Primary Action Buttons */}
      <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
        <button
          type="button"
          onClick={onPrint}
          disabled={!hasItems}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#8B1E1E] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#6D1515] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          <span>Print 80mm Bill</span>
          <span className="hidden rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold sm:inline">
            Ctrl+P
          </span>
        </button>

        <button
          type="button"
          onClick={onWhatsApp}
          disabled={!hasItems}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Send Bill on WhatsApp</span>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onSaveAndNew}
          disabled={!hasItems}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#15803D] bg-[#F0FDF4] px-4 py-2.5 text-sm font-extrabold text-[#15803D] transition hover:bg-[#15803D] hover:text-white disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{isSaved ? 'New Bill / புதிய பில்' : 'Save & New Bill / சேமி'}</span>
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={!hasItems && !customerName && !customerPhone}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E7E2D9] bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Clear</span>
        </button>
      </div>

      {isSaved && (
        <p className="text-center text-xs font-bold text-[#15803D]">
          ✓ Bill saved to offline database. Print / WhatsApp again or click “New Bill”.
        </p>
      )}
    </div>
  );
});
