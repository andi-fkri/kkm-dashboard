import React, { useEffect, useMemo, useState } from 'react';
import { PlusCircle, X } from 'lucide-react';
import { ACTIVE_CSRS, COMMON_CASES, DOC_KEYWORDS, FOS_LIST } from '../config/constants';
import { normalizeMsisdn62 } from '../utils/analytics';

export default function InputFindingModal({
  isOpen,
  defaultFos,
  csrList = ACTIVE_CSRS,
  fosList = FOS_LIST,
  csrFullNames = {},
  csrOptions = [],
  caseOptions = [],
  onClose,
  onSubmit,
  isSubmitting
}) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const availableCsrs = useMemo(
    () => (csrList.length > 0 ? csrList : ACTIVE_CSRS),
    [csrList]
  );
  const availableFos = useMemo(
    () => (fosList.length > 0 ? fosList : FOS_LIST),
    [fosList]
  );
  const availableCases = useMemo(
    () => (caseOptions.length > 0 ? caseOptions : COMMON_CASES),
    [caseOptions]
  );

  const [isCustomCase, setIsCustomCase] = useState(false);
  const [form, setForm] = useState({
    sheetName: availableCsrs[0],
    tglBerkas: todayIso,
    tglDikembalikan: todayIso,
    msisdn: '',
    caseType: availableCases[0] || '',
    catatan: '',
    petugasCsr: csrFullNames[availableCsrs[0]] || availableCsrs[0],
    fos: availableFos.includes(defaultFos) ? defaultFos : availableFos[0],
    isIncomplete: true
  });

  useEffect(() => {
    if (!isOpen) return;
    setIsCustomCase(false);
    setForm((prev) => {
      const targetSheet = availableCsrs.includes(prev.sheetName)
        ? prev.sheetName
        : availableCsrs[0];
      const syncedCsrName = csrFullNames[targetSheet] || targetSheet;
      const syncedCase =
        availableCases.includes(prev.caseType) ? prev.caseType : (availableCases[0] || '');
      const syncedFos = availableFos.includes(defaultFos)
        ? defaultFos
        : availableFos.includes(prev.fos)
          ? prev.fos
          : availableFos[0];
      return {
        ...prev,
        sheetName: targetSheet,
        fos: syncedFos,
        petugasCsr: syncedCsrName,
        caseType: syncedCase
      };
    });
  }, [isOpen, defaultFos, csrFullNames, availableCsrs, availableFos, availableCases]);

  if (!isOpen) return null;

  const handleCsrChange = (val) => {
    setForm((prev) => ({
      ...prev,
      sheetName: val,
      petugasCsr: csrFullNames[val] || val
    }));
  };

  const handleAppendKeyword = (kw) => {
    setForm((prev) => {
      const current = prev.catatan.trim();
      if (!current) return { ...prev, catatan: kw };
      if (current.toLowerCase().includes(kw.toLowerCase())) return prev;
      return { ...prev, catatan: `${current}, ${kw}` };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const normalizedMsisdn = normalizeMsisdn62(form.msisdn);
    if (!normalizedMsisdn) return;
    await onSubmit({
      ...form,
      msisdn: normalizedMsisdn,
      ket: form.isIncomplete ? '' : 'DONE'
    });
    setForm((prev) => ({
      ...prev,
      msisdn: '',
      catatan: ''
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-[#ec2028] to-[#b91c1c] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-5 w-5" />
            <h3 className="text-base font-bold">Input Temuan KKM Baru</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-red-100 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 text-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Sheet / Nama CSR *
              </label>
              <select
                value={form.sheetName}
                onChange={(e) => handleCsrChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium outline-none focus:border-[#ec2028] focus:bg-white"
              >
                {availableCsrs.map((csr) => (
                  <option key={csr} value={csr}>
                    {csr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Petugas (CSR) Lengkap
              </label>
              <input
                type="text"
                list="csr-fullname-list"
                value={form.petugasCsr}
                onChange={(e) => setForm({ ...form, petugasCsr: e.target.value })}
                placeholder="Nama lengkap CSR"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ec2028]"
              />
              <datalist id="csr-fullname-list">
                {(csrOptions.length > 0 ? csrOptions : Object.values(csrFullNames)).map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tanggal Berkas *
              </label>
              <input
                type="date"
                required
                value={form.tglBerkas}
                onChange={(e) => setForm({ ...form, tglBerkas: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ec2028]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tanggal Dikembalikan *
              </label>
              <input
                type="date"
                required
                value={form.tglDikembalikan}
                onChange={(e) => setForm({ ...form, tglDikembalikan: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ec2028]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                MSSISDN Pelanggan *
              </label>
              <input
                type="text"
                required
                value={form.msisdn}
                onChange={(e) => setForm({ ...form, msisdn: e.target.value })}
                onBlur={(e) => {
                  const normalized = normalizeMsisdn62(e.target.value);
                  if (normalized) setForm((prev) => ({ ...prev, msisdn: normalized }));
                }}
                placeholder="Contoh: 628114301234"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm outline-none focus:border-[#ec2028]"
              />
              <p className="mt-1 text-[10px] text-slate-400">
                Otomatis dikonversi ke format awalan 62 (62xxxxxxx).
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Jenis Case *
              </label>
              {!isCustomCase ? (
                <select
                  required
                  value={form.caseType}
                  onChange={(e) => {
                    if (e.target.value === '__CUSTOM__') {
                      setIsCustomCase(true);
                      setForm({ ...form, caseType: '' });
                    } else {
                      setForm({ ...form, caseType: e.target.value });
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium outline-none focus:border-[#ec2028] focus:bg-white"
                >
                  {availableCases.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__CUSTOM__">+ Ketik Case Lainnya...</option>
                </select>
              ) : (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    autoFocus
                    value={form.caseType}
                    onChange={(e) => setForm({ ...form, caseType: e.target.value })}
                    placeholder="Ketik jenis case"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ec2028]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomCase(false);
                      setForm({ ...form, caseType: availableCases[0] || '' });
                    }}
                    className="shrink-0 rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    List
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Catatan Kekurangan Dokumen
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {DOC_KEYWORDS.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => handleAppendKeyword(kw)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-[#ec2028]"
                >
                  + {kw}
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })}
              placeholder="Contoh: Form PSB belum tanda tangan & KTP Reader buram"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ec2028]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Petugas FOS *
              </label>
              <select
                value={form.fos}
                onChange={(e) => setForm({ ...form, fos: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium outline-none focus:border-[#ec2028] focus:bg-white"
              >
                {availableFos.map((fos) => (
                  <option key={fos} value={fos}>
                    {fos}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-[#c8141c]">
                <input
                  type="checkbox"
                  checked={form.isIncomplete}
                  onChange={(e) => setForm({ ...form, isIncomplete: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#ec2028]"
                />
                <span>Tandai Sel Merah (Belum Lengkap)</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-[#ec2028] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#c8141c] disabled:opacity-60"
            >
              {isSubmitting ? 'Menyimpan ke Sheets...' : 'Simpan Temuan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
