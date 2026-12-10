import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search, TableProperties } from 'lucide-react';
import { calcSlaDays, formatDateId } from '../utils/analytics';

function formatDateTwoLines(isoStr) {
  const text = formatDateId(isoStr);
  if (!text || text === '-') return '-';
  const parts = text.split(' ');
  if (parts.length < 3) return text;
  const year = parts[parts.length - 1];
  const dayMonth = parts.slice(0, -1).join(' ');
  return (
    <>
      <span className="block whitespace-nowrap">{dayMonth}</span>
      <span className="block whitespace-nowrap text-[11px] text-slate-500">{year}</span>
    </>
  );
}

export default function TransactionsTable({
  records,
  isAdmin,
  onMarkDone,
  updatingId
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const searchedRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...records].sort((a, b) => {
      const dateA = a.tglBerkas || a.tglDikembalikan || '';
      const dateB = b.tglBerkas || b.tglDikembalikan || '';
      return dateB.localeCompare(dateA);
    });
    if (!q) return sorted;
    return sorted.filter((r) =>
      [
        r.msisdn,
        r.caseType,
        r.catatan,
        r.csrAlias,
        r.petugasCsr,
        r.fos,
        r.ket,
        r.bulan,
        r.tglBerkas,
        r.tglDikembalikan,
        formatDateId(r.tglBerkas),
        formatDateId(r.tglDikembalikan)
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [records, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(searchedRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRecords = searchedRecords.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setPage(1);
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Header & Search */}
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <TableProperties className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Detail Transaksi KKM
            </h2>
            <p className="text-xs text-slate-500">
              Menampilkan {searchedRecords.length} transaksi dari seluruh sheet CSR aktif
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari MSISDN, CSR, Case, Catatan..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-medium text-slate-800 outline-none transition focus:border-[#ec2028] focus:bg-white focus:ring-2 focus:ring-red-100"
          />
        </div>
      </div>

      {/* Tampilan Mobile / Tablet (Tanpa Scroll Samping) */}
      <div className="divide-y divide-slate-100 lg:hidden">
        {pagedRecords.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-slate-400">
            Tidak ada transaksi yang cocok dengan pencarian atau filter.
          </div>
        ) : (
          pagedRecords.map((item) => {
            const sla =
              typeof item.slaDays === 'number'
                ? item.slaDays
                : calcSlaDays(item.tglBerkas, item.tglDikembalikan);
            const isUpdating = updatingId === item.id;

            return (
              <div
                key={item.id}
                className={`space-y-2 p-4 text-xs ${item.isRed ? 'bg-red-50/35' : 'bg-white'}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">{item.csrAlias || item.sheetName}</span>
                    {item.fos && <span className="ml-2 text-slate-500">• FOS: {item.fos}</span>}
                  </div>
                  {item.isRed ? (
                    <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                      PENDING
                    </span>
                  ) : item.ket ? (
                    <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      {item.ket}
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      Lengkap
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.isRed ? (
                    <span className="inline-block rounded-md bg-[#ea4335] px-2.5 py-1 font-mono font-bold text-white">
                      {item.msisdn}
                    </span>
                  ) : (
                    <span className="font-mono font-semibold text-slate-900">{item.msisdn}</span>
                  )}
                  <span className="font-medium text-slate-700">{item.caseType || '-'}</span>
                  {sla !== null && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      SLA {sla} hr
                    </span>
                  )}
                </div>

                <p className="text-slate-600">{item.catatan || '-'}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    Berkas: {formatDateId(item.tglBerkas)} • Kembali: {formatDateId(item.tglDikembalikan)}
                  </span>
                  {isAdmin && item.isRed && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => onMarkDone(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{isUpdating ? '...' : 'DONE'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Tabel Desktop Fit Tanpa Scroll Samping */}
      <div className="hidden lg:block">
        <table className="w-full table-auto divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 xl:text-[11px]">
            <tr>
              <th className="whitespace-nowrap px-2.5 py-3 xl:px-3">Tgl Berkas</th>
              <th className="whitespace-nowrap px-2.5 py-3 xl:px-3">Tgl Kembali</th>
              <th className="whitespace-nowrap px-2 py-3 text-center">SLA</th>
              <th className="whitespace-nowrap px-2.5 py-3 xl:px-3">MSSISDN</th>
              <th className="px-2.5 py-3 xl:px-3">Case</th>
              <th className="px-2.5 py-3 xl:px-3">Catatan Kekurangan</th>
              <th className="px-2.5 py-3 xl:px-3">Petugas (CSR)</th>
              <th className="px-2.5 py-3 xl:px-3">FOS</th>
              <th className="px-2.5 py-3 xl:px-3">KET</th>
              {isAdmin && <th className="px-2.5 py-3 text-right xl:px-3">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {pagedRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={isAdmin ? 10 : 9}
                  className="px-4 py-10 text-center text-slate-400"
                >
                  Tidak ada transaksi yang cocok dengan pencarian atau filter.
                </td>
              </tr>
            ) : (
              pagedRecords.map((item) => {
                const sla =
                  typeof item.slaDays === 'number'
                    ? item.slaDays
                    : calcSlaDays(item.tglBerkas, item.tglDikembalikan);
                const isUpdating = updatingId === item.id;

                return (
                  <tr
                    key={item.id}
                    className={`align-middle transition ${item.isRed ? 'bg-red-50/35 hover:bg-red-50/60' : 'hover:bg-slate-50'}`}
                  >
                    <td className="whitespace-nowrap px-2.5 py-2.5 text-slate-700 xl:px-3">
                      {formatDateId(item.tglBerkas)}
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-2.5 text-slate-700 xl:px-3">
                      {formatDateId(item.tglDikembalikan)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-center">
                      {sla !== null ? (
                        <span className="inline-block whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          {sla} hr
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-2.5 xl:px-3">
                      {item.isRed ? (
                        <span className="inline-block whitespace-nowrap rounded-md bg-[#ea4335] px-2 py-1 font-mono font-bold text-white">
                          {item.msisdn}
                        </span>
                      ) : (
                        <span className="whitespace-nowrap font-mono font-semibold text-slate-900">
                          {item.msisdn}
                        </span>
                      )}
                    </td>
                    <td className="break-words px-2.5 py-2.5 font-medium text-slate-800 xl:px-3">
                      {item.caseType || '-'}
                    </td>
                    <td className="break-words px-2.5 py-2.5 text-slate-600 xl:px-3">
                      {item.catatan || '-'}
                    </td>
                    <td className="break-words px-2.5 py-2.5 xl:px-3">
                      <div className="font-bold text-slate-900">{item.csrAlias || item.sheetName}</div>
                      {item.petugasCsr && item.petugasCsr !== item.csrAlias && (
                        <div className="text-[10px] text-slate-400">{item.petugasCsr}</div>
                      )}
                    </td>
                    <td className="break-words px-2.5 py-2.5 text-slate-600 xl:px-3">
                      {item.fos || '-'}
                    </td>
                    <td className="px-2.5 py-2.5 xl:px-3">
                      {item.isRed ? (
                        <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                          PENDING
                        </span>
                      ) : item.ket ? (
                        <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          {item.ket}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          Lengkap
                        </span>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="px-2.5 py-2.5 text-right xl:px-3">
                        {item.isRed ? (
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => onMarkDone(item)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{isUpdating ? '...' : 'DONE'}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] font-medium text-slate-400">Selesai</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

                          {/* Pagination */}
                          {totalPages > 1 && (
                            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
                              <span className="text-slate-500">
                                Halaman <strong>{safePage}</strong> dari <strong>{totalPages}</strong>
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={safePage <= 1}
                                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                                >
                                  Sebelumnya
                                </button>
                                <button
                                  type="button"
                                  disabled={safePage >= totalPages}
                                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                                >
                                  Berikutnya
                                </button>
                              </div>
                            </div>
                          )}
                        </section>
                        );
}
