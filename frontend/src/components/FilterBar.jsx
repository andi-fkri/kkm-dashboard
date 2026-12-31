import React from 'react';
import { Calendar, Filter, RefreshCw, RotateCcw, UserCheck, Users } from 'lucide-react';
import { ACTIVE_CSRS, AVAILABLE_YEARS, FOS_LIST, MONTH_OPTIONS } from '../config/constants';

export default function FilterBar({
  filters,
  csrList = ACTIVE_CSRS,
  fosList = FOS_LIST,
  onChangeFilter,
  onChangeYear,
  onResetFilters,
  onSync,
  isSyncing,
  lastSyncedAt
}) {
  const formattedSyncTime = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    : '-';

  const hasActiveFilter =
    filters.month !== 'ALL' ||
    filters.csr !== 'ALL' ||
    filters.fos !== 'ALL' ||
    filters.status !== 'ALL';

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Filter Tahun (2027 / 2026) */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Calendar className="h-3.5 w-3.5 text-[#ec2028]" />
              <span>Tahun</span>
            </label>
            <select
              value={filters.year}
              disabled={isSyncing}
              onChange={(e) => onChangeYear(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800 outline-none transition focus:border-[#ec2028] focus:bg-white focus:ring-2 focus:ring-red-100 disabled:opacity-60"
            >
              {AVAILABLE_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Bulan */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Calendar className="h-3.5 w-3.5 text-[#ec2028]" />
              <span>Bulan</span>
            </label>
            <select
              value={filters.month}
              onChange={(e) => onChangeFilter('month', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none transition focus:border-[#ec2028] focus:bg-white focus:ring-2 focus:ring-red-100"
            >
              <option value="ALL">Semua Bulan</option>
              {MONTH_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Nama CSR */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Users className="h-3.5 w-3.5 text-[#ec2028]" />
              <span>Nama CSR</span>
            </label>
            <select
              value={filters.csr}
              onChange={(e) => onChangeFilter('csr', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none transition focus:border-[#ec2028] focus:bg-white focus:ring-2 focus:ring-red-100"
            >
              <option value="ALL">Semua CSR</option>
              {csrList.map((csr) => (
                <option key={csr} value={csr}>
                  {csr}
                </option>
              ))}
            </select>
          </div>

          {/* Filter FOS */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <UserCheck className="h-3.5 w-3.5 text-[#ec2028]" />
              <span>Petugas FOS</span>
            </label>
            <select
              value={filters.fos}
              onChange={(e) => onChangeFilter('fos', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none transition focus:border-[#ec2028] focus:bg-white focus:ring-2 focus:ring-red-100"
            >
              <option value="ALL">Semua FOS</option>
              {fosList.map((fos) => (
                <option key={fos} value={fos}>
                  {fos}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Status */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Filter className="h-3.5 w-3.5 text-[#ec2028]" />
              <span>Status Kelengkapan</span>
            </label>
            <select
              value={filters.status}
              onChange={(e) => onChangeFilter('status', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none transition focus:border-[#ec2028] focus:bg-white focus:ring-2 focus:ring-red-100"
            >
              <option value="ALL">Semua Status</option>
              <option value="PENDING">Belum Lengkap (Merah)</option>
              <option value="DONE">Selesai (Done)</option>
            </select>
          </div>
        </div>

        {/* Tombol Reset & Sync Data */}
        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filter</span>
            </button>
          )}

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">
              Sync terakhir: <strong className="text-slate-600">{formattedSyncTime}</strong>
            </span>
            <button
              type="button"
              onClick={onSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Menyinkronkan...' : 'Sync Data'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
