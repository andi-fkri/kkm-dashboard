import React, { useState } from 'react';
import { ExternalLink, Link2, X } from 'lucide-react';
import { SPREADSHEET_ID } from '../config/constants';

export default function SettingsModal({
  isOpen,
  currentUrl,
  sheetStats = [],
  onClose,
  onSaveUrl
}) {
  const [url, setUrl] = useState(currentUrl || '');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveUrl(url.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-[#ec2028]">
              <Link2 className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Konfigurasi Google Apps Script Web App
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 text-sm">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Spreadsheet Target:</p>
            <p className="mt-0.5 break-all font-mono text-[11px]">{SPREADSHEET_ID}</p>
            <a
              href={`https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 font-bold text-[#ec2028] hover:underline"
            >
              <span>Buka Google Spreadsheet</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Google Apps Script Web App URL (berakhiran /exec)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-[#ec2028]"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Kosongkan URL untuk menggunakan <strong>Mode Demo (Data Simulasi Lokal)</strong>.
              Pastikan saat deploy di Apps Script akses diatur ke <strong>Anyone</strong>.
            </p>
          </div>

          {sheetStats.length > 0 && (
            <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
              <p className="mb-1.5 font-bold text-slate-800">Diagnostik Sinkronisasi per Sheet:</p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {sheetStats.map((st) => (
                  <div
                    key={st.sheetName}
                    className={`rounded-lg border px-2 py-1 ${
                      st.found ? 'border-slate-200 bg-white' : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}
                  >
                    <div className="font-bold">{st.sheetName}</div>
                    <div className="text-[10px] text-slate-500">
                      {st.found
                        ? `${st.count} baris (${st.pendingCount ?? 0} merah)`
                        : 'Sheet tidak ditemukan'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => {
                setUrl('');
                onSaveUrl('');
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Reset ke Mode Demo
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#ec2028] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#c8141c]"
              >
                Simpan & Sync Data
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
