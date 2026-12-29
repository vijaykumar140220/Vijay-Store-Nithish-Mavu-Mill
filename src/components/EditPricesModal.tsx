import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Lock, RotateCcw, Save, Settings2, X } from 'lucide-react';
import {
  ASAFOETIDA_OPTIONS,
  CHILLI_POWDER_OPTIONS,
  CHILLI_RATE_OPTIONS,
  MASALA_KITS,
  MILL_RATES,
  SEEYAKAI_KITS,
  resolveCatalog,
  type MasalaKit,
  type SeeyakaiKit,
} from '../data/catalog';
import type { PriceOverrides } from '../db/database';

interface EditPricesModalProps {
  adminPin: string;
  currentOverrides: PriceOverrides | null;
  onClose: () => void;
  onSave: (overrides: PriceOverrides | null, newPin?: string) => Promise<void>;
}

type EditorTab = MasalaKit['id'] | SeeyakaiKit['id'] | 'mill';

export function EditPricesModal({
  adminPin,
  currentOverrides,
  onClose,
  onSave,
}: EditPricesModalProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [newAdminPin, setNewAdminPin] = useState(adminPin);
  const [showPwd, setShowPwd] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<EditorTab>('half');
  const [busy, setBusy] = useState(false);
  const pwdRef = useRef<HTMLInputElement>(null);

  const initial = resolveCatalog(currentOverrides);

  const [kitPrices, setKitPrices] = useState<Record<MasalaKit['id'], Record<string, string>>>(() => {
    const out: Record<MasalaKit['id'], Record<string, string>> = { half: {}, one: {}, two: {} };
    for (const kit of initial.kits) {
      for (const item of kit.items) {
        if (!item.isDynamicChilli) {
          out[kit.id][item.key] = String(item.price);
        }
      }
    }
    return out;
  });

  const [seeyakaiPrices, setSeeyakaiPrices] = useState<
    Record<SeeyakaiKit['id'], Record<string, string>>
  >(() => {
    const out: Record<SeeyakaiKit['id'], Record<string, string>> = {
      s250: {},
      s500: {},
      s1000: {},
    };
    for (const kit of initial.seeyakaiKits) {
      for (const item of kit.items) {
        out[kit.id][item.key] = String(item.price);
      }
    }
    return out;
  });

  const [chilliPowderPrices, setChilliPowderPrices] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const o of initial.chilliPowderOptions) out[o.id] = String(o.price);
    return out;
  });

  const [millPrices, setMillPrices] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const r of initial.millRates) out[r.id] = String(r.ratePerKg);
    return out;
  });

  const [asaPrices, setAsaPrices] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const o of initial.asafoetidaOptions) out[o.id] = String(o.price);
    return out;
  });

  const [chilliOpts, setChilliOpts] = useState<string[]>(() =>
    initial.chilliRateOptions.map((n) => String(n)),
  );

  useEffect(() => {
    if (!unlocked) pwdRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [unlocked, onClose]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim() !== adminPin) {
      setAuthError('Incorrect password! / தவறான கடவுச்சொல்!');
      pwdRef.current?.select();
      return;
    }
    setAuthError(null);
    setUnlocked(true);
  };

  const handleSave = async () => {
    setBusy(true);
    try {
      const next: PriceOverrides = {
        kits: { half: {}, one: {}, two: {} },
        seeyakaiKits: { s250: {}, s500: {}, s1000: {} },
        chilliPowder: {},
        millRates: {},
        asafoetida: {},
        chilliRateOptions: [],
      };

      for (const kit of MASALA_KITS) {
        const kitMap: Record<string, number> = {};
        for (const item of kit.items) {
          if (item.isDynamicChilli) continue;
          const num = Number(kitPrices[kit.id]?.[item.key]);
          kitMap[item.key] = Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : item.price;
        }
        next.kits![kit.id] = kitMap;
      }

      for (const kit of SEEYAKAI_KITS) {
        const kitMap: Record<string, number> = {};
        for (const item of kit.items) {
          const num = Number(seeyakaiPrices[kit.id]?.[item.key]);
          kitMap[item.key] = Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : item.price;
        }
        next.seeyakaiKits![kit.id] = kitMap;
      }

      for (const o of CHILLI_POWDER_OPTIONS) {
        const num = Number(chilliPowderPrices[o.id]);
        next.chilliPowder![o.id] =
          Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : o.price;
      }

      for (const r of MILL_RATES) {
        const num = Number(millPrices[r.id]);
        next.millRates![r.id] = Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : r.ratePerKg;
      }

      for (const o of ASAFOETIDA_OPTIONS) {
        const num = Number(asaPrices[o.id]);
        next.asafoetida![o.id] = Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : o.price;
      }

      const parsedChilli = chilliOpts
        .map((s) => Number(s))
        .filter((n) => Number.isFinite(n) && n > 0)
        .map((n) => Math.round(n));
      next.chilliRateOptions =
        parsedChilli.length > 0 ? Array.from(new Set(parsedChilli)).sort((a, b) => a - b) : [...CHILLI_RATE_OPTIONS];

      const trimmedPin = newAdminPin.trim();
      const pinToSave =
        trimmedPin.length >= 4 && trimmedPin !== adminPin ? trimmedPin : undefined;
      await onSave(next, pinToSave);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleResetDefaults = async () => {
    const ok = window.confirm('Reset ALL kit, mill, chilli, and asafoetida prices back to original defaults?');
    if (!ok) return;
    setBusy(true);
    try {
      await onSave(null);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const activeKit =
    tab !== 'mill' ? MASALA_KITS.find((k) => k.id === tab) ?? null : null;
  const activeSeeyakaiKit =
    tab !== 'mill' ? SEEYAKAI_KITS.find((k) => k.id === tab) ?? null : null;

  return (
    <div
      className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-3 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-prices-title"
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ${
          unlocked ? 'max-w-2xl' : 'max-w-sm'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#8B1E1E] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
              {unlocked ? <Settings2 className="h-4 w-4 text-[#FDE68A]" /> : <Lock className="h-4 w-4" />}
            </div>
            <div className="leading-tight">
              <h3 id="edit-prices-title" className="text-sm font-extrabold sm:text-base">
                {unlocked ? 'Edit Default Prices / விலை மாற்று' : 'Admin Password Required'}
              </h3>
              <p className="text-[11px] text-[#FDE68A]">
                {unlocked
                  ? 'Saved permanently offline & included in JSON backups'
                  : 'விலை மாற்ற கடவுச்சொல் தேவை'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Password Gate */}
        {!unlocked ? (
          <form onSubmit={handleUnlock} className="space-y-3 p-4">
            <p className="text-xs text-slate-600">
              Enter your admin password to permanently change default prices for kits, spices, mill grinding, and dropdown rates.
            </p>
            <div className="relative">
              <input
                ref={pwdRef}
                type={showPwd ? 'text' : 'password'}
                inputMode="numeric"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (authError) setAuthError(null);
                }}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] py-2.5 pl-3 pr-10 text-sm font-bold tracking-wider text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E1E]/15"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {authError && <p className="text-xs font-bold text-red-600">{authError}</p>}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#E7E2D9] bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel / வேண்டாம்
              </button>
              <button
                type="submit"
                disabled={!password.trim()}
                className="rounded-xl bg-[#8B1E1E] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#6D1515] disabled:opacity-50 cursor-pointer"
              >
                Unlock / திற
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-[#E7E2D9] bg-[#FAF8F5] px-4 py-2.5">
              {MASALA_KITS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setTab(k.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    tab === k.id
                      ? 'bg-[#8B1E1E] text-white shadow-xs'
                      : 'bg-white text-slate-700 ring-1 ring-[#E7E2D9] hover:text-[#8B1E1E]'
                  }`}
                >
                  {k.titleEn}
                </button>
              ))}
              {SEEYAKAI_KITS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setTab(k.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    tab === k.id
                      ? 'bg-[#15803D] text-white shadow-xs'
                      : 'bg-white text-slate-700 ring-1 ring-[#15803D]/25 hover:text-[#15803D]'
                  }`}
                >
                  {k.titleEn.replace(' Kit', '')}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTab('mill')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  tab === 'mill'
                    ? 'bg-[#D97706] text-white shadow-xs'
                    : 'bg-white text-slate-700 ring-1 ring-[#E7E2D9] hover:text-[#B45309]'
                }`}
              >
                Mill & Dropdowns
              </button>
            </div>

            {/* Editable Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {activeSeeyakaiKit ? (
                <div className="space-y-2">
                  <div className="mb-2 text-xs font-bold text-slate-500">
                    Edit default prices for <strong>{activeSeeyakaiKit.titleEn} / {activeSeeyakaiKit.titleTa}</strong> (18 herbal items).
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeSeeyakaiKit.items.map((item, idx) => (
                      <div
                        key={item.key}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                          item.category === 'mill'
                            ? 'border-[#FCD34D] bg-[#FFFBEB]'
                            : 'border-[#15803D]/20 bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-bold text-[#1E293B]">
                            {idx + 1}. {item.nameTa}
                          </div>
                          <div className="truncate text-[11px] text-slate-500">
                            {item.nameEn} ({item.qtyLabel})
                          </div>
                        </div>
                        <div className="relative flex w-24 shrink-0 items-center">
                          <span className="pointer-events-none absolute left-2 font-bold text-slate-400">
                            ₹
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={seeyakaiPrices[activeSeeyakaiKit.id]?.[item.key] ?? ''}
                            onChange={(e) =>
                              setSeeyakaiPrices((prev) => ({
                                ...prev,
                                [activeSeeyakaiKit.id]: {
                                  ...prev[activeSeeyakaiKit.id],
                                  [item.key]: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] py-1.5 pl-5 pr-2 text-right text-sm font-extrabold text-[#1E293B] focus:border-[#15803D] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : activeKit ? (
                <div className="space-y-2">
                  <div className="mb-2 text-xs font-bold text-slate-500">
                    Edit default prices for <strong>{activeKit.titleEn} / {activeKit.titleTa}</strong>.
                    (Red chilli uses the 4-price dropdown in <em>Mill & Dropdowns</em>.)
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeKit.items.map((item, idx) => {
                      if (item.isDynamicChilli) {
                        return (
                          <div
                            key={item.key}
                            className="flex items-center justify-between rounded-xl border border-[#8B1E1E]/20 bg-[#FDF2F2] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 pr-2">
                              <div className="font-bold text-[#8B1E1E]">
                                {idx + 1}. {item.nameTa} / {item.nameEn}
                              </div>
                              <div className="text-[11px] text-[#8B1E1E]/75">{item.qtyLabel}</div>
                            </div>
                            <span className="shrink-0 rounded bg-white px-2 py-1 text-[10px] font-bold text-[#8B1E1E] ring-1 ring-[#8B1E1E]/20">
                              Dropdown
                            </span>
                          </div>
                        );
                      }
                      return (
                        <div
                          key={item.key}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                            item.category === 'mill'
                              ? 'border-[#FCD34D] bg-[#FFFBEB]'
                              : 'border-[#E7E2D9] bg-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-bold text-[#1E293B]">
                              {idx + 1}. {item.nameTa}
                            </div>
                            <div className="truncate text-[11px] text-slate-500">
                              {item.nameEn} ({item.qtyLabel})
                            </div>
                          </div>
                          <div className="relative flex w-24 shrink-0 items-center">
                            <span className="pointer-events-none absolute left-2 font-bold text-slate-400">
                              ₹
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={kitPrices[activeKit.id]?.[item.key] ?? ''}
                              onChange={(e) =>
                                setKitPrices((prev) => ({
                                  ...prev,
                                  [activeKit.id]: {
                                    ...prev[activeKit.id],
                                    [item.key]: e.target.value,
                                  },
                                }))
                              }
                              className="w-full rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] py-1.5 pl-5 pr-2 text-right text-sm font-extrabold text-[#1E293B] focus:border-[#8B1E1E] focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Ready Chilli Masala Powder Prices */}
                  <div>
                    <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[#8B1E1E]">
                      Chilli Masala Powder / மிளகாய் மசாலா தூள் (₹)
                    </h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {CHILLI_POWDER_OPTIONS.map((o) => (
                        <div
                          key={o.id}
                          className="rounded-xl border border-[#8B1E1E]/20 bg-[#FDF2F2] p-3"
                        >
                          <div className="text-xs font-extrabold text-[#8B1E1E]">{o.qtyLabel}</div>
                          <div className="text-[11px] text-slate-600">{o.nameTa}</div>
                          <div className="relative mt-2 flex items-center">
                            <span className="pointer-events-none absolute left-2.5 text-xs font-bold text-slate-400">
                              ₹
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={chilliPowderPrices[o.id] ?? ''}
                              onChange={(e) =>
                                setChilliPowderPrices((prev) => ({
                                  ...prev,
                                  [o.id]: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-[#8B1E1E]/25 bg-white py-1.5 pl-6 pr-2 text-right text-sm font-extrabold text-[#1E293B] focus:border-[#8B1E1E] focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mill Grinding Rates */}
                  <div>
                    <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[#B45309]">
                      Nithish Mavu Mill Grinding Rates / அரவை கூலி (₹ / kg)
                    </h4>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {MILL_RATES.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-3"
                        >
                          <div className="text-xs font-extrabold text-[#92400E]">{r.nameTa}</div>
                          <div className="text-[11px] text-[#B45309]/80">{r.nameEn}</div>
                          <div className="relative mt-2 flex items-center">
                            <span className="pointer-events-none absolute left-2.5 text-xs font-bold text-slate-400">
                              ₹
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={millPrices[r.id] ?? ''}
                              onChange={(e) =>
                                setMillPrices((prev) => ({ ...prev, [r.id]: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#FCD34D] bg-white py-1.5 pl-6 pr-2 text-right text-sm font-extrabold text-[#1E293B] focus:border-[#D97706] focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Asafoetida Dropdown Prices */}
                  <div>
                    <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[#8B1E1E]">
                      Asafoetida Dropdown / பெருங்காயம் (₹ / piece)
                    </h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {ASAFOETIDA_OPTIONS.map((o) => (
                        <div
                          key={o.id}
                          className="rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] p-3"
                        >
                          <div className="text-xs font-extrabold text-[#1E293B]">{o.shortTa}</div>
                          <div className="text-[11px] text-slate-500">{o.shortEn}</div>
                          <div className="relative mt-2 flex items-center">
                            <span className="pointer-events-none absolute left-2.5 text-xs font-bold text-slate-400">
                              ₹
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={asaPrices[o.id] ?? ''}
                              onChange={(e) =>
                                setAsaPrices((prev) => ({ ...prev, [o.id]: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#E7E2D9] bg-white py-1.5 pl-6 pr-2 text-right text-sm font-extrabold text-[#1E293B] focus:border-[#8B1E1E] focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Chilli 4 Dropdown Rates */}
                  <div>
                    <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[#8B1E1E]">
                      Red Chilli Dropdown Rates / மிளகாய் விலை (₹ / kg)
                    </h4>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {chilliOpts.map((val, i) => (
                        <div key={i} className="relative flex items-center">
                          <span className="pointer-events-none absolute left-2.5 text-xs font-bold text-slate-400">
                            ₹
                          </span>
                          <input
                            type="number"
                            min="1"
                            step="any"
                            value={val}
                            onChange={(e) =>
                              setChilliOpts((prev) =>
                                prev.map((v, idx) => (idx === i ? e.target.value : v)),
                              )
                            }
                            aria-label={`Chilli rate option ${i + 1}`}
                            className="w-full rounded-lg border border-[#8B1E1E]/25 bg-[#FDF2F2] py-2 pl-6 pr-2 text-right text-sm font-extrabold text-[#8B1E1E] focus:border-[#8B1E1E] focus:bg-white focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Change Private Admin PIN */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <h4 className="mb-1 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1E293B]">
                      <Lock className="h-3.5 w-3.5 text-[#8B1E1E]" />
                      Private Admin PIN / நிர்வாக கடவுச்சொல்
                    </h4>
                    <p className="mb-2 text-[11px] text-slate-500">
                      Protects Delete Bill, Replace Backup, and Edit Prices (min 4 characters).
                    </p>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={newAdminPin}
                      onChange={(e) => setNewAdminPin(e.target.value)}
                      placeholder="Enter new admin PIN"
                      className="w-full max-w-xs rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm font-bold tracking-wider text-[#1E293B] focus:border-[#8B1E1E] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E2D9] bg-[#FAF8F5] px-4 py-3">
              <button
                type="button"
                onClick={() => void handleResetDefaults()}
                disabled={busy}
                className="flex items-center gap-1.5 rounded-xl border border-[#E7E2D9] bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-red-50 hover:text-red-700 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Defaults
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#E7E2D9] bg-white px-4 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={busy}
                  className="flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>{busy ? 'Saving...' : 'Save Prices / சேமி'}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
