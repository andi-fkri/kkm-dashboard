import React, { useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import {
  AlertOctagon,
  CheckCircle2,
  ImageDown,
  Send,
  ShieldAlert
} from 'lucide-react';
import {
  buildTelegramReminderUrl,
  buildWhatsAppReminder,
  formatDateId,
  getTelegramUsername
} from '../utils/analytics';

export default function ReminderPanel({
  pendingItems,
  totalPendingAll = pendingItems.length,
  onResetFilters,
  isAdmin,
  onMarkDone,
  updatingId
}) {
  const [isDownloading, setIsDownloading] = useState(false);
  const panelRef = useRef(null);

  // Kelompokkan item merah per CSR untuk link chat Telegram reminder per CSR
  const groupedByCsr = useMemo(() => {
    const map = {};
    for (const item of pendingItems) {
      const csr = item.csrAlias || item.sheetName || 'CSR';
      if (!map[csr]) map[csr] = [];
      map[csr].push(item);
    }
    return Object.entries(map).sort((a, b) => b[1].length - a[1].length);
  }, [pendingItems]);

  const copyReminderSilently = (csrName, items) => {
    try {
      const text = buildWhatsAppReminder(csrName, items);
      navigator.clipboard?.writeText(text);
    } catch {
      // Abaikan jika browser membatasi clipboard
    }
  };

  const handleDownloadWarningImage = async () => {
    if (!panelRef.current || isDownloading) return;
    setIsDownloading(true);
    try {
      const canvas = await html2canvas(panelRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        scrollX: 0,
        scrollY: -window.scrollY
      });
      const dataUrl = canvas.toDataURL('image/png');
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const yyyy = now.getFullYear();

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `warning-kkm-grapari-manado-${dd}-${mm}-${yyyy}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      window.alert(`Gagal membuat gambar warning: ${err?.message || err}`);
    } finally {
      setIsDownloading(false);
    }
  };

  if (pendingItems.length === 0) {
    return (
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-emerald-900">
                Tidak Ada Berkas KKM Belum Lengkap pada Filter Aktif
              </h2>
              <p className="text-xs text-emerald-700">
                {totalPendingAll > 0
                  ? `Terdapat ${totalPendingAll} berkas merah di luar filter saat ini.`
                  : 'Seluruh dokumen pada filter aktif sudah lengkap dan berstatus DONE.'}
              </p>
            </div>
          </div>
          {totalPendingAll > 0 && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="self-start rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-800 sm:self-auto"
            >
              Tampilkan Semua ({totalPendingAll})
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section ref={panelRef} className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
      {/* Banner Peringatan Prioritas */}
      <div className="flex flex-col gap-3 border-b border-red-200 bg-gradient-to-r from-[#ec2028] to-[#b91c1c] px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <AlertOctagon className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight">
                Warning & Reminder Berkas Belum Lengkap
              </h2>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#ec2028]">
                {pendingItems.length} Berkas Merah
              </span>
              {totalPendingAll > pendingItems.length && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white underline-offset-2 transition hover:bg-white/30 hover:underline"
                >
                  dari total {totalPendingAll} di Spreadsheet (Tampilkan Semua)
                </button>
              )}
            </div>
            <p className="mt-0.5 text-xs text-red-100">
              Daftar sel kolom C (MSSISDN) berwarna merah yang memerlukan tindak lanjut segera dari CSR.
            </p>
          </div>
        </div>

        <button
          type="button"
          data-html2canvas-ignore="true"
          disabled={isDownloading}
          onClick={handleDownloadWarningImage}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#ec2028] shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <ImageDown className="h-4 w-4" />
          <span>{isDownloading ? 'Membuat Gambar...' : 'Download Warning (Gambar)'}</span>
        </button>
      </div>

      {/* Link Chat Telegram Reminder per CSR */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-red-50/40 px-5 py-3">
        <span className="text-xs font-bold text-slate-600">Kirim Reminder Telegram per CSR:</span>
        {groupedByCsr.map(([csr, items]) => {
          const tgUrl = buildTelegramReminderUrl(csr, items);
          const tgUsername = getTelegramUsername(csr, items?.[0]?.petugasCsr);
          return (
            <a
              key={csr}
              href={tgUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => copyReminderSilently(csr, items)}
              title={tgUsername ? `Buka chat Telegram @${tgUsername}` : `Kirim reminder Telegram ke ${csr}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700"
            >
              <Send className="h-3.5 w-3.5 text-sky-500" />
              <span>
                {csr} ({items.length})
              </span>
              {tgUsername && (
                <span className="text-[10px] font-medium text-slate-400">@{tgUsername}</span>
              )}
            </a>
          );
        })}
      </div>

      {/* Tabel Prioritas Berkas Merah */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">CSR</th>
              <th className="px-4 py-3">MSISDN (Status Merah)</th>
              <th className="px-4 py-3">Case</th>
              <th className="px-4 py-3">Kekurangan Dokumen (Catatan)</th>
              <th className="px-4 py-3">Tgl Dikembalikan</th>
              <th className="px-4 py-3">Umur Pending</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {pendingItems.map((item) => {
              const csrName = item.csrAlias || item.sheetName;
              const isUpdating = updatingId === item.id;
              const ageDays = item.ageDays ?? 0;

              return (
                <tr key={item.id} className="transition hover:bg-red-50/30">
                  <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-900">
                    {csrName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ea4335] px-2.5 py-1 font-mono text-xs font-bold text-white shadow-xs">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {item.msisdn}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                    {item.caseType || '-'}
                  </td>
                  <td className="max-w-xs px-4 py-3 text-slate-700">
                    {item.catatan || <span className="italic text-slate-400">Tidak ada catatan</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {formatDateId(item.tglDikembalikan)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        ageDays >= 7
                          ? 'bg-rose-100 text-rose-800'
                          : ageDays >= 3
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {ageDays} hari
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {(() => {
                        const csrItems = groupedByCsr.find(([c]) => c === csrName)?.[1] || [item];
                        const tgUrl = buildTelegramReminderUrl(csrName, csrItems);
                        const tgUsername = getTelegramUsername(csrName, item.petugasCsr);
                        return (
                          <a
                            href={tgUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => copyReminderSilently(csrName, csrItems)}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-sky-700 transition hover:border-sky-300 hover:bg-sky-50"
                            title={tgUsername ? `Chat Telegram @${tgUsername}` : `Kirim Telegram ke ${csrName}`}
                          >
                            <Send className="h-3 w-3" />
                            <span>Telegram</span>
                          </a>
                        );
                      })()}

                      {isAdmin && (
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => onMarkDone(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{isUpdating ? 'Menyimpan...' : 'Tandai Selesai'}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
