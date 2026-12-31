import React, { useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  FileCheck2,
  KeyRound,
  LogIn,
  RefreshCw,
  UserCheck,
  UserCog
} from 'lucide-react';
import { getDefaultMonitoringYear, getLoginAccountsForYear } from '../config/constants';

export default function LoginScreen({ onLogin, isLoggingIn }) {
  const accounts = useMemo(
    () => getLoginAccountsForYear(getDefaultMonitoringYear()),
    []
  );
  const fosAccounts = useMemo(
    () => accounts.filter((acc) => acc.role !== 'admin'),
    [accounts]
  );
  const [selectedId, setSelectedId] = useState(accounts[0].id);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');

  const selectedAccount =
    accounts.find((acc) => acc.id === selectedId) || accounts[0];

  const handleSelectAccount = (id) => {
    if (isLoggingIn) return;
    setSelectedId(id);
    setPin('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoggingIn) return;
    if (pin.trim() !== selectedAccount.pin) {
      setError(`PIN untuk akun ${selectedAccount.name} tidak sesuai.`);
      return;
    }
    setError('');
    await onLogin(selectedAccount);
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-100 via-white to-red-50/60 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-lg">
        {/* Card Utama */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-slate-200/60">
          {/* Top Bar Merah */}
          <div className="h-2 w-full bg-gradient-to-r from-[#ec2028] via-[#c8141c] to-[#9f1218]" />

          {/* Header Branding */}
          <div className="border-b border-slate-100 px-6 pb-5 pt-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ec2028] to-[#b91c1c] text-white shadow-md shadow-red-200">
              <FileCheck2 className="h-7 w-7" />
            </div>
            <div className="flex items-center justify-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                KKM Monitoring Dashboard
              </h1>
            </div>
            <div className="mt-1.5 flex items-center justify-center gap-2">
              <span className="rounded-full bg-red-50 px-3 py-0.5 text-xs font-bold text-[#ec2028] ring-1 ring-inset ring-red-200">
                GraPARI Manado
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-medium text-slate-500">
                Kepatuhan Kelengkapan Dokumen
              </span>
            </div>
          </div>

          {/* Form Login */}
          <form onSubmit={handleSubmit} className="space-y-5 p-6">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Pilih Akun
              </label>
              <div className="space-y-2.5">
                {accounts.filter((acc) => acc.role === 'admin').map((acc) => {
                  const isSelected = acc.id === selectedAccount.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={isLoggingIn}
                      onClick={() => handleSelectAccount(acc.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                        isSelected
                          ? 'border-[#ec2028] bg-red-50/70 ring-2 ring-red-100'
                          : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isSelected
                              ? 'bg-[#ec2028] text-white shadow-xs'
                              : 'bg-white text-slate-500 ring-1 ring-slate-200'
                          }`}
                        >
                          <UserCog className="h-4 w-4" />
                        </div>
                        <div>
                          <div
                            className={`text-xs font-bold ${
                              isSelected ? 'text-[#c8141c]' : 'text-slate-800'
                            }`}
                          >
                            {acc.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Akses penuh monitoring & pengelolaan data
                          </div>
                        </div>
                      </div>
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-extrabold text-white">
                        {acc.badge}
                      </span>
                    </button>
                  );
                })}

                <div
                  className={`grid gap-2 ${
                    fosAccounts.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
                  }`}
                >
                  {fosAccounts.map((acc) => {
                    const isSelected = acc.id === selectedAccount.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        disabled={isLoggingIn}
                        onClick={() => handleSelectAccount(acc.id)}
                        className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition ${
                          isSelected
                            ? 'border-[#ec2028] bg-red-50/70 ring-2 ring-red-100'
                            : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                            isSelected
                              ? 'bg-[#ec2028] text-white shadow-xs'
                              : 'bg-white text-slate-500 ring-1 ring-slate-200'
                          }`}
                        >
                          <UserCheck className="h-4 w-4" />
                        </div>
                        <span
                          className={`text-xs font-bold ${
                            isSelected ? 'text-[#c8141c]' : 'text-slate-800'
                          }`}
                        >
                          {acc.name}
                        </span>
                        <span className="rounded-md bg-red-100 px-1.5 py-0.5 text-[9px] font-extrabold text-[#c8141c]">
                          {acc.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                PIN Akses ({selectedAccount.name})
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPin ? 'text' : 'password'}
                  required
                  autoFocus
                  disabled={isLoggingIn}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setError('');
                  }}
                  placeholder={`Masukkan PIN ${selectedAccount.name}`}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-10 text-sm font-medium text-slate-900 outline-none transition focus:border-[#ec2028] focus:bg-white focus:ring-2 focus:ring-red-100"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPin((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-slate-700"
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {error && <p className="mt-2 text-xs font-semibold text-rose-600">{error}</p>}
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ec2028] to-[#c8141c] px-4 py-3 text-sm font-bold text-white shadow-md shadow-red-200 transition hover:from-[#d91b22] hover:to-[#a81017] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-75"
            >
              {isLoggingIn ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Menyinkronkan Data...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Masuk ke Dashboard</span>
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          GraPARI Manado • Portal Monitoring KKM
        </p>
      </div>
    </div>
  );
}
