import { memo } from 'react';
import { Plus, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import type { BillItem } from '../db/database';
import { formatINR } from '../utils/format';

interface DeletedItemsTrayProps {
  items: BillItem[];
  onRestoreItem: (id: string) => void;
  onRestoreAll: () => void;
  onClearList: () => void;
}

export const DeletedItemsTray = memo(function DeletedItemsTray({
  items,
  onRestoreItem,
  onRestoreAll,
  onClearList,
}: DeletedItemsTrayProps) {
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Deleted items tray"
      className="mt-3 overflow-hidden rounded-2xl border border-[#FCD34D] bg-[#FFFBEB]/80 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FCD34D]/60 bg-[#FEF3C7]/70 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Undo2 className="h-4 w-4 text-[#B45309]" />
          <div className="leading-tight">
            <h3 className="text-xs font-extrabold text-[#92400E]">
              Deleted Items / நீக்கப்பட்ட பொருட்கள் ({items.length})
            </h3>
            <p className="text-[10px] font-medium text-[#B45309]/90">
              Tap + Add to put any item back into the Current Bill
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {items.length > 1 && (
            <button
              type="button"
              onClick={onRestoreAll}
              className="flex items-center gap-1 rounded-lg bg-[#15803D] px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-[#166534] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Add All</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClearList}
            title="Clear deleted items list"
            className="flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2 py-1 text-[11px] font-bold text-red-600 transition hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <ul className="max-h-56 divide-y divide-[#FDE68A]/70 overflow-y-auto bg-white/80">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs transition hover:bg-[#FFFBEB]"
          >
            <div className="min-w-0 leading-snug">
              <div className="truncate font-bold text-[#1E293B]">
                {item.nameTa && item.nameTa !== item.nameEn ? (
                  <>
                    <span>{item.nameTa}</span>
                    <span className="ml-1 font-medium text-slate-500">/ {item.nameEn}</span>
                  </>
                ) : (
                  <span>{item.nameEn || item.nameTa}</span>
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                <span className="font-semibold text-slate-600">{item.qtyLabel}</span>
                <span>•</span>
                <span className="font-extrabold text-[#15803D]">{formatINR(item.amount)}</span>
                {item.kitTag && (
                  <span className="rounded bg-[#FAF8F5] px-1.5 py-0.2 text-[10px] font-semibold text-slate-500 ring-1 ring-[#E7E2D9]">
                    {item.kitTag}
                  </span>
                )}
                {item.category === 'mill' && (
                  <span className="rounded bg-[#FFFBEB] px-1.5 py-0.2 text-[10px] font-bold text-[#B45309] ring-1 ring-[#FCD34D]">
                    Mill
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onRestoreItem(item.id)}
              className="flex shrink-0 items-center gap-1 rounded-xl bg-[#15803D] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#166534] min-h-[34px] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[3]" />
              <span>Add</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
});
