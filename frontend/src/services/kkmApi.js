import { STORAGE_KEYS } from '../config/constants';
import { MOCK_KKM_RECORDS } from '../data/mockData';

export function getGasWebAppUrl() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.GAS_URL);
    if (saved !== null) return saved.trim();
  } catch {
    // ignore storage errors
  }
  return (import.meta.env.VITE_GAS_WEBAPP_URL || '').trim();
}

export function setGasWebAppUrl(url) {
  try {
    localStorage.setItem(STORAGE_KEYS.GAS_URL, String(url || '').trim());
  } catch {
    // ignore storage errors
  }
}

export function getCachedKkmSnapshot() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CACHED_SNAPSHOT);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.data)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCachedKkmSnapshot(snapshot) {
  try {
    localStorage.setItem(STORAGE_KEYS.CACHED_SNAPSHOT, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchKkmData({ fresh = false } = {}) {
  const url = getGasWebAppUrl();
  if (!url) {
    return {
      mode: 'demo',
      syncedAt: new Date().toISOString(),
      sheetStats: [],
      meta: {},
      data: MOCK_KKM_RECORDS
    };
  }

  const separator = url.includes('?') ? '&' : '?';
  const freshParam = fresh ? 'fresh=1&' : '';
  const res = await fetch(`${url}${separator}${freshParam}t=${Date.now()}`, {
    method: 'GET',
    redirect: 'follow'
  });

  if (!res.ok) {
    throw new Error(`Gagal terhubung ke Google Apps Script (HTTP ${res.status})`);
  }

  const json = await res.json();
  if (json.status !== 'success') {
    throw new Error(json.message || 'Gagal membaca data dari Google Spreadsheet');
  }

  const result = {
    mode: 'live',
    syncedAt: json.syncedAt || new Date().toISOString(),
    sheetStats: Array.isArray(json.sheetStats) ? json.sheetStats : [],
    meta: json.meta || {},
    data: Array.isArray(json.data) ? json.data : []
  };

  saveCachedKkmSnapshot(result);
  return result;
}

export async function createKkmFinding(payload) {
  const url = getGasWebAppUrl();
  if (!url) {
    // Simulasi offline/demo
    return {
      status: 'success',
      mode: 'demo',
      record: {
        id: `${payload.sheetName}-${Date.now()}`,
        ...payload,
        rowIndex: Math.floor(Math.random() * 50) + 30
      }
    };
  }

  // Gunakan text/plain agar browser tidak mengirim preflight OPTIONS ke Google Apps Script
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify({
      action: 'create',
      ...payload
    })
  });

  if (!res.ok) {
    throw new Error(`HTTP Error ${res.status} saat menyimpan temuan`);
  }

  const json = await res.json();
  if (json.status !== 'success') {
    throw new Error(json.message || 'Gagal menyimpan data ke Google Spreadsheet');
  }

  return {
    ...json,
    mode: 'live'
  };
}

export async function markKkmDone(payload) {
  const url = getGasWebAppUrl();
  if (!url) {
    return {
      status: 'success',
      mode: 'demo',
      ...payload,
      ket: 'DONE',
      isRed: false
    };
  }

  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify({
      action: 'update_status',
      ket: 'DONE',
      ...payload
    })
  });

  if (!res.ok) {
    throw new Error(`HTTP Error ${res.status} saat memperbarui status`);
  }

  const json = await res.json();
  if (json.status !== 'success') {
    throw new Error(json.message || 'Gagal memperbarui status di Google Spreadsheet');
  }

  return {
    ...json,
    mode: 'live'
  };
}
