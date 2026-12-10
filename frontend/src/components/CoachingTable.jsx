import React from 'react';
import { GraduationCap } from 'lucide-react';
import { DOC_KEYWORDS } from '../config/constants';

export default function CoachingTable({ coachingMatrix }) {
  const columns = [...DOC_KEYWORDS, 'Lainnya'];

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-1 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-[#ec2028]">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Analisis Fokus Coaching per CSR
            </h2>
            <p className="text-xs text-slate-500">
              Ekstraksi kata kunci dokumen bermasalah dari kolom CATATAN untuk prioritas pembinaan
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">CSR</th>
              <th className="px-4 py-3 text-center">Total Temuan</th>
              <th className="px-4 py-3 text-center">Belum Lengkap</th>
              {columns.map((kw) => (
                <th key={kw} className="px-3 py-3 text-center">
                  {kw}
                </th>
              ))}
              <th className="px-4 py-3">Fokus Coaching Utama</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {coachingMatrix.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 4} className="px-4 py-8 text-center text-slate-400">
                  Tidak ada data untuk dianalisis.
                </td>
              </tr>
            ) : (
              coachingMatrix.map((row) => (
                <tr key={row.csr} className="transition hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-900">
                    {row.csr}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-800">
                    {row.total}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {row.pending > 0 ? (
                      <span className="inline-flex rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-700">
                        {row.pending}
                      </span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  {columns.map((kw) => {
                    const count = row.keywords[kw] || 0;
                    return (
                      <td key={kw} className="px-3 py-3 text-center">
                        {count > 0 ? (
                          <span
                            className={`inline-flex min-w-[24px] justify-center rounded-md px-1.5 py-0.5 font-bold ${
                              count >= 2
                                ? 'bg-red-100 text-[#c8141c]'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {count}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-800">
                      {row.topIssue}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
