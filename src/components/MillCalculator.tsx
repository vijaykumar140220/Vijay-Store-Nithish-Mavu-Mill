import { memo, useEffect, useState } from 'react';
import { Cog, Plus, X } from 'lucide-react';
import {
  MILL_RATES,
  MILL_WEIGHT_PRESETS,
  type MillRateOption,
  type MillSubItem,
} from '../data/catalog';
import { formatINR } from '../utils/format';

interface MillCalculatorProps {
  millRates: MillRateOption[];
  onAddGrinding: (option: MillRateOption, weightKg: number, subItem?: MillSubItem) => void;
}

interface PendingGrinding {
  option: MillRateOption;
  subItem?: MillSubItem;
  weightKg: number;
  amount: number;
}

export const MillCalculator = memo(function MillCalculator({
  millRates,
  onAddGrinding,
}: MillCalculatorProps) {
  const [selectedId, setSelectedId] = useState<MillRateOption['id']>('mavu');
  const [selectedSubId, setSelectedSubId] = useState<string>('arisi');
  const [weightInput, setWeightInput] = useState<string>('1');
  const [pending, setPending] = useState<PendingGrinding | null>(null);

  const selected = millRates.find((r) => r.id === selectedId) ?? millRates[0] ?? MILL_RATES[0];
  const subItems = selected.subItems ?? [];
  const activeSub =
    subItems.find((s) => s.id === selectedSubId) ?? subItems[0] ?? undefined;

  const parsedWeight = Number(weightInput);
  const validWeight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0;
  const calculatedAmount = Math.round(validWeight * selected.ratePerKg * 100) / 100;

  const handleSelectOption = (option: MillRateOption) => {
    setSelectedId(option.id);
    if (option.subItems && option.subItems.length > 0) {
      setSelectedSubId(option.subItems[0].id);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (validWeight <= 0) return;
    setPending({
      option: selected,
      subItem: activeSub,
      weightKg: Math.round(validWeight * 100) / 100,
      amount: calculatedAmount,
    });
  };

  const handleConfirmAdd = () => {
    if (!pending) return;
    onAddGrinding(pending.option, pending.weightKg, pending.subItem);
    setPending(null);
    setWeightInput('1');
  };

  useEffect(() => {
    if (!pending) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPending(null);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onAddGrinding(pending.option, pending.weightKg, pending.subItem);
        setPending(null);
        setWeightInput('1');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pending, onAddGrinding]);

  const pendingNameTa = pending ? (pending.subItem?.nameTa ?? pending.option.nameTa) : '';
  const pendingNameEn = pending ? (pending.subItem?.nameEn ?? pending.option.nameEn) : '';

  return (
    <section className="rounded-2xl border-2 border-[#D97706]/35 bg-[#FFFBEB] p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D97706] text-white shadow-xs">
            <Cog className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#92400E] sm:text-base">
              Nithish Mavu Mill Grinding <span className="text-[#B45309]">/ அரவை கூலி</span>
            </h2>
            <p className="text-[11px] font-medium text-[#B45309]/90">
              Select grinding type, enter weight (kg), press Enter to add
            </p>
          </div>
        </div>
      </div>

      {/* 4 Fixed Rate Buttons (2×2 on mobile, 4-col on tablet/desktop/TV) */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {millRates.map((option) => {
          const isActive = option.id === selectedId;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => handleSelectOption(option)}
              className={`flex flex-col items-start rounded-xl border-2 px-2.5 py-2.5 text-left transition min-h-[44px] cursor-pointer ${isActive
                  ? 'border-[#D97706] bg-[#D97706] text-white shadow-sm'
                  : 'border-[#FDE68A] bg-white text-[#1E293B] hover:border-[#D97706]/60'
                }`}
            >
              <span className="text-xs font-extrabold leading-tight">
                {option.id === 'mavu' ? 'மாவு' : option.nameTa}
              </span>
              <span
                className={`text-[10px] font-semibold leading-tight mt-0.5 ${isActive ? 'text-amber-100' : 'text-slate-500'
                  }`}
              >
                {option.nameEn}
              </span>
              <span
                className={`mt-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-black ${isActive ? 'bg-white/20 text-white' : 'bg-[#FFFBEB] text-[#B45309]'
                  }`}
              >
                ₹{option.ratePerKg} / kg
              </span>
            </button>
          );
        })}
      </div>

      {/* Mavu Sub-Item Selector (shown for ₹20 and ₹25 flour categories) */}
      {subItems.length > 0 && (
        <div className="mt-3 rounded-xl border border-[#FCD34D] bg-white/80 p-2.5">
          <div className="mb-1.5 text-[11px] font-extrabold text-[#92400E]">
            Select Flour Type / மாவு வகை (₹{selected.ratePerKg}/kg):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {subItems.map((sub) => {
              const active = activeSub?.id === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubId(sub.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition min-h-[36px] cursor-pointer ${active
                      ? 'border-[#92400E] bg-[#92400E] text-white shadow-xs'
                      : 'border-[#FCD34D] bg-white text-[#92400E] hover:bg-[#FEF3C7]'
                    }`}
                >
                  {sub.nameTa}
                  <span
                    className={`ml-1 text-[10px] font-semibold ${active ? 'text-amber-100' : 'text-slate-500'
                      }`}
                  >
                    / {sub.nameEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Weight Chips + Form */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-bold text-[#92400E]">Weight:</span>
        {MILL_WEIGHT_PRESETS.map((kg) => {
          const isMatch = validWeight === kg;
          return (
            <button
              key={kg}
              type="button"
              onClick={() => setWeightInput(String(kg))}
              className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition cursor-pointer ${isMatch
                  ? 'border-[#B45309] bg-[#B45309] text-white'
                  : 'border-[#FCD34D] bg-white text-[#92400E] hover:bg-[#FEF3C7]'
                }`}
            >
              {kg} kg
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-3 flex flex-wrap items-end gap-2.5">
        <div className="flex-1 min-w-[120px]">
          <label className="mb-1 block text-[11px] font-bold text-[#92400E]">
            Weight (kg) / எடை (கிலோ)
          </label>
          <div className="relative">
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              placeholder="e.g. 2.5"
              className="w-full rounded-xl border-2 border-[#FCD34D] bg-white px-3 py-2.5 pr-10 text-base font-extrabold text-[#1E293B] focus:border-[#D97706] focus:outline-none focus:ring-2 focus:ring-[#D97706]/20"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
              kg
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end justify-center rounded-xl border border-[#FCD34D] bg-white px-3.5 py-2 min-w-[115px]">
          <span className="text-[10px] font-semibold text-slate-500">
            {validWeight} × ₹{selected.ratePerKg}
          </span>
          <span className="text-xl font-black leading-tight text-[#B45309]">
            {formatINR(calculatedAmount)}
          </span>
        </div>

        <button
          type="submit"
          disabled={validWeight <= 0}
          className="flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#B45309] min-h-[48px] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[3]" />
          <span>Add / சேர்</span>
        </button>
      </form>

      {/* Confirmation Modal */}
      {pending && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[1px]"
          onClick={() => setPending(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mill-confirm-title"
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#D97706] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                  <Cog className="h-4 w-4" />
                </div>
                <div className="leading-tight">
                  <h3 id="mill-confirm-title" className="text-sm font-extrabold">
                    Add Grinding Charge?
                  </h3>
                  <p className="text-[11px] font-semibold text-amber-100">
                    அரவை கூலி சேர்க்கவா?
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPending(null)}
                aria-label="Close confirmation"
                className="rounded-lg p-1 text-white/80 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-3.5 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-extrabold text-[#92400E]">{pendingNameTa}</div>
                    <div className="text-xs font-semibold text-[#B45309]/85">
                      {pendingNameEn}
                    </div>
                  </div>
                  <span className="rounded-lg bg-white px-2 py-1 text-xs font-extrabold text-[#B45309] ring-1 ring-[#FCD34D]">
                    ₹{pending.option.ratePerKg} / kg
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-[#FCD34D]/70 pt-2 text-xs font-bold text-[#92400E]">
                  <span>Weight / எடை: {pending.weightKg} kg</span>
                  <span>
                    {pending.weightKg} × ₹{pending.option.ratePerKg}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center justify-between border-t border-[#FCD34D]/70 pt-2">
                  <span className="text-xs font-extrabold uppercase text-[#92400E]">
                    Amount / தொகை
                  </span>
                  <span className="text-2xl font-black text-[#B45309]">
                    {formatINR(pending.amount)}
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
                  onClick={() => setPending(null)}
                  className="flex flex-col items-center justify-center rounded-xl border border-[#E7E2D9] bg-white px-4 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <span>Cancel</span>
                  <span className="text-[10px] font-semibold text-slate-500">வேண்டாம்</span>
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAdd}
                  className="flex flex-col items-center justify-center rounded-xl bg-[#D97706] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#B45309] cursor-pointer"
                >
                  <span>Yes, Add</span>
                  <span className="text-[10px] font-semibold text-amber-100">ஆம், சேர்</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
});
