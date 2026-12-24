import { memo, useRef, useState } from 'react';
import { Plus, ShoppingBasket } from 'lucide-react';
import { QUICK_EXTRAS, type ItemCategory, type QuickExtraItem } from '../data/catalog';

interface QuickAddItemProps {
  onAddCustom: (item: {
    nameEn: string;
    nameTa: string;
    qtyLabel: string;
    amount: number;
    category: ItemCategory;
  }) => void;
  onAddQuickExtra: (extra: QuickExtraItem) => void;
}

export const QuickAddItem = memo(function QuickAddItem({ onAddCustom, onAddQuickExtra }: QuickAddItemProps) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState('1');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ItemCategory>('store');
  const nameRef = useRef<HTMLInputElement>(null);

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
            className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] px-3 py-2 text-sm font-semibold text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E1E]/15"
          />
        </div>
        <div className="col-span-4 sm:col-span-2">
          <input
            type="text"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="Qty"
            className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] px-2.5 py-2 text-sm font-semibold text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E1E]/15"
          />
        </div>
        <div className="col-span-4 sm:col-span-2">
          <input
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="₹ Price"
            className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] px-2.5 py-2 text-sm font-bold text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E1E]/15"
          />
        </div>
        <div className="col-span-4 flex gap-1.5 sm:col-span-3">
          <button
            type="button"
            onClick={() => setCategory((c) => (c === 'store' ? 'mill' : 'store'))}
            title="Toggle Store vs Mill revenue category"
            className={`shrink-0 rounded-xl border px-2 text-[11px] font-bold transition cursor-pointer ${
              category === 'mill'
                ? 'border-[#D97706] bg-[#FFFBEB] text-[#B45309]'
                : 'border-[#8B1E1E]/30 bg-[#FDF2F2] text-[#8B1E1E]'
            }`}
          >
            {category === 'mill' ? 'Mill' : 'Store'}
          </button>
          <button
            type="submit"
            disabled={!name.trim() || amount === ''}
            className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#8B1E1E] px-2.5 py-2 text-xs font-extrabold text-white transition hover:bg-[#6D1515] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>Add</span>
          </button>
        </div>
      </form>
    </section>
  );
});
