export const SPREADSHEETS_BY_YEAR = {
  '2026': '1SNAO5g7Q5d8UdYuc-LqfROXfCVk4kAjDy7rHQntahQE',
  '2027': '1QnrGhOSeEZ5l7SFUjuSeHhkLON4-oipcs9_DeoVXHKA'
};

export const AVAILABLE_YEARS = ['2027', '2026'];

export function getDefaultMonitoringYear() {
  try {
    const yearStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Makassar',
      year: 'numeric'
    }).format(new Date());
    const yearNum = Number(yearStr);
    return yearNum >= 2027 ? '2027' : '2026';
  } catch {
    return new Date().getFullYear() >= 2027 ? '2027' : '2026';
  }
}

export const SPREADSHEET_ID = SPREADSHEETS_BY_YEAR['2026'];

export const ACTIVE_CSRS = [
  'Patricia',
  'Ayu',
  'Veren',
  'Stevania',
  'Rigel',
  'Lidya',
  'Carol',
  'Prischa',
  'Mila',
  'Heidy',
  'Mayangel',
  'Helena'
];

export const IGNORED_SHEETS = ['Indihome', 'Approval SPV', 'ALL CSR'];

export const MONTH_OPTIONS = [
  'JANUARI',
  'FEBRUARI',
  'MARET',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGUSTUS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DESEMBER'
];

export const DOC_KEYWORDS = [
  'Form PSB',
  'FLP',
  'KTP Reader',
  'KIP',
  'Slip',
  'Maps'
];

export const COMMON_CASES = [
  'P45 - Permintaan Ganti Login Account',
  'P11 - Permintaan Pasang Baru Telkomsel Halo eSIM',
  'P51-Ganti Kartu',
  'P58-Permintaan Migrasi  eSIM Prepaid',
  'P58-Permintaan Migrasi eSIM Postpaid',
  'P21-Permintaan aktivasi produk',
  'P63-Permintaan aktivasi layanan',
  'P55 - Permintaan perubahan modify CLS Domestic (upgrade)',
  'P55 - Permintaan perubahan modify CLS Domestic (downgrade)',
  'P55 - Permintaan perubahan modify CLS Roaming (upgrade)',
  'P55 - Permintaan perubahan modify CLS Roaming (downgrade)',
  'P32 - Permintaan deaktivasi paket',
  'P32 - Permintan Deaktivasi Layanan',
  'P11-Permintaan Pasang Baru Telkomsel Halo',
  'P60-Ganti kartu Orbit karena aging',
  'P56- Permintaan open Blokir Telecom Fraud',
  'P52-Permintaan Perubahan Data Pelanggan',
  'P51-Permintaan Registrasi IMEI Roamer',
  'P71-Batal berhenti ambil produk churn prevention',
  'P71-Batal berhenti berlangganan Telkomsel Halo',
  'P44-Permintaan pembayaran deposit',
  'P13-Permintaan registrasi Prabayar WNA',
  'P42-Permintaan ubah atau reset PIN ebill',
  'P11-Pembayaran Upfront Payment',
  'P11-Permintaan aktivasi gimmick / diskon Halo',
  'P57-Permintaan open Blokir hilang',
  'P59-Permintaan Migrasi Post to Pre',
  'P64-Permintaan Penukaran POIN',
  'P14-Permintaan Reaktivasi',
  'P13-Permintaan registrasi Prabayar',
  'P72-Permintaan unregistrasi Prabayar',
  'P58-Permintaan Migrasi Seamless P2P',
  'P15-Permintaan reestablish',
  'P52-Permintaan perubahan customer type',
  'P52-Permintaan perubahan kepemilikan',
  'P54-Permintaan modify offer/VAS',
  'P71-Permintaan berhenti berlangganan',
  'P32 - FR Registrasi Prepaid dengan FR',
  'P53-Permintaan pergantian Price plan',
  'P57-Permintaan Blokir atas Permintaan Pelanggan'
];

