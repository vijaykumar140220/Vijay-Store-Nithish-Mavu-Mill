import { useRef, useState } from 'react';
import { AlertTriangle, Lock, Upload, X } from 'lucide-react';
import { ADMIN_DELETE_PASSWORD } from '../data/catalog';
import { validateBackupPayload, type BackupPayload } from '../db/database';

interface RestoreModalProps {
  onClose: () => void;
  onConfirmRestore: (payload: BackupPayload, mode: 'merge' | 'replace') => Promise<void>;
}

export function RestoreModal({ onClose, onConfirmRestore }: RestoreModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [payload, setPayload] = useState<BackupPayload | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setPayload(null);
    setFileName(null);
    const file = e.target.files?.[0];
    // Reset input so choosing the same file again still triggers onChange
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = validateBackupPayload(parsed);
      setPayload(valid);
      setFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read backup file.');
    }
  };

  const handleRestore = async () => {
    if (!payload) return;
    if (mode === 'replace' && password.trim() !== ADMIN_DELETE_PASSWORD) {
      setError('Incorrect admin password for Replace All! / தவறான கடவுச்சொல்!');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onConfirmRestore(payload, mode);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-[#8B1E1E] px-4 py-3 text-white">
          <h3 className="text-base font-extrabold">Restore JSON Backup / தரவு மீட்டமை</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-white/80 hover:bg-white/15 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          <p className="text-xs text-slate-600">
            Select a <code className="rounded bg-[#FAF8F5] px-1 py-0.5 font-mono">vijay-store-backup-*.json</code> file previously saved from your local folder or Google Drive.
          </p>

          <div>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#8B1E1E]/35 bg-[#FDF2F2]/60 px-4 py-5 text-sm font-bold text-[#8B1E1E] transition hover:bg-[#FDF2F2] cursor-pointer"
            >
              <Upload className="h-5 w-5" />
              <span>{payload ? 'Choose a different backup file' : 'Choose Backup JSON File'}</span>
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {payload && (
            <>
              <div className="rounded-xl border border-[#15803D]/25 bg-[#F0FDF4] p-3 text-xs">
                <div className="font-extrabold text-[#166534]">Backup Ready to Restore</div>
                {fileName && (
                  <div className="mt-0.5 truncate font-mono text-[11px] text-[#166534]/80">
                    {fileName}
                  </div>
                )}
                <div className="mt-1 text-[#15803D]">
                  Found <strong>{payload.bills.length}</strong> bills exported on{' '}
                  {new Date(payload.exportedAt).toLocaleString('en-IN')}
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#E7E2D9] p-2.5 text-xs hover:bg-[#FAF8F5]">
                  <input
                    type="radio"
                    name="restoreMode"
                    checked={mode === 'merge'}
                    onChange={() => {
                      setMode('merge');
                      setError(null);
                    }}
                    className="mt-0.5 accent-[#15803D]"
                  />
                  <div>
                    <div className="font-bold text-[#1E293B]">Merge (Recommended)</div>
                    <div className="text-slate-500">Adds missing bills without deleting existing data.</div>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-amber-200 bg-[#FFFBEB] p-2.5 text-xs">
                  <input
                    type="radio"
                    name="restoreMode"
                    checked={mode === 'replace'}
                    onChange={() => {
                      setMode('replace');
                      setError(null);
                    }}
                    className="mt-0.5 accent-[#D97706]"
                  />
                  <div>
                    <div className="flex items-center gap-1 font-bold text-[#92400E]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Replace All Data (Password Required)
                    </div>
                    <div className="text-[#B45309]">Clears current device bills and replaces with backup.</div>
                  </div>
                </label>

                {mode === 'replace' && (
                  <div className="rounded-xl border border-red-200 bg-red-50/70 p-2.5">
                    <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-red-800">
                      <Lock className="h-3.5 w-3.5" />
                      Admin Password / கடவுச்சொல்
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Enter password to replace all data"
                      className="w-full rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E293B] focus:border-red-600 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E7E2D9] px-4 py-2 text-xs font-bold text-slate-600 hover:bg-[#FAF8F5] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!payload || busy}
              onClick={handleRestore}
              className="rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Restoring...' : 'Restore Now'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
