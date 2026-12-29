import { memo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Flame, PackagePlus, Settings2, X } from 'lucide-react';
import { computeKitTotals, type MasalaKit } from '../data/catalog';
import { formatINR } from '../utils/format';

interface KitButtonsProps {
  kits: MasalaKit[];
  chilliRate: number;
  activeKitTag: string | null;
  onAddKit: (kit: MasalaKit) => void;
  onRemoveKit: () => void;
  onEditPrices: () => void;
}

export const KitButtons = memo(function KitButtons({
  kits,
  chilliRate,
  activeKitTag,
  onAddKit,
  onRemoveKit,
  onEditPrices,
}: KitButtonsProps) {
  const [previewKitId, setPreviewKitId] = useState<string | null>(null);
  const previewKit = kits.find((k) => k.id === previewKitId) ?? null;

  return (
    <section className="rounded-2xl border border-[#E7E2D9] bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDF2F2] text-[#8B1E1E]">
            <PackagePlus className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#1E293B] sm:text-base">
              Chilli Masala Kits <span className="font-bold text-[#8B1E1E]">/ மிளகாய் மசாலா கிட்</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Click to load or switch kit (replaces previous kit) • Dynamic Chilli Rate:{' '}
              <strong className="text-[#8B1E1E]">₹{chilliRate}/kg</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onEditPrices}
          title="Permanently edit default kit, spice, and mill prices (password required)"
          className="flex items-center gap-1.5 rounded-xl border border-[#8B1E1E]/25 bg-[#FDF2F2] px-3 py-1.5 text-xs font-extrabold text-[#8B1E1E] transition hover:bg-[#8B1E1E] hover:text-white cursor-pointer"
        >
          <Settings2 className="h-3.5 w-3.5" />
          <span>Edit Prices</span>
        </button>
      </div>

      {/* 3 Big Preset Buttons */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {kits.map((kit) => {
          const totals = computeKitTotals(kit, chilliRate);
          const chilliPrice = Math.round(kit.chilliWeightKg * chilliRate);
          const isPreviewing = previewKitId === kit.id;
          const isSelected = activeKitTag === kit.titleEn;

          return (
            <div key={kit.id} className="flex flex-col">
              <button
                type="button"
                onClick={() => onAddKit(kit)}
                aria-pressed={isSelected}
                className={`group relative flex flex-col items-start rounded-xl border-2 p-3.5 text-left text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 cursor-pointer ${
                  isSelected
                    ? 'border-[#FBBF24] bg-gradient-to-br from-[#8B1E1E] to-[#5B1010] ring-3 ring-[#FBBF24]/50 shadow-md'
                    : 'border-[#8B1E1E]/20 bg-gradient-to-br from-[#8B1E1E] to-[#6D1515] hover:border-[#8B1E1E]'
                }`}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <div>
                    <span className="block text-lg font-extrabold leading-tight tracking-tight">
                      {kit.titleEn}
                    </span>
                    <span className="block text-xs font-semibold text-[#FDE68A]">
                      {kit.titleTa}
                    </span>
                  </div>
                  {isSelected ? (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-[#15803D] px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                      <Check className="h-3 w-3 stroke-[3]" />
                      Selected
                    </span>
                  ) : (
                    <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-white/90">
                      {kit.shortcut}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex w-full items-baseline justify-between gap-2">
                  <span className="text-2xl font-black tracking-tight text-white">
                    {formatINR(totals.grandTotal)}
                  </span>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                    14 Items
                  </span>
                </div>

                <div className="mt-2 flex w-full flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-white/15 pt-1.5 text-[11px] text-white/90">
                  <span className="flex items-center gap-1 font-semibold text-[#FDE68A]">
                    <Flame className="h-3 w-3" />
                    {kit.chilliWeightKg}kg: ₹{chilliPrice}
                  </span>
                  <span className="opacity-75">•</span>
                  <span>Mill: ₹{totals.millTotal}</span>
                </div>
              </button>

              <div className="mt-1 flex items-center justify-center gap-1">
                <button
                  type="button"
                  onClick={() => setPreviewKitId(isPreviewing ? null : kit.id)}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-[#FAF8F5] hover:text-[#8B1E1E] cursor-pointer"
                >
                  {isPreviewing ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      Hide 14 items
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      View 14 items
                    </>
                  )}
                </button>
                {isSelected && (
                  <button
                    type="button"
                    onClick={onRemoveKit}
                    title={`Remove ${kit.titleEn} from current bill`}
                    className="flex items-center gap-0.5 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-bold text-red-700 transition hover:bg-red-100 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Collapsible 14-item Breakdown Preview */}
      {previewKit && (
        <div className="mt-3 rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] p-3">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-[#8B1E1E]">
              {previewKit.titleEn} / {previewKit.titleTa} — 14 Items Breakdown
            </h3>
            <button
              type="button"
              onClick={() => onAddKit(previewKit)}
              className="rounded-lg bg-[#8B1E1E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#6D1515] cursor-pointer"
            >
              + Add to Bill
            </button>
          </div>
          <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
            {previewKit.items.map((item, idx) => {
              const price = item.isDynamicChilli
                ? Math.round((item.chilliWeightKg ?? 0) * chilliRate)
                : item.price;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between border-b border-[#E7E2D9]/70 py-1 text-xs"
                >
                  <span className="truncate pr-2 text-[#1E293B]">
                    <span className="mr-1 font-semibold text-slate-400">{idx + 1}.</span>
                    <span className="font-semibold">{item.nameTa}</span>
                    <span className="text-slate-500"> / {item.nameEn}</span>
                    <span className="ml-1 text-[11px] text-slate-500">({item.qtyLabel})</span>
                  </span>
                  <span
                    className={`shrink-0 font-bold ${
                      item.category === 'mill'
                        ? 'text-[#B45309]'
                        : item.isDynamicChilli
                          ? 'text-[#8B1E1E]'
                          : 'text-[#1E293B]'
                    }`}
                  >
                    ₹{price}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
});
