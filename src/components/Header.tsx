import { memo } from 'react';
import { BarChart3, Cloud, Flame, ReceiptIndianRupee, Store } from 'lucide-react';
import { SHOP_INFO } from '../data/catalog';
import type { CloudSyncStatus } from '../utils/firebaseSync';

export type ActiveTab = 'billing' | 'reports';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  chilliRate: number;
  chilliRateOptions: number[];
  onChilliRateChange: (rate: number) => void;
  onOpenBackupDrawer: () => void;
  backupDueToday: boolean;
  cloudSyncStatus: CloudSyncStatus;
  todayTotal: number;
  todayBillsCount: number;
}

export const Header = memo(function Header({
  activeTab,
  onTabChange,
  chilliRate,
  chilliRateOptions,
  onChilliRateChange,
  onOpenBackupDrawer,
  backupDueToday,
  cloudSyncStatus,
  todayTotal,
  todayBillsCount,
}: HeaderProps) {
  const isPresetRate = chilliRateOptions.includes(chilliRate);
  const syncDotClass =
    cloudSyncStatus === 'synced'
      ? 'bg-[#4ADE80]'
      : cloudSyncStatus === 'connecting'
        ? 'bg-[#FBBF24] animate-pulse'
        : cloudSyncStatus === 'error'
          ? 'bg-red-400'
          : backupDueToday
            ? 'bg-[#FBBF24]'
            : '';

  return (
    <header className="no-print sticky top-0 z-30 bg-[#8B1E1E] text-white shadow-md">
      <div className="mx-auto max-w-[1440px] 2xl:max-w-[1840px] px-3 py-2 sm:px-5 sm:py-2.5 2xl:px-8">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
          {/* Top Row on Mobile: Shop Identity + Backup/Drive Button */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                <Store className="h-5 w-5 sm:h-6 sm:w-6 text-[#FDE68A]" />
              </div>
              <div className="min-w-0 leading-tight">
                <h1 className="truncate text-sm font-extrabold tracking-tight sm:text-base lg:text-lg">
                  {SHOP_INFO.nameEn}
                </h1>
                <p className="truncate text-[11px] font-semibold text-[#FDE68A] sm:text-xs lg:text-sm">
                  {SHOP_INFO.nameTa}
                </p>
                <p className="hidden truncate text-[11px] text-white/80 md:block">
                  {SHOP_INFO.address} | Ph: {SHOP_INFO.phone} | {SHOP_INFO.email}
                </p>
              </div>
            </div>

            {/* Mobile/Tablet Quick Sync/Drive Button */}
            <button
              type="button"
              onClick={onOpenBackupDrawer}
              title={
                cloudSyncStatus === 'synced'
                  ? 'Live Sync connected — tap for Cloud & Backup'
                  : `Mail, Cloud Sync & Drive Backup (${SHOP_INFO.email})`
              }
              className="relative flex lg:hidden shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25 min-h-[40px] cursor-pointer"
            >
              <Cloud className="h-4 w-4 text-[#FDE68A]" />
              <span>{cloudSyncStatus === 'synced' ? 'Live' : 'Sync'}</span>
              {syncDotClass && (
                <span
                  className={`h-2.5 w-2.5 rounded-full border border-[#8B1E1E] ${syncDotClass}`}
                />
              )}
            </button>
          </div>

          {/* Second Row on Mobile / Right Side on Desktop & TV */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end sm:gap-2.5 lg:gap-3">
            {/* Daily Variable Red Chilli Rate Dropdown */}
            <div
              className="flex items-center gap-1.5 sm:gap-2 rounded-xl bg-[#6D1515] px-2.5 sm:px-3 py-1.5 ring-1 ring-[#FDE68A]/50 shadow-inner"
              title="Select Red Chilli (மிளகாய்) rate per kg — updates kits & bill automatically"
            >
              <Flame className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#FBBF24]" />
              <div className="leading-none">
                <div className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wide text-[#FDE68A]">
                  Chilli / மிளகாய்
                </div>
                <div className="mt-0.5 flex items-center gap-1">
                  <select
                    value={isPresetRate ? chilliRate : 'custom'}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val > 0) {
                        onChilliRateChange(val);
                      }
                    }}
                    aria-label="Daily Red Chilli Rate per kg"
                    className="rounded-md bg-white px-2 py-0.5 text-xs sm:text-sm font-extrabold text-[#8B1E1E] focus:outline-none focus:ring-2 focus:ring-[#FBBF24] cursor-pointer"
                  >
                    {chilliRateOptions.map((rate) => (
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

            {/* Today Quick Total Pill (desktop & TV) */}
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
            <nav className="flex flex-1 sm:flex-none rounded-xl bg-[#6D1515] p-1 ring-1 ring-white/15">
              <button
                type="button"
                onClick={() => onTabChange('billing')}
                className={`flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition min-h-[36px] cursor-pointer sm:text-sm ${
                  activeTab === 'billing'
                    ? 'bg-white text-[#8B1E1E] shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <ReceiptIndianRupee className="h-4 w-4 shrink-0" />
                <span>Billing</span>
                <span className="hidden text-[11px] font-semibold opacity-85 sm:inline">/ பில்</span>
              </button>
              <button
                type="button"
                onClick={() => onTabChange('reports')}
                className={`flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition min-h-[36px] cursor-pointer sm:text-sm ${
                  activeTab === 'reports'
                    ? 'bg-white text-[#8B1E1E] shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <BarChart3 className="h-4 w-4 shrink-0" />
                <span>Reports</span>
                <span className="hidden text-[11px] font-semibold opacity-85 sm:inline">/ கணக்கு</span>
              </button>
            </nav>

            {/* Desktop/TV Sync, Mail & Drive Backup Button */}
            <button
              type="button"
              onClick={onOpenBackupDrawer}
              title={
                cloudSyncStatus === 'synced'
                  ? `Live Cloud Sync connected (${SHOP_INFO.email})`
                  : `Cloud Sync, Mail & Drive Backup (${SHOP_INFO.email})`
              }
              className="relative hidden lg:flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25 cursor-pointer sm:text-sm"
            >
              <Cloud className="h-4 w-4 text-[#FDE68A]" />
              <span>{cloudSyncStatus === 'synced' ? 'Live Sync' : 'Sync / Drive'}</span>
              {syncDotClass && (
                <span
                  className={`h-2.5 w-2.5 rounded-full border border-[#8B1E1E] ${syncDotClass}`}
                />
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
});
