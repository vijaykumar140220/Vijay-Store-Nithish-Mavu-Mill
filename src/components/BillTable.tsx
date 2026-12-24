import { Cog, Flame, Minus, Plus, ReceiptText, Trash2 } from 'lucide-react';
import {
  ASAFOETIDA_OPTIONS,
  CHILLI_RATE_OPTIONS,
  type AsafoetidaOption,
} from '../data/catalog';
import type { BillItem } from '../db/database';
import { formatINR } from '../utils/format';
import { canStepDown, parseQuantity } from '../utils/quantity';

interface BillTableProps {
  items: BillItem[];
  tokenNumber: number;
  storeTotal: number;
  millTotal: number;
  grandTotal: number;
  chilliRate: number;
  onUpdateQty: (id: string, qtyLabel: string) => void;
  onStepQty: (id: string, direction: 1 | -1) => void;
  onUpdateAmount: (id: string, amount: number) => void;
  onSelectChilliRate: (id: string, ratePerKg: number) => void;
  onSelectAsafoetida: (id: string, option: AsafoetidaOption) => void;
  onToggleCategory: (id: string) => void;
  onDeleteItem: (id: string) => void;
}

export function BillTable({
  items,
  tokenNumber,
  storeTotal,
  millTotal,
  grandTotal,
  chilliRate,
  onUpdateQty,
  onStepQty,
  onUpdateAmount,
  onSelectChilliRate,
  onSelectAsafoetida,
  onToggleCategory,
  onDeleteItem,
}: BillTableProps) {
  return (
    <div className="flex flex-col rounded-t-2xl border border-b-0 border-[#E7E2D9] bg-white">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E2D9] bg-[#FAF8F5] px-4 py-3 rounded-t-2xl">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 items-center justify-center rounded-lg bg-[#8B1E1E] px-2.5 text-sm font-black text-white shadow-xs">
            Token #{tokenNumber}
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-[#1E293B]">
              Current Bill <span className="text-[#8B1E1E]">/ தற்போதைய பில்</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              {items.length} {items.length === 1 ? 'item' : 'items'} • Use −/+ or type qty (e.g. 1 kg) to auto-update ₹
            </p>
          </div>
        </div>

        {/* Store / Mill Split Pills */}
        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            <span className="rounded-lg bg-[#FDF2F2] px-2 py-1 text-[#8B1E1E] ring-1 ring-[#8B1E1E]/15">
              Store: {formatINR(storeTotal)}
            </span>
            <span className="rounded-lg bg-[#FFFBEB] px-2 py-1 text-[#B45309] ring-1 ring-[#D97706]/25">
              Mill: {formatINR(millTotal)}
            </span>
          </div>
        )}
      </div>

      {/* Table Body */}
      {items.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center px-6 py-12 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF8F5] text-[#8B1E1E]/40 ring-1 ring-[#E7E2D9]">
            <ReceiptText className="h-7 w-7" />
          </div>
          <p className="text-sm font-bold text-[#1E293B]">Bill is empty / பில் காலியாக உள்ளது</p>
          <p className="mt-1 max-w-xs text-xs text-slate-500">
            Click a Chilli Masala Kit (1/2 kg, 1 kg, 2 kg), add Nithish Mavu Mill grinding, or enter a custom item.
          </p>
        </div>
      ) : (
        <div className="max-h-[420px] overflow-x-auto overflow-y-auto">
          <table className="w-full min-w-[510px] border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 bg-white text-[11px] font-extrabold uppercase tracking-wide text-slate-500 shadow-[0_1px_0_#E7E2D9]">
              <tr>
                <th className="w-9 px-3 py-2.5 text-center">#</th>
                <th className="px-2 py-2.5">Item (தமிழ் / English)</th>
                <th className="w-36 px-2 py-2.5 text-center">Qty / அளவு</th>
                <th className="w-28 px-2 py-2.5 text-right">Amount (₹)</th>
                <th className="w-10 px-2 py-2.5 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE3]">
              {items.map((item, idx) => {
                const isMill = item.category === 'mill';
                return (
                  <tr
                    key={item.id}
                    className={`transition ${
                      isMill ? 'bg-[#FFFBEB]/60 hover:bg-[#FFFBEB]' : 'hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <td className="px-3 py-2 text-center text-xs font-bold text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="min-w-0 leading-snug">
                          <div className="font-bold text-[#1E293B]">
                            {item.nameTa && item.nameTa !== item.nameEn ? (
                              <>
                                <span>{item.nameTa}</span>
                                <span className="ml-1.5 text-xs font-medium text-slate-500">
                                  / {item.nameEn}
                                </span>
                              </>
                            ) : (
                              <span>{item.nameEn || item.nameTa}</span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onToggleCategory(item.id)}
                              title="Click to switch between Store and Mill revenue"
                              className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 text-[10px] font-bold cursor-pointer ${
                                isMill
                                  ? 'bg-[#D97706]/15 text-[#B45309]'
                                  : 'bg-slate-100 text-slate-500 hover:bg-[#FDF2F2] hover:text-[#8B1E1E]'
                              }`}
                            >
                              {isMill && <Cog className="h-2.5 w-2.5" />}
                              {isMill ? 'Mill / அரவை' : 'Store'}
                            </button>
                            {item.isDynamicChilli && (
                              <label className="inline-flex items-center gap-0.5 rounded border border-[#8B1E1E]/25 bg-[#FDF2F2] px-1 py-0.2 text-[10px] font-bold text-[#8B1E1E]">
                                <Flame className="h-2.5 w-2.5 shrink-0" />
                                <select
                                  value={
                                    (CHILLI_RATE_OPTIONS as readonly number[]).includes(
                                      item.chilliRatePerKg ?? chilliRate,
                                    )
                                      ? (item.chilliRatePerKg ?? chilliRate)
                                      : 'custom'
                                  }
                                  onChange={(e) => {
                                    const rate = Number(e.target.value);
                                    if (Number.isFinite(rate) && rate > 0) {
                                      onSelectChilliRate(item.id, rate);
                                    }
                                  }}
                                  aria-label="Select Red Chilli rate per kg"
                                  className="bg-transparent text-[10px] font-extrabold text-[#8B1E1E] focus:outline-none cursor-pointer"
                                >
                                  {CHILLI_RATE_OPTIONS.map((rate) => (
                                    <option key={rate} value={rate} className="text-[#1E293B]">
                                      ₹{rate}/kg
                                    </option>
                                  ))}
                                  {!(CHILLI_RATE_OPTIONS as readonly number[]).includes(
                                    item.chilliRatePerKg ?? chilliRate,
                                  ) && (
                                    <option value="custom" className="text-[#1E293B]">
                                      ₹{item.chilliRatePerKg ?? chilliRate}/kg
                                    </option>
                                  )}
                                </select>
                              </label>
                            )}
                            {item.isAsafoetida && (
                              <select
                                value={item.asafoetidaId ?? 'small'}
                                onChange={(e) => {
                                  const opt = ASAFOETIDA_OPTIONS.find(
                                    (o) => o.id === e.target.value,
                                  );
                                  if (opt) onSelectAsafoetida(item.id, opt);
                                }}
                                aria-label="Select Asafoetida (பெருங்காயம்) size"
                                className="rounded border border-[#D97706]/35 bg-[#FFFBEB] px-1.5 py-0.2 text-[10px] font-extrabold text-[#92400E] focus:border-[#D97706] focus:outline-none cursor-pointer"
                              >
                                {ASAFOETIDA_OPTIONS.map((opt) => (
                                  <option key={opt.id} value={opt.id} className="text-[#1E293B]">
                                    {opt.shortEn} / {opt.shortTa} — ₹{opt.price}
                                  </option>
                                ))}
                              </select>
                            )}
                            {item.kitTag && (
                              <span className="rounded bg-[#FAF8F5] px-1.5 py-0.2 text-[10px] font-semibold text-slate-500 ring-1 ring-[#E7E2D9]">
                                {item.kitTag}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onStepQty(item.id, -1)}
                          disabled={!canStepDown(item.qtyLabel, item.baseQtyLabel)}
                          title="Decrease quantity (auto-recalculates ₹)"
                          aria-label={`Decrease quantity for ${item.nameEn}`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] text-slate-700 transition hover:border-[#8B1E1E]/40 hover:bg-[#FDF2F2] hover:text-[#8B1E1E] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
                        </button>
                        <input
                          type="text"
                          value={item.qtyLabel}
                          onChange={(e) => onUpdateQty(item.id, e.target.value)}
                          aria-label={`Quantity for ${item.nameEn}`}
                          title="Type e.g. 1 kg, 250g, 2 pkt — price updates automatically"
                          className="w-[70px] min-w-0 flex-1 rounded-lg border border-transparent bg-[#FAF8F5] px-1.5 py-1 text-center text-xs font-bold text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E1E]/15"
                        />
                        <button
                          type="button"
                          onClick={() => onStepQty(item.id, 1)}
                          disabled={!parseQuantity(item.qtyLabel, parseQuantity(item.baseQtyLabel ?? '')?.unit)}
                          title="Increase quantity (auto-recalculates ₹)"
                          aria-label={`Increase quantity for ${item.nameEn}`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] text-slate-700 transition hover:border-[#15803D]/50 hover:bg-[#F0FDF4] hover:text-[#15803D] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                        </button>
                      </div>
                    </td>
                    <td className="px-2 py-2 text-right">
                      <div className="relative inline-flex w-full items-center justify-end">
                        <span className="pointer-events-none absolute left-2 text-xs font-bold text-slate-400">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={item.amount === 0 ? '' : item.amount}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const num = raw === '' ? 0 : Number(raw);
                            onUpdateAmount(item.id, Number.isFinite(num) && num >= 0 ? num : 0);
                          }}
                          aria-label={`Amount for ${item.nameEn}`}
                          className={`w-full rounded-lg border border-transparent py-1 pl-5 pr-2 text-right text-sm font-extrabold focus:border-[#8B1E1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E1E]/15 ${
                            isMill
                              ? 'bg-[#FEF3C7]/70 text-[#92400E]'
                              : 'bg-[#FAF8F5] text-[#1E293B]'
                          }`}
                        />
                      </div>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        title="Delete row"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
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

      {/* Grand Total Bar */}
      <div className="flex items-center justify-between border-t-2 border-[#15803D]/25 bg-[#F0FDF4] px-4 py-3">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wide text-[#166534]">
            Grand Total / மொத்த தொகை
          </div>
          {items.length > 0 && (
            <div className="text-[11px] font-semibold text-[#15803D]/80">
              Store {formatINR(storeTotal)} + Mill {formatINR(millTotal)}
            </div>
          )}
        </div>
        <div className="text-3xl font-black tracking-tight text-[#15803D]">
          {formatINR(grandTotal)}
        </div>
      </div>
    </div>
  );
}
