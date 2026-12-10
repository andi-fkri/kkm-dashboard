# Panduan Deploy Google Apps Script (`Code.gs`)

Ikuti langkah-langkah berikut untuk menghubungkan Google Spreadsheet KKM GraPARI Manado (`1SNAO5g7Q5d8UdYuc-LqfROXfCVk4kAjDy7rHQntahQE`) ke Web Dashboard secara **Two-Way Sync**.

## Langkah 1: Buka Apps Script dari Google Spreadsheet
1. Buka Google Spreadsheet target di browser Anda:
   `https://docs.google.com/spreadsheets/d/1SNAO5g7Q5d8UdYuc-LqfROXfCVk4kAjDy7rHQntahQE/edit`
2. Pada menu atas Google Sheets, klik **Extensions (Ekstensi)** > **Apps Script**.
3. Di editor Apps Script, hapus seluruh kode bawaan di file `Code.gs`.
4. Salin seluruh isi file [`Code.gs`](./Code.gs) lalu tempelkan ke editor Apps Script.
5. Tekan `Ctrl + S` (atau ikon Save) dan beri nama proyek, misalnya `KKM GraPARI Manado API`.

## Langkah 2: Uji Izin Akses (Opsional namun Disarankan)
1. Pada toolbar editor Apps Script, pilih fungsi `doGet` pada dropdown fungsi.
2. Klik **Run (Jalankan)**.
3. Akan muncul dialog **Authorization required**:
   - Klik **Review permissions**.
   - Pilih akun Google yang memiliki akses edit ke Spreadsheet tersebut.
   - Jika muncul peringatan *"Google hasn't verified this app"*, klik **Advanced** > **Go to KKM GraPARI Manado API (unsafe)**.
   - Klik **Allow**.

## Langkah 3: Deploy sebagai Web App (Akses "Anyone")
1. Klik tombol **Deploy** (pojok kanan atas) > **New deployment**.
2. Pada ikon gear di samping *Select type*, pilih **Web app**.
3. Isi konfigurasi deployment:
   - **Description**: `KKM Dashboard API v1`
   - **Execute as**: **Me** *(email Anda yang punya akses edit Spreadsheet)*
   - **Who has access**: **Anyone** *(wajib dipilih agar Web App bisa memanggil API tanpa error CORS/autentikasi login Google)*
4. Klik **Deploy**.
5. Salin **Web app URL** yang muncul (berakhiran `/exec`).

## Langkah 4: Hubungkan ke Web Dashboard
1. Buka aplikasi Web Dashboard KKM GraPARI Manado.
2. Klik tombol **Pengaturan API** (ikon gear) di header kanan atas.
3. Tempelkan **Web app URL** yang baru saja disalin, lalu klik **Simpan & Sync Data**.
4. Alternatif permanen: buat file `frontend/.env` dan isi:
   ```env
   VITE_GAS_WEBAPP_URL=https://script.google.com/macros/s/AKfycb.../exec
   ```

## Catatan Update Kode di Masa Mendatang
Jika Anda mengubah kode di `Code.gs`, **jangan** hanya Save. Klik **Deploy** > **Manage deployments** > ikon pensil (Edit) > ubah *Version* menjadi **New version** > klik **Deploy**.
