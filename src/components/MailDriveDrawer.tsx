import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  Mail,
  Save,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import { SHOP_INFO } from '../data/catalog';
import type { Bill } from '../db/database';
import {
  buildDailyEmailSummary,
  formatINR,
  getLocalDateKey,
  openGmailSalesSummary,
} from '../utils/format';

interface MailDriveDrawerProps {
  lastBackupAt: string | null;
  googleClientId: string;
  todayBills: Bill[];
  onClose: () => void;
  onDownloadBackup: () => Promise<void>;
  onShareBackup: () => Promise<void>;
  onDirectUploadDrive: (clientId: string) => Promise<void>;
  onSaveGoogleClientId: (clientId: string) => Promise<void>;
  onOpenRestore: () => void;
  onToast: (msg: string, tone?: 'success' | 'info', subMsg?: string) => void;
}

export function MailDriveDrawer({
  lastBackupAt,
  googleClientId,
  todayBills,
  onClose,
  onDownloadBackup,
  onShareBackup,
  onDirectUploadDrive,
  onSaveGoogleClientId,
  onOpenRestore,
  onToast,
}: MailDriveDrawerProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [busy, setBusy] = useState<'download' | 'share' | 'drive' | 'save-id' | null>(null);
  const [showSetup, setShowSetup] = useState(!googleClientId);
  const [clientIdInput, setClientIdInput] = useState(googleClientId);

  const todayKey = getLocalDateKey();
  const backupDueToday =
    !lastBackupAt || getLocalDateKey(new Date(lastBackupAt)) !== todayKey;
  const todayTotal = todayBills.reduce((acc, b) => acc + b.grandTotal, 0);

  useEffect(() => {
    setClientIdInput(googleClientId);
  }, [googleClientId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SHOP_INFO.email);
      setCopiedEmail(true);
      onToast(`Copied ${SHOP_INFO.email}`, 'success');
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      onToast(SHOP_INFO.email, 'info', 'Select and copy the email address');
    }
  };

  const handleCopySummary = async () => {
    try {
      const text = buildDailyEmailSummary(todayKey, todayBills);
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      onToast("Copied today's sales summary!", 'success');
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      onToast('Could not copy automatically', 'info');
    }
  };

  const handleDownload = async () => {
    setBusy('download');
    try {
      await onDownloadBackup();
    } finally {
      setBusy(null);
    }
  };

  const handleShare = async () => {
    setBusy('share');
    try {
      await onShareBackup();
    } finally {
      setBusy(null);
    }
  };

  const handleDirectUpload = async () => {
    const activeId = (clientIdInput || googleClientId).trim();
    if (!activeId) {
      setShowSetup(true);
      onToast('Paste your Google OAuth Client ID first', 'info');
      return;
    }
    setBusy('drive');
    try {
      if (activeId !== googleClientId) {
        await onSaveGoogleClientId(activeId);
      }
      await onDirectUploadDrive(activeId);
    } finally {
      setBusy(null);
    }
  };

  const handleSaveId = async () => {
    setBusy('save-id');
    try {
      await onSaveGoogleClientId(clientIdInput.trim());
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-[55] flex justify-end bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mail-drive-title"
    >
      <aside
        className="drawer-enter flex h-[100dvh] w-full max-w-md flex-col bg-[#FAF8F5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between bg-[#8B1E1E] px-4 py-3.5 text-white shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <Cloud className="h-5 w-5 text-[#FDE68A]" />
            </div>
            <div className="min-w-0 leading-tight">
              <h2 id="mail-drive-title" className="truncate text-base font-extrabold">
                Mail & Google Drive Backup
              </h2>
              <p className="truncate text-xs font-semibold text-[#FDE68A]">
                மின்னஞ்சல் & கூகுள் டிரைவ் சேமிப்பு
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backup drawer"
            className="rounded-xl p-2 text-white/85 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-4 safe-mobile-pad">
          {/* Linked Shop Email Card */}
          <div className="rounded-2xl border border-[#E7E2D9] bg-white p-3.5 shadow-xs">
            <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
              Shop Gmail / Drive Account
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl bg-[#FAF8F5] px-3 py-2.5 ring-1 ring-[#E7E2D9]">
              <div className="flex min-w-0 items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-[#8B1E1E]" />
                <span className="truncate text-sm font-extrabold text-[#1E293B]">
                  {SHOP_INFO.email}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                className="flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#8B1E1E] ring-1 ring-[#E7E2D9] hover:bg-[#FDF2F2] cursor-pointer"
              >
                {copiedEmail ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Backup Status Card */}
          <div
            className={`rounded-2xl border p-3.5 ${
              backupDueToday
                ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
                : 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {backupDueToday ? (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
              )}
              <div className="text-xs leading-relaxed">
                <div className="font-extrabold">
                  {backupDueToday
                    ? 'Backup pending for today / இன்று பேக்கப் செய்யவில்லை'
                    : 'Backed up today! / இன்று பேக்கப் சேமிக்கப்பட்டது'}
                </div>
                <div className="mt-0.5 font-semibold opacity-90">
                  {lastBackupAt
                    ? `Last backup: ${new Date(lastBackupAt).toLocaleString('en-IN')}`
                    : 'No backup downloaded yet on this device.'}
                </div>
                <div className="mt-1 font-bold">
                  Today: {todayBills.length} {todayBills.length === 1 ? 'bill' : 'bills'} •{' '}
                  {formatINR(todayTotal)}
                </div>
              </div>
            </div>
          </div>

          {/* Direct Auto-Upload to Google Drive */}
          <div className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3.5 shadow-xs">
            <button
              type="button"
              onClick={() => void handleDirectUpload()}
              disabled={busy !== null}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
            >
              <CloudUpload className="h-5 w-5 shrink-0" />
              <span>
                {busy === 'drive'
                  ? 'Uploading to Google Drive...'
                  : 'Upload Directly to Google Drive'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowSetup((v) => !v)}
              className="mt-2 flex w-full items-center justify-between rounded-lg px-2 py-1 text-[11px] font-bold text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer"
            >
              <span>
                {googleClientId
                  ? '✓ OAuth Client ID configured (Edit)'
                  : 'One-Time Setup: Connect Google Drive API'}
              </span>
              {showSetup ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {showSetup && (
              <div className="mt-2 space-y-2 rounded-xl border border-[#E7E2D9] bg-[#FAF8F5] p-3 text-[11px] text-slate-600">
                <ol className="list-decimal space-y-1 pl-4 leading-snug">
                  <li>Open Google Cloud Console (signed in as <strong>{SHOP_INFO.email}</strong>).</li>
                  <li>Enable <strong>Google Drive API</strong> and create an <strong>OAuth 2.0 Web Client ID</strong>.</li>
                  <li>
                    Add this site origin (
                    <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">
                      {typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:4173'}
                    </code>
                    ) under <em>Authorized JavaScript origins</em>.
                  </li>
                  <li>Paste the Client ID below & tap <strong>Save</strong>.</li>
                </ol>
                <div className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    value={clientIdInput}
                    onChange={(e) => setClientIdInput(e.target.value)}
                    placeholder="xxxx.apps.googleusercontent.com"
                    className="min-w-0 flex-1 rounded-lg border border-[#E7E2D9] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#1E293B] focus:border-[#15803D] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveId()}
                    disabled={busy !== null}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-[#8B1E1E] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#6D1515] disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Standard Offline / Mobile Actions */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={busy !== null}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl bg-[#8B1E1E] px-4 py-2.5 text-left text-white shadow-sm transition hover:bg-[#6D1515] disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-5 w-5 shrink-0 text-[#FDE68A]" />
              <div>
                <div className="text-sm font-extrabold">
                  {busy === 'download' ? 'Preparing...' : 'Download Backup (JSON)'}
                </div>
                <div className="text-[11px] text-white/80">
                  All bills + custom prices + PIN
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => void handleShare()}
              disabled={busy !== null}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-[#15803D]/30 bg-[#F0FDF4] px-4 py-2.5 text-left text-[#166534] transition hover:bg-[#DCFCE7] disabled:opacity-60 cursor-pointer"
            >
              <Share2 className="h-5 w-5 shrink-0 text-[#15803D]" />
              <div>
                <div className="text-sm font-extrabold">
                  {busy === 'share' ? 'Opening Share...' : 'Send File to Drive / Gmail App'}
                </div>
                <div className="text-[11px] text-[#15803D]/85">
                  Mobile & Tablet — attaches .json file
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openGmailSalesSummary(todayKey, todayBills)}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border border-[#E7E2D9] bg-white px-4 py-2.5 text-left text-[#1E293B] transition hover:border-[#8B1E1E]/40 hover:bg-[#FDF2F2] cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Mail className="h-5 w-5 shrink-0 text-[#8B1E1E]" />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold">Email Today’s Sales Summary</div>
                  <div className="truncate text-[11px] text-slate-500">To: {SHOP_INFO.email}</div>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
            </button>

            <a
              href={SHOP_INFO.googleDriveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] px-4 py-2.5 text-left text-[#92400E] transition hover:bg-[#FEF3C7]"
            >
              <div className="flex items-center gap-3">
                <Cloud className="h-5 w-5 shrink-0 text-[#D97706]" />
                <div>
                  <div className="text-sm font-extrabold">Open Google Drive</div>
                  <div className="text-[11px] text-[#B45309]">Folder: Vijay-POS-Backups</div>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-[#B45309]" />
            </a>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => void handleCopySummary()}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E7E2D9] bg-white px-3 py-2 text-xs font-bold text-[#1E293B] hover:bg-slate-50 cursor-pointer"
              >
                {copiedSummary ? (
                  <Check className="h-4 w-4 text-[#15803D]" />
                ) : (
                  <Copy className="h-4 w-4 text-slate-500" />
                )}
                <span>{copiedSummary ? 'Copied!' : 'Copy Summary'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRestore();
                }}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E7E2D9] bg-white px-3 py-2 text-xs font-bold text-[#8B1E1E] hover:bg-[#FDF2F2] cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                <span>Restore JSON</span>
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
