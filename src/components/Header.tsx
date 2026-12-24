import { memo } from 'react';
import { BarChart3, Download, Flame, ReceiptIndianRupee, Store } from 'lucide-react';
import { CHILLI_RATE_OPTIONS, SHOP_INFO } from '../data/catalog';

export type ActiveTab = 'billing' | 'reports';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  chilliRate: number;
  onChilliRateChange: (rate: number) => void;
  onBackup: () => void;
  todayTotal: number;
  todayBillsCount: number;
}

export const Header = memo(function Header({
  activeTab,
  onTabChange,
  chilliRate,
  onChilliRateChange,
  onBackup,
  todayTotal,
  todayBillsCount,
}: HeaderProps) {
  const isPresetRate = (CHILLI_RATE_OPTIONS as readonly number[]).includes(chilliRate);

  return (
    <header className="no-print sticky top-0 z-30 bg-[#8B1E1E] text-white shadow-md">
      <div className="mx-auto max-w-[1440px] px-3 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Shop Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <Store className="h-6 w-6 text-[#FDE68A]" />
            </div>
            <div className="min-w-0 leading-tight">
              <h1 className="truncate text-base font-extrabold tracking-tight sm:text-lg">
                {SHOP_INFO.nameEn}
              </h1>
              <p className="truncate text-xs font-semibold text-[#FDE68A] sm:text-sm">
                {SHOP_INFO.nameTa}
              </p>
              <p className="hidden truncate text-[11px] text-white/80 md:block">
                {SHOP_INFO.address} | Ph: {SHOP_INFO.phone}
              </p>
            </div>
          </div>

          {/* Right Controls: Daily Chilli Rate Dropdown + Nav Tabs + Backup */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Daily Variable Red Chilli Rate Dropdown */}
            <div
              className="flex items-center gap-2 rounded-xl bg-[#6D1515] px-3 py-1.5 ring-1 ring-[#FDE68A]/50 shadow-inner"
              title="Select Red Chilli (மிளகாய்) rate per kg — updates kits & bill automatically"
            >
              <Flame className="h-5 w-5 shrink-0 text-[#FBBF24]" />
              <div className="leading-none">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#FDE68A]">
                  Chilli Rate / மிளகாய்
                </div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <select
                    value={isPresetRate ? chilliRate : 'custom'}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val > 0) {
                        onChilliRateChange(val);
                      }
                    }}
                    aria-label="Daily Red Chilli Rate per kg"
                    className="rounded-md bg-white px-2 py-0.5 text-sm font-extrabold text-[#8B1E1E] focus:outline-none focus:ring-2 focus:ring-[#FBBF24] cursor-pointer"
                  >
                    {CHILLI_RATE_OPTIONS.map((rate) => (
                      <option key={rate} value={rate}>
                        ₹{rate} / kg
                      </option>
                    ))}
                    {!isPresetRate && (
                      <option value="custom">₹{chilliRate} / kg</option>
                    )}
                  </select>
                </div>
              </div>
            </div>

            {/* Today Quick Total Pill (desktop) */}
            <button
              type="button"
              onClick={() => onTabChange('reports')}
              className="hidden xl:flex flex-col items-end rounded-xl bg-[#15803D] px-3 py-1.5 text-left ring-1 ring-white/20 transition hover:bg-[#166534] cursor-pointer"
              title="View Today's Sales Report"
            >
              <span className="text-[10px] font-semibold uppercase tracking-wide text-green-100">
                Today ({todayBillsCount} {todayBillsCount === 1 ? 'bill' : 'bills'})
              </span>
              <span className="text-sm font-extrabold leading-tight text-white">
                ₹{Math.round(todayTotal).toLocaleString('en-IN')}
              </span>
            </button>

            {/* Primary Navigation Tabs */}
            <nav className="flex rounded-xl bg-[#6D1515] p-1 ring-1 ring-white/15">
              <button
                type="button"
                onClick={() => onTabChange('billing')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer sm:text-sm ${
                  activeTab === 'billing'
                    ? 'bg-white text-[#8B1E1E] shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <ReceiptIndianRupee className="h-4 w-4" />
                <span>Billing</span>
                <span className="hidden text-[11px] font-semibold opacity-85 sm:inline">/ பில்</span>
              </button>
              <button
                type="button"
                onClick={() => onTabChange('reports')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer sm:text-sm ${
                  activeTab === 'reports'
                    ? 'bg-white text-[#8B1E1E] shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <BarChart3 className="h-4 w-4" />
                <span>Reports</span>
                <span className="hidden text-[11px] font-semibold opacity-85 sm:inline">/ கணக்கு</span>
              </button>
            </nav>

            {/* Backup Button */}
            <button
              type="button"
              onClick={onBackup}
              title="Download JSON backup for Google Drive sync"
              className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25 cursor-pointer sm:text-sm"
            >
              <Download className="h-4 w-4 text-[#FDE68A]" />
              <span className="hidden sm:inline">Backup Data</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
});
