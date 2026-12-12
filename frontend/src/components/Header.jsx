import React from 'react';
import {
  FileCheck2,
  Lock,
  LogOut,
  Plus,
  ShieldCheck
} from 'lucide-react';

export default function Header({
  role,
  currentAccount,
  fosName,
  onOpenLogin,
  onLogout,
  onOpenInputModal
}) {
  const isAdmin = role === 'admin';
  const accountLabel =
    currentAccount?.role === 'admin'
      ? 'Admin'
      : `FOS: ${currentAccount?.name || fosName}`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      {/* Accent bar khas Telkomsel */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#ec2028] via-[#c8141c] to-[#9f1218]" />

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#ec2028] to-[#b91c1c] text-white shadow-sm shadow-red-200">
            <FileCheck2 className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                KKM Monitoring Dashboard
              </h1>
              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-[#ec2028] ring-1 ring-inset ring-red-200">
                GraPARI Manado
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Kepatuhan Kelengkapan Dokumen
            </p>
          </div>
        </div>

        {/* Actions & Role */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Tombol Input Temuan Baru (Admin FOS) */}
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenInputModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ec2028] px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-red-200 transition hover:bg-[#c8141c] active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              <span>Input Temuan KKM</span>
            </button>
          )}

          {/* Role Toggle */}
          {isAdmin ? (
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>{accountLabel}</span>
              <button
                type="button"
                onClick={onLogout}
                title="Keluar ke Mode Viewer"
                className="ml-1 rounded p-0.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-red-300 hover:bg-red-50 hover:text-[#ec2028]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Login Akun</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
