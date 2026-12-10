import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

const CASE_COLORS = ['#ec2028', '#f97316', '#0ea5e9', '#8b5cf6', '#10b981', '#64748b'];

export default function ChartsSection({ stats }) {
  const topCases = stats.caseDistribution.slice(0, 6);

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* 1. Horizontal Bar Chart: Ranking Jumlah Temuan per CSR */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Ranking Temuan per CSR</h2>
            <p className="text-xs text-slate-500">Perbandingan berkas selesai vs belum lengkap (merah)</p>
          </div>
        </div>

        {stats.csrRanking.length === 0 ? (
          <EmptyChartState />
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.csrRanking}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                barCategoryGap="20%"
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  interval={0}
                  width={76}
                  tick={{ fontSize: 11, fontWeight: 600, fill: '#334155' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="done" name="Done" stackId="a" fill="#10b981" barSize={14} radius={[0, 0, 0, 0]} />
                <Bar
                  dataKey="pending"
                  name="Belum Lengkap (Merah)"
                  stackId="a"
                  fill="#ec2028"
                  barSize={14}
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 2. Area/Line Chart: Tren Temuan KKM Bulanan */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Tren Temuan KKM Bulanan</h2>
          <p className="text-xs text-slate-500">Pergerakan jumlah temuan berdasarkan bulan berkas</p>
        </div>

        {stats.monthlyTrend.length === 0 ? (
          <EmptyChartState />
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={stats.monthlyTrend}
                margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ec2028" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#ec2028" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="shortMonth" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Temuan"
                  stroke="#ec2028"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorTotal)"
                />
                <Area
                  type="monotone"
                  dataKey="pending"
                  name="Belum Lengkap"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 3. Donut Chart: Distribusi Jenis Case KKM Terbanyak */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
        <div className="mb-3">
          <h2 className="text-base font-bold text-slate-900">Distribusi Jenis Case</h2>
          <p className="text-xs text-slate-500">Proporsi kategori temuan terbanyak</p>
        </div>

        {topCases.length === 0 ? (
          <EmptyChartState />
        ) : (
          <div className="flex h-80 flex-col justify-between">
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={topCases}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={68}
                    paddingAngle={3}
                  >
                    {topCases.map((entry, idx) => (
                      <Cell key={entry.name} fill={CASE_COLORS[idx % CASE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${val} temuan`, name]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-1.5 overflow-y-auto pr-1">
              {topCases.map((c, idx) => (
                <div key={c.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: CASE_COLORS[idx % CASE_COLORS.length] }}
                    />
                    <span className="truncate font-medium text-slate-700">{c.name}</span>
                  </div>
                  <span className="ml-2 shrink-0 font-bold text-slate-900">
                    {c.count} <span className="font-normal text-slate-400">({c.percentage}%)</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function EmptyChartState() {
  return (
    <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs font-medium text-slate-400">
      Tidak ada data untuk filter yang dipilih
    </div>
  );
}
