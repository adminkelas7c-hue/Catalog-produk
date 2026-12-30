# CloudHost — Static Website

Website katalog layanan digital CloudHost, dibuat sebagai situs statis HTML/CSS/JavaScript.

## Deploy ke GitHub Pages
1. Buat repository baru di GitHub.
2. Upload seluruh isi ZIP ini ke root repository (pastikan `index.html` berada di root).
3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.
6. Tunggu proses deploy, kemudian buka URL GitHub Pages yang diberikan GitHub.

## Catatan penting
- Tidak memakai localhost dan tidak membutuhkan server lokal untuk deployment.
- Situs ini adalah frontend statis. Data admin/pesanan yang disimpan di browser tidak otomatis tersinkron antar perangkat.
- Jangan masukkan password rahasia, API key, atau kredensial asli ke file frontend.
- Untuk menerima pesanan sungguhan, hubungkan formulir ke backend/API atau layanan formulir yang aman.
- Ganti detail kontak dan tautan WhatsApp/email pada `index.html` dengan kontak resmi sebelum dipublikasikan.
