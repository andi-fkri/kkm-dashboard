import React, { useState } from 'react';
import { KeyRound, ShieldCheck, UserCheck, UserCog, X } from 'lucide-react';
import { LOGIN_ACCOUNTS } from '../config/constants';

export default function LoginPinModal({ isOpen, onClose, onSuccess }) {
  const [selectedId, setSelectedId] = useState(LOGIN_ACCOUNTS[0].id);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const selectedAccount =
    LOGIN_ACCOUNTS.find((acc) => acc.id === selectedId) || LOGIN_ACCOUNTS[0];

  const handleSelectAccount = (id) => {
    setSelectedId(id);
    setPin('');
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pin.trim() !== selectedAccount.pin) {
      setError(`PIN untuk akun ${selectedAccount.name} tidak sesuai. Silakan coba lagi.`);
      return;
    }
    setError('');
    setPin('');
    onSuccess(selectedAccount);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-[#ec2028] to-[#b91c1c] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Login Akun Dashboard KKM</h3>
              <p className="text-[11px] text-red-100">Pilih akun Admin atau Petugas FOS</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-red-100 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 text-sm">
          {/* Pilihan 3 Akun */}
          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700">
              Pilih Akun (3 Akun Terdaftar)
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {LOGIN_ACCOUNTS.map((acc) => {
                const isSelected = acc.id === selectedAccount.id;
                const Icon = acc.role === 'admin' ? UserCog : UserCheck;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handleSelectAccount(acc.id)}
                    className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-[#ec2028] bg-red-50/80 ring-2 ring-red-100'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon
                        className={`h-4 w-4 ${
                          isSelected ? 'text-[#ec2028]' : 'text-slate-500'
                        }`}
                      />
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                          acc.role === 'admin'
                            ? 'bg-slate-900 text-white'
                            : 'bg-red-100 text-[#c8141c]'
                        }`}
                      >
                        {acc.badge}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        isSelected ? 'text-[#c8141c]' : 'text-slate-900'
                      }`}
                    >
                      {acc.name}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              {selectedAccount.description}
            </p>
          </div>

          {/* Input PIN */}
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              PIN Akun ({selectedAccount.name})
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError('');
                }}
                placeholder={`Masukkan PIN ${selectedAccount.name}`}
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#ec2028] focus:ring-2 focus:ring-red-100"
              />
            </div>
            {error && <p className="mt-1.5 text-xs font-semibold text-rose-600">{error}</p>}
            <p className="mt-2 text-[11px] text-slate-400">
              PIN default — Admin: <strong className="text-slate-600">1122</strong> • Werren:{' '}
              <strong className="text-slate-600">2026</strong> • Helena:{' '}
              <strong className="text-slate-600">2027</strong>
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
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
              Masuk sebagai {selectedAccount.name}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
