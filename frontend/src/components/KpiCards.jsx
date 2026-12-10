import React from 'react';
import { AlertTriangle, Clock, FileWarning, FolderKanban } from 'lucide-react';

export default function KpiCards({ stats }) {
  const cards = [
    {
      title: 'Total Temuan KKM',
      value: stats.totalFindings,
      subtitle: 'Total transaksi terfilter',
      icon: FolderKanban,
      accent: 'border-l-[#ec2028]',
      iconBg: 'bg-red-50 text-[#ec2028]'
    },
    {
      title: 'Rata-rata SLA Pengembalian',
      value: `${stats.avgSla} Hari`,
      subtitle: 'Selisih Tgl Dikembalikan - Tgl Berkas',
      icon: Clock,
      accent: 'border-l-sky-500',
      iconBg: 'bg-sky-50 text-sky-600'
    },
    {
      title: 'Top Case Terbanyak',
      value: stats.topCase?.name || '-',
      subtitle: `${stats.topCase?.count || 0} temuan tercatat`,
      icon: FileWarning,
      accent: 'border-l-amber-500',
      iconBg: 'bg-amber-50 text-amber-600',
      isTextValue: true
    },
    {
      title: 'Berkas Belum Lengkap',
      value: stats.pendingRedCount,
      subtitle: 'Status sel merah (wajib follow-up)',
      icon: AlertTriangle,
      accent: 'border-l-rose-600',
      iconBg: stats.pendingRedCount > 0 ? 'bg-rose-600 text-white' : 'bg-emerald-50 text-emerald-600',
      highlightDanger: stats.pendingRedCount > 0
    }
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className={`relative overflow-hidden rounded-2xl border border-slate-200 border-l-4 ${card.accent} bg-white p-5 shadow-sm transition hover:shadow-md`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.title}
                </p>
                <p
                  className={`mt-2 truncate font-extrabold tracking-tight ${
                    card.isTextValue ? 'text-xl sm:text-2xl' : 'text-3xl'
                  } ${card.highlightDanger ? 'text-rose-600' : 'text-slate-900'}`}
                  title={String(card.value)}
                >
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{card.subtitle}</p>
              </div>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
