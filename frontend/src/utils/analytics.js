import { ACTIVE_CSRS, DOC_KEYWORDS, MONTH_OPTIONS, TELEGRAM_USERNAMES } from '../config/constants';

const MONTH_SHORT_ID = {
  JANUARI: 'Jan',
  FEBRUARI: 'Feb',
  MARET: 'Mar',
  APRIL: 'Apr',
  MEI: 'Mei',
  JUNI: 'Jun',
  JULI: 'Jul',
  AGUSTUS: 'Agu',
  SEPTEMBER: 'Sep',
  OKTOBER: 'Okt',
  NOVEMBER: 'Nov',
  DESEMBER: 'Des'
};

export function parseIsoDateLocal(isoStr) {
  if (!isoStr) return null;
  const match = String(isoStr).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const d = new Date(isoStr);
  return isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function formatDateId(isoStr) {
  const d = parseIsoDateLocal(isoStr);
  if (!d) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function normalizeMsisdn62(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  const digits = s.replace(/[^\d]/g, '');
  if (!digits) return s.replace(/\s+/g, '');
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function isAllowedCaseCode(val) {
  const s = String(val || '').trim();
  if (!s) return false;
  return /(?:^|[^A-Za-z0-9])(?:P(?:0[1-9]|[1-9]\d|100)|K14)(?=$|[^0-9])/i.test(s);
}

export function getMonthNameFromIso(isoStr) {
  const d = parseIsoDateLocal(isoStr);
  if (!d) return '';
  return MONTH_OPTIONS[d.getMonth()] || '';
}

export function calcSlaDays(tglBerkas, tglDikembalikan) {
  const d1 = parseIsoDateLocal(tglBerkas);
  const d2 = parseIsoDateLocal(tglDikembalikan);
  if (!d1 || !d2) return null;
  return Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
}

export function calcAgeSinceReturn(tglDikembalikan, tglBerkas) {
  const ref = parseIsoDateLocal(tglDikembalikan) || parseIsoDateLocal(tglBerkas);
  if (!ref) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((today.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
  return diff < 0 ? 0 : diff;
}

export function extractDocKeywords(catatan) {
  const text = String(catatan || '').toLowerCase();
  if (!text.trim()) return [];

  const matched = [];
  const rules = [
    { key: 'Form PSB', patterns: ['form psb', 'psb', 'formulir psb'] },
    { key: 'FLP', patterns: ['flp'] },
    { key: 'KTP Reader', patterns: ['ktp reader', 'reader', 'ktp'] },
    { key: 'KIP', patterns: ['kip'] },
    { key: 'Slip', patterns: ['slip', 'struk', 'bukti bayar'] },
    { key: 'Maps', patterns: ['maps', 'map', 'lokasi', 'koordinat'] }
  ];

  for (const rule of rules) {
    if (rule.patterns.some((p) => text.includes(p))) {
      matched.push(rule.key);
    }
  }

  return matched.length > 0 ? matched : ['Lainnya'];
}

export function computeDashboardStats(records, selectedCsr = 'ALL', activeCsrs = ACTIVE_CSRS) {
  const csrList = Array.isArray(activeCsrs) && activeCsrs.length > 0 ? activeCsrs : ACTIVE_CSRS;
  const totalFindings = records.length;

  // SLA rata-rata
  let slaSum = 0;
  let slaCount = 0;
  for (const r of records) {
    const sla = typeof r.slaDays === 'number' ? r.slaDays : calcSlaDays(r.tglBerkas, r.tglDikembalikan);
    if (sla !== null && !isNaN(sla) && sla >= 0) {
      slaSum += sla;
      slaCount++;
    }
  }
  const avgSla = slaCount > 0 ? Number((slaSum / slaCount).toFixed(1)) : 0;

  // Berkas belum lengkap (isRed)
  const pendingRedItems = records
    .filter((r) => Boolean(r.isRed))
    .map((r) => ({
      ...r,
      ageDays: calcAgeSinceReturn(r.tglDikembalikan, r.tglBerkas)
    }))
    .sort((a, b) => (b.ageDays ?? 0) - (a.ageDays ?? 0));

  // Case distribution
  const caseMap = {};
  for (const r of records) {
    const label = String(r.caseType || 'Tidak Tercatat').trim() || 'Tidak Tercatat';
    caseMap[label] = (caseMap[label] || 0) + 1;
  }
  const caseDistribution = Object.entries(caseMap)
    .map(([name, count]) => ({
      name,
      count,
      percentage: totalFindings > 0 ? Math.round((count / totalFindings) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count);

  const topCase = caseDistribution[0] || { name: '-', count: 0 };

  // Ranking per CSR
  const csrMap = {};
  for (const name of csrList) {
    csrMap[name] = { name, total: 0, pending: 0, done: 0 };
  }
  for (const r of records) {
    const csr = r.csrAlias || r.sheetName || r.petugasCsr || 'Lainnya';
    if (!csrMap[csr]) {
      csrMap[csr] = { name: csr, total: 0, pending: 0, done: 0 };
    }
    csrMap[csr].total += 1;
    if (r.isRed) {
      csrMap[csr].pending += 1;
    } else {
      csrMap[csr].done += 1;
    }
  }
  const csrRanking = Object.values(csrMap)
    .filter((item) =>
      selectedCsr && selectedCsr !== 'ALL'
        ? item.name.toLowerCase() === selectedCsr.toLowerCase()
        : true
    )
    .sort((a, b) => b.total - a.total || b.pending - a.pending || a.name.localeCompare(b.name));

  // Tren bulanan (urut kalender)
  const monthMap = {};
  for (const r of records) {
    const month = (r.bulan || getMonthNameFromIso(r.tglBerkas) || '').toUpperCase();
    if (!month) continue;
    if (!monthMap[month]) {
      monthMap[month] = {
        month,
        shortMonth: MONTH_SHORT_ID[month] || month.slice(0, 3),
        total: 0,
        pending: 0,
        done: 0
      };
    }
    monthMap[month].total += 1;
    if (r.isRed) {
      monthMap[month].pending += 1;
    } else {
      monthMap[month].done += 1;
    }
  }
  const monthlyTrend = MONTH_OPTIONS
    .filter((m) => monthMap[m])
    .map((m) => monthMap[m]);

  // Coaching matrix per CSR berdasarkan ekstraksi kata kunci CATATAN
  const coachingMap = {};
  for (const csr of csrList) {
    coachingMap[csr] = {
      csr,
      total: 0,
      pending: 0,
      keywords: Object.fromEntries([...DOC_KEYWORDS, 'Lainnya'].map((k) => [k, 0]))
    };
  }
  for (const r of records) {
    const csr = r.csrAlias || r.sheetName || 'Lainnya';
    if (!coachingMap[csr]) {
      coachingMap[csr] = {
        csr,
        total: 0,
        pending: 0,
        keywords: Object.fromEntries([...DOC_KEYWORDS, 'Lainnya'].map((k) => [k, 0]))
      };
    }
    coachingMap[csr].total += 1;
    if (r.isRed) coachingMap[csr].pending += 1;
    const keys = extractDocKeywords(r.catatan);
    for (const k of keys) {
      coachingMap[csr].keywords[k] = (coachingMap[csr].keywords[k] || 0) + 1;
    }
  }

  const coachingMatrix = Object.values(coachingMap)
    .filter((row) => row.total > 0)
    .map((row) => {
      const sortedIssues = Object.entries(row.keywords)
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1]);
      return {
        ...row,
        topIssue: sortedIssues[0] ? `${sortedIssues[0][0]} (${sortedIssues[0][1]}x)` : '-'
      };
    })
    .sort((a, b) => b.total - a.total);

  return {
    totalFindings,
    avgSla,
    topCase,
    pendingRedCount: pendingRedItems.length,
    pendingRedItems,
    csrRanking,
    monthlyTrend,
    caseDistribution,
    coachingMatrix
  };
}

export function buildWhatsAppReminder(csrName, items) {
  const fosNames = Array.from(new Set(items.map((i) => i.fos).filter(Boolean))).join(' / ') || 'Werren / Helena / Carolina / Stevania';
  const lines = [
    `*REMINDER KKM BELUM LENGKAP — GRAPARI MANADO*`,
    `Halo *${csrName}*, mohon tindak lanjut kelengkapan dokumen berkas KKM berikut (${items.length} berkas):`,
    ``
  ];

  items.forEach((item, idx) => {
    const ageLabel = item.ageDays !== null && item.ageDays !== undefined
      ? `${item.ageDays} hari sejak dikembalikan`
      : 'Baru dikembalikan';
    lines.push(
      `${idx + 1}. MSISDN: *${item.msisdn}*`,
      `   • Case: ${item.caseType || '-'}`,
      `   • Kekurangan: ${item.catatan || '-'}`,
      `   • Tgl Dikembalikan: ${formatDateId(item.tglDikembalikan)} (${ageLabel})`
    );
  });

  lines.push(
    ``,
    `Mohon segera dilengkapi dan diserahkan ke FOS (*${fosNames}*) agar status dapat di-update menjadi *DONE*. Terima kasih!`
  );

  return lines.join('\n');
}

export function getTelegramUsername(csrName, fullName = '') {
  const candidates = [
    String(csrName || '').trim().toLowerCase(),
    String(fullName || '').trim().split(/\s+/)[0].toLowerCase(),
    String(csrName || '').trim().split(/\s+/)[0].toLowerCase()
  ];
  for (const key of candidates) {
    if (key && TELEGRAM_USERNAMES[key]) {
      return TELEGRAM_USERNAMES[key];
    }
  }
  return '';
}

export function buildTelegramReminderUrl(csrName, items) {
  const text = buildWhatsAppReminder(csrName, items);
  const fullName = items?.[0]?.petugasCsr || '';
  const username = getTelegramUsername(csrName, fullName);
  if (username) {
    return `https://t.me/${username}?text=${encodeURIComponent(text)}`;
  }
  return `https://t.me/share/url?url=${encodeURIComponent('https://t.me')}&text=${encodeURIComponent(text)}`;
}
