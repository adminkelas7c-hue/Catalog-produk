MODERATOR — DIGITAL SERVICES CATALOG
====================================

Struktur:
- index.html
- assets/css/style.css
- assets/js/script.js
- assets/img/ (gambar referensi yang diberikan)
- pages/layanan.html
- pages/sertifikat.html
- pages/kontak.html
- pages/invoice.html
- admin/login.html
- admin/dashboard.html

CARA MENJALANKAN
1. Ekstrak ZIP.
2. Buka index.html untuk mencoba secara lokal, atau unggah seluruh isi folder ke repository GitHub.
3. Untuk GitHub Pages: Settings > Pages > Deploy from a branch > pilih branch dan folder root.
4. Jangan mengubah struktur folder karena jalur CSS, JavaScript, dan gambar sudah disesuaikan.

LOGIN DEMO ADMIN
Username: admin
Password: Moderator@123

PRODUK AWAL
- Moderator TikTok VIP: Rp5.000/bulan
- Moderator TikTok Premium: Rp10.000/bulan
- Uji coba harian: Rp1.000
- Uji coba mingguan: Rp3.000
- WhatsApp Bot harian: Rp1.000
- WhatsApp Bot 2 minggu: Rp2.500
- WhatsApp Bot Premium: Rp5.000/bulan
- YouTube VIP: Rp5.000/bulan
- YouTube Premium: Rp10.000/bulan
- YouTube uji coba harian: Rp1.000
- YouTube uji coba mingguan: Rp3.000

PENTING — BATASAN VERSI STATIC
- Produk, keranjang, invoice, dan pesanan menggunakan localStorage.
- Data tidak tersinkron antarperangkat/browser dan dapat hilang jika data browser dihapus.
- Login admin hanya demo; username/password berada di JavaScript dan bukan autentikasi aman.
- Nomor invoice unik dihitung dari data yang tersimpan pada browser saat ini; tidak dijamin unik global.
- Tombol WhatsApp membuka chat ke nomor bisnis yang disetel di assets/js/script.js.
- Nomor WhatsApp bisnis: 6285702281059 (ubah di konstanta WA_NUMBER jika perlu).
- Cetak / simpan PDF memakai fitur print browser.
- Tidak ada gateway pembayaran, pengiriman otomatis, atau database server.
- Legalitas dan testimoni di halaman adalah area contoh yang perlu diganti dengan data valid dan ulasan berizin.

UNTUK PRODUKSI
Gunakan backend/API, database terpusat, autentikasi server, validasi pesanan di server,
penomoran invoice terpusat, serta kebijakan privasi dan syarat layanan yang sesuai.
