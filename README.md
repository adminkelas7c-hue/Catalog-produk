# Central Support — Admin Ticketing

Website statis berbasis HTML, CSS, dan JavaScript.

## Hosting di GitHub Pages
1. Buat repository GitHub baru.
2. Upload `index.html`, `style.css`, dan `script.js` ke root repository.
3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/ (root)`, lalu **Save**.
6. Tunggu proses deployment, lalu buka URL GitHub Pages yang diberikan.

## Catatan penting
- Versi ini adalah demo frontend. Data tiket dan pengaturan disimpan di browser melalui LocalStorage, bukan database online.
- Perubahan tidak tersinkron antar perangkat/admin.
- Tombol status website hanya mengubah indikator pada dashboard, tidak mematikan hosting.
- Pengiriman email/WhatsApp dan upload lampiran sungguhan membutuhkan backend/API.
- Jangan menaruh username/password admin di JavaScript atau repository publik. Gunakan autentikasi backend dan password hashing sebelum dipakai produksi.