// Daftar 5 akun login: 1 Admin + 4 Petugas FOS (Werren, Helena, Carolina, Stevania)
export const LOGIN_ACCOUNTS = [
  {
    id: 'admin',
    name: 'Admin',
    role: 'admin',
    badge: 'ADMIN',
    description: 'Akses penuh monitoring, input temuan, update DONE & konfigurasi',
    defaultFos: 'Werren',
    pin: import.meta.env.VITE_ADMIN_PIN || '1122'
  },
  {
    id: 'werren',
    name: 'Werren',
    role: 'fos',
    badge: 'FOS',
    description: 'Akun Petugas FOS — Input temuan KKM & tandai selesai (DONE)',
    defaultFos: 'Werren',
    pin: import.meta.env.VITE_FOS_WERREN_PIN || '2026'
  },
  {
    id: 'helena',
    name: 'Helena',
    role: 'fos',
    badge: 'FOS',
    description: 'Akun Petugas FOS — Input temuan KKM & tandai selesai (DONE)',
    defaultFos: 'Helena',
    years: ['2026'],
    pin: import.meta.env.VITE_FOS_HELENA_PIN || '2027'
  },
  {
    id: 'carolina',
    name: 'Carolina',
    role: 'fos',
    badge: 'FOS',
    description: 'Akun Petugas FOS — Input temuan KKM & tandai selesai (DONE)',
    defaultFos: 'Carolina',
    years: ['2026', '2027'],
    pin: import.meta.env.VITE_FOS_CAROLINA_PIN || '2028'
  },
  {
    id: 'stevania',
    name: 'Stevania',
    role: 'fos',
    badge: 'FOS',
    description: 'Akun Petugas FOS — Input temuan KKM & tandai selesai (DONE)',
    defaultFos: 'Stevania',
    years: ['2026', '2027'],
    pin: import.meta.env.VITE_FOS_STEVANIA_PIN || '2029'
  }
];

export function getLoginAccountsForYear(year = getDefaultMonitoringYear()) {
  const y = String(year);
  return LOGIN_ACCOUNTS.filter((acc) => !acc.years || acc.years.includes(y));
}

export const FOS_LIST_BY_YEAR = {
  '2026': ['Werren', 'Helena', 'Carolina', 'Stevania'],
  '2027': ['Werren', 'Carolina', 'Stevania']
};

export const FOS_LIST = FOS_LIST_BY_YEAR['2026'];

export function getFosListForYear(year = getDefaultMonitoringYear()) {
  return FOS_LIST_BY_YEAR[String(year)] || FOS_LIST_BY_YEAR['2027'];
}

export const TELEGRAM_USERNAMES = {
  lidya: 'lidyaryana',
  carol: 'cscarolin',
  carolina: 'cscarolin',
  patricia: 'ptriciiaaa',
  veren: 'verenaurell',
  azmilah: 'azmilahhanai',
  mila: 'azmilahhanai',
  ayu: 'ayuputuu',
  rigel: 'Rigellangitan',
  stevania: 'stevaniiaaem',
  heidy: 'heidylwrnc',
  prischa: 'prischamewengkang',
  mayangel: 'MyangelGrace',
  gabriella: 'gabriellars',
  gabriela: 'gabriellars',
  niven: 'nivenspw',
  nivensia: 'nivenspw',
  helena: 'helenasondakh',
  werren: 'Werrennn'
};

export const DEFAULT_FOS_NAME = 'Werren';

export const STORAGE_KEYS = {
  GAS_URL: 'kkm_grapari_manado_gas_url',
  AUTH_ROLE: 'kkm_grapari_manado_role',
  AUTH_ACCOUNT: 'kkm_grapari_manado_account',
  FOS_NAME: 'kkm_grapari_manado_fos_name',
  CACHED_SNAPSHOT: 'kkm_grapari_manado_snapshot'
};
