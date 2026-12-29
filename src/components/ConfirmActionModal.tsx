import { useEffect } from 'react';
import { CheckCircle2, MessageCircle, Printer, X } from 'lucide-react';
import { PAYMENT_MODE_LABELS, type PaymentMode } from '../data/catalog';
import { formatINR } from '../utils/format';

export type ConfirmActionType = 'print' | 'whatsapp' | 'save';

interface ConfirmActionModalProps {
  action: ConfirmActionType;
  isAlreadySaved: boolean;
  tokenNumber: number;
  itemsCount: number;
  storeTotal: number;
  millTotal: number;
  grandTotal: number;
  paymentMode: PaymentMode;
  customerName: string;
  customerPhone: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmActionModal({
  action,
  isAlreadySaved,
  tokenNumber,
  itemsCount,
  storeTotal,
  millTotal,
  grandTotal,
  paymentMode,
  customerName,
  customerPhone,
  onCancel,
  onConfirm,
}: ConfirmActionModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel, onConfirm]);

  const pay = PAYMENT_MODE_LABELS[paymentMode];

  const config =
    action === 'print'
      ? {
          headerBg: 'bg-[#8B1E1E]',
          confirmBg: 'bg-[#8B1E1E] hover:bg-[#6D1515]',
          Icon: Printer,
          titleEn: 'Print 80mm Bill?',
          titleTa: '80mm பில் அச்சிடவா?',
          desc: 'This bill will be saved, sent to the 80mm thermal printer, and cleared for the next customer.',
          confirmEn: 'Yes, Print',
          confirmTa: 'ஆம், அச்சிடு',
        }
      : action === 'whatsapp'
        ? {
            headerBg: 'bg-[#15803D]',
            confirmBg: 'bg-[#15803D] hover:bg-[#166534]',
            Icon: MessageCircle,
            titleEn: 'Send Bill on WhatsApp?',
            titleTa: 'வாட்ஸ்அப்பில் பில் அனுப்பவா?',
            desc: customerPhone.trim()
              ? `Will save the bill and open WhatsApp for ${customerPhone.trim()}.`
              : 'No phone number entered — WhatsApp will open so you can choose a contact.',
            confirmEn: 'Yes, Send WhatsApp',
            confirmTa: 'ஆம், அனுப்பு',
          }
        : isAlreadySaved
          ? {
              headerBg: 'bg-[#15803D]',
              confirmBg: 'bg-[#15803D] hover:bg-[#166534]',
              Icon: CheckCircle2,
              titleEn: 'Start New Bill?',
              titleTa: 'புதிய பில் தொடங்கவா?',
              desc: `Token #${tokenNumber} is already saved. Clear the table and move to the next token?`,
              confirmEn: 'Yes, New Bill',
              confirmTa: 'ஆம், புதிய பில்',
            }
          : {
              headerBg: 'bg-[#15803D]',
              confirmBg: 'bg-[#15803D] hover:bg-[#166534]',
              Icon: CheckCircle2,
              titleEn: 'Save & Start New Bill?',
              titleTa: 'சேமித்து புதிய பில் தொடங்கவா?',
              desc: `This will save Token #${tokenNumber} to offline sales records and open a fresh bill.`,
              confirmEn: 'Yes, Save & New',
              confirmTa: 'ஆம், சேமி',
            };

  const ActionIcon = config.Icon;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[1px]"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between ${config.headerBg} px-4 py-3 text-white`}>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
              <ActionIcon className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <h3 id="confirm-modal-title" className="text-base font-extrabold">
                {config.titleEn}
              </h3>
              <p className="text-xs font-semibold text-white/90">{config.titleTa}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-3 p-4">
          <p className="text-xs font-medium text-slate-600">{config.desc}</p>

          {/* Bill Summary Card */}
          <div className="rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] p-3.5 text-sm">
            <div className="flex items-center justify-between border-b border-[#E7E2D9] pb-2">
              <span className="inline-flex rounded-lg bg-[#8B1E1E] px-2 py-0.5 text-xs font-black text-white">
                Token #{tokenNumber}
              </span>
              <span className="text-xs font-bold text-slate-600">
                {itemsCount} {itemsCount === 1 ? 'item' : 'items'} • {pay.en} ({pay.ta})
              </span>
            </div>

            {(customerName.trim() || customerPhone.trim()) && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-xs text-slate-700">
                {customerName.trim() && (
                  <span>
                    <strong>Customer:</strong> {customerName.trim()}
                  </span>
                )}
                {customerPhone.trim() && (
                  <span className="font-bold text-[#15803D]">Ph: {customerPhone.trim()}</span>
                )}
              </div>
            )}

            <div className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Store / மளிகை: {formatINR(storeTotal)}</span>
              <span className="text-[#B45309]">Mill / அரவை: {formatINR(millTotal)}</span>
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-[#E7E2D9] pt-2">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#166534]">
                Grand Total / மொத்தம்
              </span>
              <span className="text-2xl font-black text-[#15803D]">
                {formatINR(grandTotal)}
              </span>
            </div>
          </div>

          <p className="text-center text-[11px] text-slate-400">
            Press <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">Enter</kbd> to confirm or{' '}
            <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">Esc</kbd> to cancel
          </p>
        </div>

        {/* Footer Buttons */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-[#E7E2D9] bg-[#FAF8F5] px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex flex-col items-center justify-center rounded-xl border border-[#E7E2D9] bg-white px-4 py-2.5 text-sm font-extrabold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
          >
            <span>Cancel</span>
            <span className="text-[10px] font-semibold text-slate-500">வேண்டாம்</span>
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex flex-col items-center justify-center rounded-xl ${config.confirmBg} px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition cursor-pointer`}
          >
            <span>{config.confirmEn}</span>
            <span className="text-[10px] font-semibold text-white/90">{config.confirmTa}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
