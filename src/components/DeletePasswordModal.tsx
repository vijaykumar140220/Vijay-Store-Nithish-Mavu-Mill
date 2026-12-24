import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Lock, Trash2, X } from 'lucide-react';
import { ADMIN_DELETE_PASSWORD } from '../data/catalog';
import type { Bill } from '../db/database';
import { formatDisplayDate, formatDisplayTime, formatINR } from '../utils/format';

interface DeletePasswordModalProps {
  bill: Bill;
  onCancel: () => void;
  onConfirmDelete: (billId: number) => Promise<void>;
}

export function DeletePasswordModal({
  bill,
  onCancel,
  onConfirmDelete,
}: DeletePasswordModalProps) {
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bill.id === undefined) return;
    if (password.trim() !== ADMIN_DELETE_PASSWORD) {
      setError('Incorrect password! Bill was not deleted. / தவறான கடவுச்சொல்!');
      inputRef.current?.select();
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onConfirmDelete(bill.id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-3 backdrop-blur-[1px]"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-pwd-title"
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-red-700 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
              <Lock className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <h3 id="delete-pwd-title" className="text-sm font-extrabold">
                Delete Bill — Password Required
              </h3>
              <p className="text-[11px] text-red-100">பில் நீக்க கடவுச்சொல் தேவை</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="rounded-lg p-1 text-white/80 hover:bg-white/15 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="space-y-3 p-4">
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs">
            <div className="flex items-center justify-between font-extrabold text-red-800">
              <span>Token #{bill.tokenNumber}</span>
              <span className="text-sm">{formatINR(bill.grandTotal)}</span>
            </div>
            <div className="mt-0.5 text-red-700/80">
              {formatDisplayDate(bill.dateKey)} {formatDisplayTime(bill.createdAt)} •{' '}
              {bill.kitSummary || `${bill.items.length} items`}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#1E293B]">
              Enter Admin Password / கடவுச்சொல்
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                type={showPwd ? 'text' : 'password'}
                inputMode="numeric"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter password to delete"
                className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] py-2.5 pl-3 pr-10 text-sm font-bold tracking-wider text-[#1E293B] focus:border-red-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-600/20"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {error && (
              <p className="mt-1.5 text-xs font-bold text-red-600">{error}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-[#E7E2D9] bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel / வேண்டாம்
            </button>
            <button
              type="submit"
              disabled={!password.trim() || busy}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-red-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{busy ? 'Deleting...' : 'Delete / நீக்கு'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
