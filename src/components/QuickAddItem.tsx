import { memo, useEffect, useRef, useState } from 'react';
import { Flame, Plus, ShoppingBasket, X } from 'lucide-react';
import {
  QUICK_EXTRAS,
  type ChilliPowderOption,
  type ItemCategory,
  type QuickExtraItem,
} from '../data/catalog';
import { formatINR } from '../utils/format';

interface QuickAddItemProps {
  chilliPowderOptions: ChilliPowderOption[];
  onAddChilliPowder: (option: ChilliPowderOption) => void;
  onAddCustom: (item: {
    nameEn: string;
    nameTa: string;
    qtyLabel: string;
    amount: number;
    category: ItemCategory;
  }) => void;
  onAddQuickExtra: (extra: QuickExtraItem) => void;
}

export const QuickAddItem = memo(function QuickAddItem({
  chilliPowderOptions,
  onAddChilliPowder,
  onAddCustom,
  onAddQuickExtra,
}: QuickAddItemProps) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState('1');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ItemCategory>('store');
  const [pendingPowder, setPendingPowder] = useState<ChilliPowderOption | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!pendingPowder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPendingPowder(null);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onAddChilliPowder(pendingPowder);
        setPendingPowder(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingPowder, onAddChilliPowder]);

  const handleConfirmPowder = () => {
    if (!pendingPowder) return;
    onAddChilliPowder(pendingPowder);
    setPendingPowder(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const numAmount = Number(amount);
    if (!trimmedName || !Number.isFinite(numAmount) || numAmount < 0 || amount === '') return;

    onAddCustom({
      nameEn: trimmedName,
      nameTa: trimmedName,
      qtyLabel: qty.trim() || '1',
      amount: Math.round(numAmount * 100) / 100,
      category,
    });
    setName('');
    setQty('1');
    setAmount('');
    nameRef.current?.focus();
  };

  return (
    <section className="rounded-2xl border border-[#E7E2D9] bg-white p-4 shadow-sm">
      {/* Ready Chilli Masala Powder (250g / 1/2 kg / 1 kg) */}
      <div className="mb-4 rounded-xl border border-[#8B1E1E]/20 bg-[#FDF2F2]/70 p-3">
        <div className="mb-2 flex items-center gap-2">
          <Flame className="h-4 w-4 text-[#8B1E1E]" />
          <div className="leading-tight">
            <h3 className="text-xs font-extrabold text-[#8B1E1E] sm:text-sm">
              Chilli Masala Powder <span className="text-[#6D1515]">/ மிளகாய் மசாலா தூள்</span>
            </h3>
            <p className="text-[11px] text-slate-600">Tap to add ready packet to bill</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {chilliPowderOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPendingPowder(opt)}
              className="flex flex-col items-start rounded-xl border-2 border-[#8B1E1E]/20 bg-white px-2 py-2 sm:px-3 text-left transition hover:-translate-y-0.5 hover:border-[#8B1E1E] hover:bg-[#8B1E1E] hover:text-white active:translate-y-0 min-h-[44px] cursor-pointer group"
            >
              <span className="text-xs sm:text-sm font-black leading-tight text-[#8B1E1E] group-hover:text-white">
                {opt.qtyLabel}
              </span>
              <span className="mt-0.5 text-[9px] sm:text-[10px] font-semibold text-slate-500 group-hover:text-[#FDE68A]">
                மிளகாய் தூள்
              </span>
              <span className="mt-1 text-sm sm:text-base font-black text-[#15803D] group-hover:text-white">
                {formatINR(opt.price)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDF2F2] text-[#8B1E1E]">
          <ShoppingBasket className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-[#1E293B] sm:text-base">
            Add Custom / Extra Item <span className="font-bold text-[#8B1E1E]">/ கூடுதல் பொருள்</span>
          </h2>
          <p className="text-[11px] text-slate-500">
            Quick spice tap or type any item and press Enter
          </p>
        </div>
      </div>

      {/* Quick Extra Chips */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {QUICK_EXTRAS.map((extra) => (
          <button
            key={extra.id}
            type="button"
            onClick={() => onAddQuickExtra(extra)}
            className="flex items-center gap-1 rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-semibold text-[#1E293B] transition hover:border-[#8B1E1E]/40 hover:bg-[#FDF2F2] cursor-pointer"
          >
            <span className="font-bold text-[#8B1E1E]">+</span>
            <span>{extra.nameTa}</span>
            <span className="text-slate-500">/ {extra.nameEn}</span>
            <span className="ml-0.5 rounded bg-white px-1 py-0.2 text-[10px] font-bold text-[#15803D]">
              ₹{extra.price}
            </span>
          </button>
        ))}
      </div>

      {/* Inline Custom Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-12 gap-2">
        <div className="col-span-12 sm:col-span-5">
          <input
            ref={nameRef}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Item name (Tamil / English)"
            className="min-h-[42px] w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] px-3 py-2 text-sm font-semibold text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E1E]/15"
          />
        </div>
        <div className="col-span-6 sm:col-span-2">
          <input
            type="text"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="Qty"
            className="min-h-[42px] w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] px-2.5 py-2 text-sm font-semibold text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E1E]/15"
          />
        </div>
        <div className="col-span-6 sm:col-span-2">
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="₹ Price"
            className="min-h-[42px] w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] px-2.5 py-2 text-sm font-bold text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E1E]/15"
          />
        </div>
        <div className="col-span-12 flex gap-2 sm:col-span-3 sm:gap-1.5">
          <button
            type="button"
            onClick={() => setCategory((c) => (c === 'store' ? 'mill' : 'store'))}
            title="Toggle Store vs Mill revenue category"
            className={`min-h-[42px] shrink-0 rounded-xl border px-3 sm:px-2 text-xs sm:text-[11px] font-bold transition cursor-pointer ${
              category === 'mill'
                ? 'border-[#D97706] bg-[#FFFBEB] text-[#B45309]'
                : 'border-[#8B1E1E]/30 bg-[#FDF2F2] text-[#8B1E1E]'
            }`}
          >
            {category === 'mill' ? 'Mill / அரவை' : 'Store'}
          </button>
          <button
            type="submit"
            disabled={!name.trim() || amount === ''}
            className="flex min-h-[42px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#8B1E1E] px-3 py-2 text-sm sm:text-xs font-extrabold text-white transition hover:bg-[#6D1515] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>Add / சேர்</span>
          </button>
        </div>
      </form>

      {/* Confirmation Modal for Chilli Masala Powder */}
      {pendingPowder && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[1px]"
          onClick={() => setPendingPowder(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="powder-confirm-title"
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#8B1E1E] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                  <Flame className="h-4 w-4 text-[#FDE68A]" />
                </div>
                <div className="leading-tight">
                  <h3 id="powder-confirm-title" className="text-sm font-extrabold">
                    Add Chilli Masala Powder?
                  </h3>
                  <p className="text-[11px] font-semibold text-[#FDE68A]">
                    மிளகாய் மசாலா தூள் சேர்க்கவா?
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingPowder(null)}
                aria-label="Close confirmation"
                className="rounded-lg p-1 text-white/80 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div className="rounded-xl border border-[#8B1E1E]/20 bg-[#FDF2F2] p-3.5 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-extrabold text-[#8B1E1E]">{pendingPowder.nameTa}</div>
                    <div className="text-xs font-semibold text-slate-600">
                      {pendingPowder.nameEn}
                    </div>
                  </div>
                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-[#8B1E1E] ring-1 ring-[#8B1E1E]/20">
                    {pendingPowder.qtyLabel}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-[#8B1E1E]/15 pt-2">
                  <span className="text-xs font-extrabold uppercase text-[#166534]">
                    Amount / தொகை
                  </span>
                  <span className="text-2xl font-black text-[#15803D]">
                    {formatINR(pendingPowder.price)}
                  </span>
                </div>
              </div>

              <p className="text-center text-[11px] text-slate-400">
                Press <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">Enter</kbd> to confirm or{' '}
                <kbd className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono text-[10px] ring-1 ring-[#E7E2D9]">Esc</kbd> to cancel
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPendingPowder(null)}
                  className="flex min-h-[44px] flex-col items-center justify-center rounded-xl border border-[#E7E2D9] bg-white px-4 py-2 text-sm font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <span>Cancel</span>
                  <span className="text-[10px] font-semibold text-slate-500">வேண்டாம்</span>
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPowder}
                  className="flex min-h-[44px] flex-col items-center justify-center rounded-xl bg-[#8B1E1E] px-4 py-2 text-sm font-extrabold text-white shadow-sm hover:bg-[#6D1515] cursor-pointer"
                >
                  <span>Yes, Add</span>
                  <span className="text-[10px] font-semibold text-[#FDE68A]">ஆம், சேர்</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
});
