import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import Header from './components/Header';
import FilterBar from './components/FilterBar';
import KpiCards from './components/KpiCards';
import ChartsSection from './components/ChartsSection';
import ReminderPanel from './components/ReminderPanel';
import CoachingTable from './components/CoachingTable';
import TransactionsTable from './components/TransactionsTable';
import InputFindingModal from './components/InputFindingModal';
import LoginScreen from './components/LoginScreen';
import SettingsModal from './components/SettingsModal';
import {
  ACTIVE_CSRS,
  COMMON_CASES,
  DEFAULT_FOS_NAME,
  LOGIN_ACCOUNTS,
  STORAGE_KEYS,
  getDefaultMonitoringYear,
  getFosListForYear
} from './config/constants';
import {
  createKkmFinding,
  fetchKkmData,
  getCachedKkmSnapshot,
  getGasWebAppUrl,
  markKkmDone,
  saveCachedKkmSnapshot,
  setGasWebAppUrl
} from './services/kkmApi';
import {
  calcSlaDays,
  computeDashboardStats,
  getMonthNameFromIso,
  isAllowedCaseCode
} from './utils/analytics';

export default function App() {
  const [currentAccountId, setCurrentAccountId] = useState(() => {
    try {
      // Hapus sisa sesi lama di localStorage agar selalu mewajibkan login saat akses baru
      localStorage.removeItem(STORAGE_KEYS.AUTH_ROLE);
      localStorage.removeItem(STORAGE_KEYS.AUTH_ACCOUNT);
      const savedId = sessionStorage.getItem(STORAGE_KEYS.AUTH_ACCOUNT);
      return savedId && LOGIN_ACCOUNTS.some((a) => a.id === savedId) ? savedId : '';
    } catch {
      return '';
    }
  });

  const [filters, setFilters] = useState(() => ({
    year: getDefaultMonitoringYear(),
    month: 'ALL',
    csr: 'ALL',
    fos: 'ALL',
    status: 'ALL'
  }));

  const [initialSnapshot] = useState(() =>
    currentAccountId ? getCachedKkmSnapshot(getDefaultMonitoringYear()) : null
  );
  const [records, setRecords] = useState(() => initialSnapshot?.data || []);
  const [sheetStats, setSheetStats] = useState(() => initialSnapshot?.sheetStats || []);
  const [sheetMeta, setSheetMeta] = useState(
    () => initialSnapshot?.meta || { csrFullNames: {}, csrOptions: [], caseOptions: [] }
  );
  const [connectionMode, setConnectionMode] = useState(
    () => initialSnapshot?.mode || (getGasWebAppUrl() ? 'live' : 'demo')
  );
  const [syncError, setSyncError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState(() => initialSnapshot?.syncedAt || null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [toast, setToast] = useState(null);
  const skipNextMountSyncRef = useRef(false);
  const activeSyncYearRef = useRef(filters.year);

  const currentAccount = useMemo(
    () => LOGIN_ACCOUNTS.find((a) => a.id === currentAccountId) || null,
    [currentAccountId]
  );

  const role = currentAccount ? 'admin' : 'viewer';
  const fosName = currentAccount?.defaultFos || DEFAULT_FOS_NAME;

  const [showInputModal, setShowInputModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const loadData = useCallback(
    async ({ silent = false, fresh = false, year } = {}) => {
      const targetYear = year || activeSyncYearRef.current || getDefaultMonitoringYear();
      activeSyncYearRef.current = targetYear;
      setIsSyncing(true);
      setSyncError('');
      try {
        const result = await fetchKkmData({ fresh, year: targetYear });
        if (activeSyncYearRef.current !== targetYear) {
          return false;
        }
        setRecords(result.data);
        setSheetStats(result.sheetStats || []);
        setSheetMeta(result.meta || { csrFullNames: {}, csrOptions: [], caseOptions: [] });
        setConnectionMode(result.mode);
        setLastSyncedAt(result.syncedAt);
        if (!silent) {
          showToast(
            'success',
            result.mode === 'live'
              ? `Berhasil sinkronisasi ${result.data.length} data (${targetYear}) dari Google Sheets.`
              : `Memuat ${result.data.length} data simulasi ${targetYear} (Mode Demo).`
          );
        }
        return true;
      } catch (err) {
        const msg = err.message || 'Gagal mengambil data KKM.';
        setSyncError(msg);
        showToast('error', msg);
        return false;
      } finally {
        setIsSyncing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (currentAccountId) {
      if (skipNextMountSyncRef.current) {
        skipNextMountSyncRef.current = false;
        return;
      }
      loadData({ silent: true, fresh: false, year: activeSyncYearRef.current });
    }
  }, [currentAccountId, loadData]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const recordMonth = (r.bulan || getMonthNameFromIso(r.tglBerkas) || '').toUpperCase();
      if (filters.month !== 'ALL' && recordMonth !== filters.month) {
        return false;
      }
      const csr = r.csrAlias || r.sheetName || '';
      if (filters.csr !== 'ALL' && csr.toLowerCase() !== filters.csr.toLowerCase()) {
        return false;
      }
      const fos = String(r.fos || '').trim();
      if (filters.fos !== 'ALL' && fos.toLowerCase() !== filters.fos.toLowerCase()) {
        return false;
      }
      if (filters.status === 'PENDING' && !r.isRed) {
        return false;
      }
      if (filters.status === 'DONE' && r.isRed) {
        return false;
      }
      return true;
    });
  }, [records, filters]);

  const activeFosList = useMemo(
    () => getFosListForYear(filters.year),
    [filters.year]
  );

  const activeCsrs = useMemo(() => {
    if (Array.isArray(sheetMeta?.activeCsrs) && sheetMeta.activeCsrs.length > 0) {
      return sheetMeta.activeCsrs;
    }
    const fromStats = (sheetStats || [])
      .filter((s) => s.found !== false && s.sheetName && !s.sheetName.toLowerCase().includes('indihome'))
      .map((s) => s.sheetName);
    if (fromStats.length > 0) {
      return fromStats;
    }
    if (records.length > 0) {
      return Array.from(new Set(records.map((r) => r.csrAlias || r.sheetName).filter(Boolean)));
    }
    return ACTIVE_CSRS;
  }, [sheetMeta, sheetStats, records]);

  const stats = useMemo(
    () => computeDashboardStats(filteredRecords, filters.csr, activeCsrs),
    [filteredRecords, filters.csr, activeCsrs]
  );
  const totalPendingAll = useMemo(() => records.filter((r) => Boolean(r.isRed)).length, [records]);

  const csrFullNames = useMemo(() => {
    const map = { ...(sheetMeta?.csrFullNames || {}) };
    for (const r of records) {
      const alias = r.csrAlias || r.sheetName;
      const full = String(r.petugasCsr || '').trim();
      if (alias && full && (!map[alias] || full.length > map[alias].length)) {
        map[alias] = full;
      }
    }
    return map;
  }, [records, sheetMeta]);

  const csrOptions = useMemo(() => {
    const seen = new Set();
    const list = [];
    const add = (val) => {
      const v = String(val || '').trim();
      if (v && !seen.has(v)) {
        seen.add(v);
        list.push(v);
      }
    };
    (sheetMeta?.csrOptions || []).forEach(add);
    Object.values(csrFullNames).forEach(add);
    records.forEach((r) => add(r.petugasCsr));
    return list;
  }, [records, sheetMeta, csrFullNames]);

  const caseOptions = useMemo(() => {
    const seenNormalized = new Set();
    const list = [];
    const normalizeKey = (v) => String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const add = (val) => {
      const v = String(val || '').trim();
      const key = normalizeKey(v);
      if (v && isAllowedCaseCode(v) && !seenNormalized.has(key)) {
        seenNormalized.add(key);
        list.push(v);
      }
    };
    // Prioritaskan pilihan dropdown langsung dari Google Spreadsheet, lalu lengkapi dengan daftar standar
    (sheetMeta?.caseOptions || []).forEach(add);
    COMMON_CASES.forEach(add);
    return list;
  }, [sheetMeta]);

  const handleChangeFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleChangeYear = async (newYear) => {
    activeSyncYearRef.current = newYear;
    setFilters({
      year: newYear,
      month: 'ALL',
      csr: 'ALL',
      fos: 'ALL',
      status: 'ALL'
    });

    const cached = getCachedKkmSnapshot(newYear);
    if (cached) {
      setRecords(cached.data || []);
      setSheetStats(cached.sheetStats || []);
      setSheetMeta(cached.meta || { csrFullNames: {}, csrOptions: [], caseOptions: [] });
      setConnectionMode(cached.mode || 'demo');
      setLastSyncedAt(cached.syncedAt || null);
      await loadData({ silent: true, fresh: false, year: newYear });
    } else {
      setRecords([]);
      setSheetStats([]);
      setSheetMeta({ csrFullNames: {}, csrOptions: [], caseOptions: [] });
      await loadData({ silent: false, fresh: false, year: newYear });
    }
  };

  const handleResetFilters = () => {
    setFilters((prev) => ({
      year: prev.year,
      month: 'ALL',
      csr: 'ALL',
      fos: 'ALL',
      status: 'ALL'
    }));
  };

  const handleLoginSuccess = async (account) => {
    setIsLoggingIn(true);
    try {
      const targetYear = getDefaultMonitoringYear();
      activeSyncYearRef.current = targetYear;
      setFilters({
        year: targetYear,
        month: 'ALL',
        csr: 'ALL',
        fos: 'ALL',
        status: 'ALL'
      });
      await loadData({ silent: false, fresh: false, year: targetYear });
      skipNextMountSyncRef.current = true;
      setCurrentAccountId(account.id);
      try {
        sessionStorage.setItem(STORAGE_KEYS.AUTH_ACCOUNT, account.id);
        sessionStorage.setItem(STORAGE_KEYS.FOS_NAME, account.defaultFos);
      } catch {
        // ignore
      }
      const label = account.role === 'admin' ? 'Admin' : `FOS (${account.name})`;
      showToast('success', `Selamat datang, ${label}. Data tahun ${targetYear} berhasil disinkronkan.`);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setCurrentAccountId('');
    setRecords([]);
    const resetYear = getDefaultMonitoringYear();
    activeSyncYearRef.current = resetYear;
    setFilters({
      year: resetYear,
      month: 'ALL',
      csr: 'ALL',
      fos: 'ALL',
      status: 'ALL'
    });
    try {
      sessionStorage.removeItem(STORAGE_KEYS.AUTH_ACCOUNT);
      sessionStorage.removeItem(STORAGE_KEYS.FOS_NAME);
      localStorage.removeItem(STORAGE_KEYS.AUTH_ROLE);
      localStorage.removeItem(STORAGE_KEYS.AUTH_ACCOUNT);
    } catch {
      // ignore
    }
  };

  const handleCreateFinding = async (formPayload) => {
    setIsSubmitting(true);
    try {
      const payload = {
        ...formPayload,
        year: filters.year,
        csrAlias: formPayload.sheetName,
        bulan: getMonthNameFromIso(formPayload.tglBerkas),
        isRed: Boolean(formPayload.isIncomplete),
        slaDays: calcSlaDays(formPayload.tglBerkas, formPayload.tglDikembalikan)
      };

      const res = await createKkmFinding(payload);
      const created = res.record;
      setRecords((prev) => {
        const next = [created, ...prev];
        if (connectionMode === 'live') {
          saveCachedKkmSnapshot(
            {
              mode: 'live',
              year: filters.year,
              syncedAt: new Date().toISOString(),
              sheetStats,
              meta: sheetMeta,
              data: next
            },
            filters.year
          );
        }
        return next;
      });
      setShowInputModal(false);
      showToast(
        'success',
        res.mode === 'live'
          ? `Temuan baru untuk ${created.sheetName} berhasil disimpan ke Google Spreadsheet ${filters.year}!`
          : `Temuan baru untuk ${created.sheetName} ditambahkan (Mode Demo Lokal).`
      );
    } catch (err) {
      showToast('error', err.message || 'Gagal menyimpan temuan baru.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkDone = async (item) => {
    setUpdatingId(item.id);
    try {
      const res = await markKkmDone({
        year: filters.year,
        sheetName: item.sheetName || item.csrAlias,
        msisdn: item.msisdn,
        caseType: item.caseType,
        rowIndex: item.rowIndex
      });

      setRecords((prev) => {
        const next = prev.map((r) =>
          r.id === item.id
            ? { ...r, isRed: false, ket: 'DONE' }
            : r
        );
        if (connectionMode === 'live') {
          saveCachedKkmSnapshot(
            {
              mode: 'live',
              year: filters.year,
              syncedAt: new Date().toISOString(),
              sheetStats,
              meta: sheetMeta,
              data: next
            },
            filters.year
          );
        }
        return next;
      });

      showToast(
        'success',
        res.mode === 'live'
          ? `Berkas ${item.msisdn} (${item.csrAlias}) ditandai DONE di Google Spreadsheet ${filters.year}!`
          : `Berkas ${item.msisdn} (${item.csrAlias}) ditandai DONE (Mode Demo Lokal).`
      );
    } catch (err) {
      showToast('error', err.message || 'Gagal memperbarui status berkas.');
    } finally {
      setUpdatingId('');
    }
  };

  const handleSaveGasUrl = async (newUrl) => {
    setGasWebAppUrl(newUrl);
    setShowSettingsModal(false);
    await loadData({ silent: false, fresh: true, year: filters.year });
  };

  if (!currentAccount) {
    return (
      <>
        <LoginScreen onLogin={handleLoginSuccess} isLoggingIn={isLoggingIn} />
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-2.5 rounded-xl border bg-white px-4 py-3 text-xs font-semibold shadow-xl">
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            ) : toast.type === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-sky-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <span className="text-slate-800">{toast.message}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <Header
        role={role}
        currentAccount={currentAccount}
        fosName={fosName}
        onLogout={handleLogout}
        onOpenInputModal={() => setShowInputModal(true)}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {/* Banner error jika sinkronisasi ke Google Apps Script gagal */}
        {syncError && (
          <div className="flex flex-col gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <span className="font-bold">{syncError}</span>
                <p className="mt-0.5 text-[11px] text-rose-700">
                  Jika muncul error HTTP 403, pastikan di Google Apps Script pengaturan{' '}
                  <strong>Who has access (Siapa yang memiliki akses)</strong> diatur ke{' '}
                  <strong>Anyone (Siapa saja)</strong> dan sudah di-deploy ke versi terbaru.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100"
              >
                Cek URL API
              </button>
              <button
                type="button"
                onClick={() => loadData({ silent: false, fresh: true, year: filters.year })}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-rose-700"
              >
                Coba Sync Ulang
              </button>
            </div>
          </div>
        )}

        {/* Banner info hanya jika URL Apps Script memang belum diisi */}
        {!syncError && connectionMode === 'demo' && !getGasWebAppUrl() && (
          <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Anda sedang melihat <strong>Mode Demo</strong> dengan data simulasi GraPARI Manado.
                Hubungkan URL Web App Google Apps Script untuk mengambil data langsung dari Spreadsheet.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="shrink-0 self-start rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-amber-700 sm:self-auto"
            >
              Hubungkan Google Sheets
            </button>
          </div>
        )}

        {/* Filter & Sync Controls */}
        <FilterBar
          filters={filters}
          csrList={activeCsrs}
          fosList={activeFosList}
          onChangeFilter={handleChangeFilter}
          onChangeYear={handleChangeYear}
          onResetFilters={handleResetFilters}
          onSync={() => loadData({ silent: false, fresh: true, year: filters.year })}
          isSyncing={isSyncing}
          lastSyncedAt={lastSyncedAt}
        />

        {/* 4 KPI Cards */}
        <KpiCards stats={stats} />

        {/* 3 Grafik Interaktif */}
        <ChartsSection stats={stats} />

        {/* Panel Warning & Reminder Prioritas (Berkas Merah) */}
        <ReminderPanel
          pendingItems={stats.pendingRedItems}
          totalPendingAll={totalPendingAll}
          onResetFilters={handleResetFilters}
          isAdmin={role === 'admin'}
          onMarkDone={handleMarkDone}
          updatingId={updatingId}
        />

        {/* Tabel Analisis Fokus Coaching */}
        <CoachingTable coachingMatrix={stats.coachingMatrix} />

        {/* Tabel Detail Transaksi */}
        <TransactionsTable
          records={filteredRecords}
          isAdmin={role === 'admin'}
          onMarkDone={handleMarkDone}
          updatingId={updatingId}
        />
      </main>

      {/* Modals */}
      <InputFindingModal
        isOpen={showInputModal}
        defaultFos={fosName}
        csrList={activeCsrs}
        fosList={activeFosList}
        csrFullNames={csrFullNames}
        csrOptions={csrOptions}
        caseOptions={caseOptions}
        onClose={() => setShowInputModal(false)}
        onSubmit={handleCreateFinding}
        isSubmitting={isSubmitting}
      />

      <SettingsModal
        isOpen={showSettingsModal}
        currentUrl={getGasWebAppUrl()}
        sheetStats={sheetStats}
        onClose={() => setShowSettingsModal(false)}
        onSaveUrl={handleSaveGasUrl}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-2.5 rounded-xl border bg-white px-4 py-3 text-xs font-semibold shadow-xl">
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          ) : toast.type === 'info' ? (
            <Info className="h-4 w-4 shrink-0 text-sky-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <span className="text-slate-800">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
