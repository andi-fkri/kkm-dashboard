# Dashboard Monitoring KKM — GraPARI Manado

Aplikasi Web Dashboard untuk memantau **Kepatuhan Kelengkapan Dokumen (KKM)** CSR di GraPARI Manado dengan dukungan **Two-Way Sync** ke Google Spreadsheet menggunakan Google Apps Script (`Code.gs`).

## Struktur Folder Proyek

```text
kkm-grapari-manado/
├── backend/
│   ├── Code.gs              # Google Apps Script API (doGet & doPost)
│   └── DEPLOY_GUIDE.md      # Panduan deploy Web App di Google Sheets
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── config/constants.js
│       ├── data/mockData.js
│       ├── services/kkmApi.js
│       ├── utils/analytics.js
│       └── components/
│           ├── Header.jsx
│           ├── FilterBar.jsx
│           ├── KpiCards.jsx
│           ├── ChartsSection.jsx
│           ├── ReminderPanel.jsx
│           ├── CoachingTable.jsx
│           ├── TransactionsTable.jsx
│           ├── InputFindingModal.jsx
│           ├── LoginPinModal.jsx
│           └── SettingsModal.jsx
└── README.md
```

## Menjalankan Frontend Secara Lokal

```bash
cd frontend
npm install
npm run dev
```

Secara default, aplikasi berjalan dalam **Mode Demo** menggunakan data simulasi agar langsung bisa dicoba. Untuk menghubungkan ke Google Spreadsheet (`1SNAO5g7Q5d8UdYuc-LqfROXfCVk4kAjDy7rHQntahQE`), ikuti panduan di [`backend/DEPLOY_GUIDE.md`](./backend/DEPLOY_GUIDE.md) lalu tempelkan Web App URL di menu **Pengaturan API** (ikon gear).

## Akses Role
- **Mode Viewer (CSR/Umum):** Melihat KPI, grafik interaktif, analisis coaching, reminder berkas merah, dan salin pesan WA.
- **Mode Admin FOS:** Klik **Login Admin FOS** (PIN default: `2026`, dapat diubah di `frontend/src/config/constants.js` atau `VITE_FOS_PIN`) untuk membuka fitur **+ Input Temuan KKM** dan **Tandai Selesai (DONE)**.
