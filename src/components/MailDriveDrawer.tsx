import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudOff,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  Mail,
  RefreshCw,
  Save,
  Share2,
  Upload,
  Wifi,
  X,
} from 'lucide-react';
import { SHOP_INFO } from '../data/catalog';
import type { Bill } from '../db/database';
import type { CloudSyncStatus } from '../utils/firebaseSync';
import {
  buildDailyEmailSummary,
  formatINR,
  getLocalDateKey,
  openGmailSalesSummary,
} from '../utils/format';

interface MailDriveDrawerProps {
  lastBackupAt: string | null;
  googleClientId: string;
  cloudSyncStatus: CloudSyncStatus;
  cloudSyncMessage: string | null;
  firebaseConfigRaw: string;
  isEnvFirebase: boolean;
  todayBills: Bill[];
  onClose: () => void;
  onDownloadBackup: () => Promise<void>;
  onShareBackup: () => Promise<void>;
  onDirectUploadDrive: (clientId: string) => Promise<void>;
  onSaveGoogleClientId: (clientId: string) => Promise<void>;
  onSaveFirebaseConfig: (raw: string) => Promise<void>;
  onSyncAllNow: () => Promise<void>;
  onDisconnectFirebase: () => Promise<void>;
  onOpenRestore: () => void;
  onToast: (msg: string, tone?: 'success' | 'info', subMsg?: string) => void;
}

export function MailDriveDrawer({
  lastBackupAt,
  googleClientId,
  cloudSyncStatus,
  cloudSyncMessage,
  firebaseConfigRaw,
  isEnvFirebase,
  todayBills,
  onClose,
  onDownloadBackup,
  onShareBackup,
  onDirectUploadDrive,
  onSaveGoogleClientId,
  onSaveFirebaseConfig,
  onSyncAllNow,
  onDisconnectFirebase,
  onOpenRestore,
  onToast,
}: MailDriveDrawerProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [busy, setBusy] = useState<
    'download' | 'share' | 'drive' | 'save-id' | 'fb-save' | 'fb-sync' | 'fb-disc' | null
  >(null);
  const [showFbSetup, setShowFbSetup] = useState(cloudSyncStatus !== 'synced');
  const [fbInput, setFbInput] = useState(firebaseConfigRaw);
  const [showDriveSetup, setShowDriveSetup] = useState(false);
  const [clientIdInput, setClientIdInput] = useState(googleClientId);

  const todayKey = getLocalDateKey();
  const backupDueToday =
    !lastBackupAt || getLocalDateKey(new Date(lastBackupAt)) !== todayKey;
  const todayTotal = todayBills.reduce((acc, b) => acc + b.grandTotal, 0);

  useEffect(() => {
    setClientIdInput(googleClientId);
  }, [googleClientId]);

  useEffect(() => {
    setFbInput(firebaseConfigRaw);
  }, [firebaseConfigRaw]);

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
      setShowDriveSetup(true);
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

  const handleConnectFirebase = async () => {
    setBusy('fb-save');
    try {
      await onSaveFirebaseConfig(fbInput);
      setShowFbSetup(false);
    } finally {
      setBusy(null);
    }
  };

  const handleSyncAll = async () => {
    setBusy('fb-sync');
    try {
      await onSyncAllNow();
    } finally {
      setBusy(null);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect real-time Firebase sync on this device? (Local bills stay safe.)')) {
      return;
    }
    setBusy('fb-disc');
    try {
      await onDisconnectFirebase();
    } finally {
      setBusy(null);
    }
  };

  const statusMeta =
    cloudSyncStatus === 'synced'
      ? {
          box: 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534]',
          badge: 'Live Synced',
          badgeBg: 'bg-[#15803D] text-white',
          Icon: Wifi,
        }
      : cloudSyncStatus === 'connecting'
        ? {
            box: 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]',
            badge: 'Connecting...',
            badgeBg: 'bg-[#D97706] text-white',
            Icon: RefreshCw,
          }
        : cloudSyncStatus === 'offline'
          ? {
              box: 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]',
              badge: 'Offline (Queued)',
              badgeBg: 'bg-[#D97706] text-white',
              Icon: CloudOff,
            }
          : cloudSyncStatus === 'error'
            ? {
                box: 'border-red-200 bg-red-50 text-red-800',
                badge: 'Sync Error',
                badgeBg: 'bg-red-600 text-white',
                Icon: AlertCircle,
              }
            : {
                box: 'border-[#E7E2D9] bg-white text-[#1E293B]',
                badge: 'Not Connected',
                badgeBg: 'bg-slate-200 text-slate-700',
                Icon: CloudOff,
              };

  const StatusIcon = statusMeta.Icon;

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
                Cloud Sync & Drive Backup
              </h2>
              <p className="truncate text-xs font-semibold text-[#FDE68A]">
                நேரடி ஒத்திசைவு & பேக்கப்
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
          {/* REAL-TIME MULTI-DEVICE SYNC (Firebase Firestore) */}
          <div className={`rounded-2xl border-2 p-3.5 shadow-xs ${statusMeta.box}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusIcon
                  className={`h-5 w-5 shrink-0 ${
                    cloudSyncStatus === 'connecting' ? 'animate-spin' : ''
                  }`}
                />
                <div className="leading-tight">
                  <div className="text-sm font-extrabold">Live Multi-Device Sync</div>
                  <div className="text-[10px] font-semibold opacity-80">
                    Mobile ↔ Laptop ↔ Tablet ↔ TV
                  </div>
                </div>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${statusMeta.badgeBg}`}>
                {statusMeta.badge}
              </span>
            </div>

            {cloudSyncMessage && (
              <p className="mt-2 rounded-lg bg-white/70 px-2.5 py-1.5 text-[11px] font-semibold">
                {cloudSyncMessage}
              </p>
            )}

            {cloudSyncStatus === 'synced' || cloudSyncStatus === 'offline' ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleSyncAll()}
                  disabled={busy !== null}
                  className="flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy === 'fb-sync' ? 'animate-spin' : ''}`} />
                  <span>{busy === 'fb-sync' ? 'Syncing...' : 'Sync All Bills Now'}</span>
                </button>
                {!isEnvFirebase && (
                  <button
                    type="button"
                    onClick={() => void handleDisconnect()}
                    disabled={busy !== null}
                    className="min-h-[40px] rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    Disconnect
                  </button>
                )}
              </div>
            ) : null}

            {!isEnvFirebase && (
              <>
                <button
                  type="button"
                  onClick={() => setShowFbSetup((v) => !v)}
                  className="mt-2 flex w-full items-center justify-between rounded-lg bg-white/60 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white cursor-pointer"
                >
                  <span>
                    {cloudSyncStatus === 'synced'
                      ? 'Edit Firebase Config'
                      : 'Connect Firebase Firestore (Free Setup)'}
                  </span>
                  {showFbSetup ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>

                {showFbSetup && (
                  <div className="mt-2 space-y-2 rounded-xl border border-[#E7E2D9] bg-white p-3 text-[11px] text-slate-600">
                    <ol className="list-decimal space-y-1 pl-4 leading-snug">
                      <li>
                        Open <strong>console.firebase.google.com</strong> (sign in as{' '}
                        <strong>{SHOP_INFO.email}</strong>).
                      </li>
                      <li>Create a free project → add a <strong>Web app</strong> → copy the <code>firebaseConfig</code> code.</li>
                      <li>In <strong>Firestore Database</strong> → Create database (start in test mode or allow read/write).</li>
                      <li>Paste the copied <code>firebaseConfig</code> below & tap <strong>Connect Sync</strong> (do this once on Mobile & Laptop, OR add env vars in Netlify).</li>
                    </ol>
                    <textarea
                      rows={5}
                      value={fbInput}
                      onChange={(e) => setFbInput(e.target.value)}
                      placeholder={'{\n  "apiKey": "...",\n  "projectId": "...",\n  "appId": "..."\n}'}
                      className="w-full rounded-lg border border-[#E7E2D9] bg-[#FAF8F5] p-2 font-mono text-[10.5px] text-[#1E293B] focus:border-[#15803D] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleConnectFirebase()}
                      disabled={!fbInput.trim() || busy !== null}
                      className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
                    >
                      <Wifi className="h-4 w-4" />
                      <span>{busy === 'fb-save' ? 'Connecting...' : 'Connect Sync / இணை'}</span>
                    </button>
                  </div>
                )}
              </>
            )}

            {isEnvFirebase && (
              <p className="mt-2 text-[10.5px] font-semibold opacity-80">
                ✓ Configured via Netlify environment variables (auto-connects on every device).
              </p>
            )}
          </div>

          {/* Linked Shop Email Card */}
          <div className="rounded-2xl border border-[#E7E2D9] bg-white p-3.5 shadow-xs">
            <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
              Shop Gmail / Drive Account
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl bg-[#FAF8F5] px-3 py-2 ring-1 ring-[#E7E2D9]">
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
                    ? 'JSON Backup pending today / இன்று பேக்கப் செய்யவில்லை'
                    : 'Backed up today! / இன்று பேக்கப் சேமிக்கப்பட்டது'}
                </div>
                <div className="mt-0.5 font-semibold opacity-90">
                  {lastBackupAt
                    ? `Last backup: ${new Date(lastBackupAt).toLocaleString('en-IN')}`
                    : 'No JSON backup downloaded yet on this device.'}
                </div>
                <div className="mt-1 font-bold">
                  Today: {todayBills.length} {todayBills.length === 1 ? 'bill' : 'bills'} •{' '}
                  {formatINR(todayTotal)}
                </div>
              </div>
            </div>
          </div>

          {/* Standard Offline / Mobile / Drive Actions */}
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

            {/* Optional Direct Google Drive File Upload */}
            <div className="rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] p-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleDirectUpload()}
                  disabled={busy !== null}
                  className="flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#D97706] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#B45309] disabled:opacity-60 cursor-pointer"
                >
                  <CloudUpload className="h-4 w-4" />
                  <span>{busy === 'drive' ? 'Uploading...' : 'Upload JSON to Drive'}</span>
                </button>
                <a
                  href={SHOP_INFO.googleDriveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[40px] items-center gap-1 rounded-lg border border-[#D97706]/40 bg-white px-3 py-1.5 text-xs font-bold text-[#92400E] hover:bg-amber-50"
                >
                  <span>Open</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <button
                type="button"
                onClick={() => setShowDriveSetup((v) => !v)}
                className="mt-1.5 flex w-full items-center justify-between px-1 text-[10.5px] font-bold text-[#92400E] cursor-pointer"
              >
                <span>
                  {googleClientId ? '✓ Drive OAuth Client ID saved' : 'Drive OAuth setup (optional)'}
                </span>
                {showDriveSetup ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
              {showDriveSetup && (
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    type="text"
                    value={clientIdInput}
                    onChange={(e) => setClientIdInput(e.target.value)}
                    placeholder="xxxx.apps.googleusercontent.com"
                    className="min-w-0 flex-1 rounded-lg border border-[#FCD34D] bg-white px-2.5 py-1.5 font-mono text-[10.5px] text-[#1E293B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveId()}
                    disabled={busy !== null}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-[#8B1E1E] px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                  >
                    <Save className="h-3 w-3" />
                    Save
                  </button>
                </div>
              )}
            </div>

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
