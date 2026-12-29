# Layanan Digital

Website permohonan layanan: daftar/masuk, pengajuan, pengelolaan status oleh admin,
laporan (filter, CSV, cetak/PDF), dan pembaruan realtime. Tanpa pustaka tambahan.

## Menjalankan
Butuh Node.js 22.13 atau lebih baru.

    cp .env.example .env      # isi ADMIN_PASSWORD (minimal 8 karakter)
    node --env-file=.env server.js

Buka http://localhost:3000. Tes: `npm test`.
Akun admin dibuat saat server mulai, jika emailnya belum terdaftar.

## Unggah ke GitHub
Buat repository kosong di github.com, lalu di folder ini:

    git init -b main
    git add .
    git commit -m "Versi pertama"
    git remote add origin https://github.com/NAMA-ANDA/layanan-digital.git
    git push -u origin main

Setiap perubahan berikutnya: `git add . && git commit -m "pesan" && git push`.
Tes otomatis berjalan di tab Actions setiap push.

## Online
GitHub Pages tidak bisa menjalankan backend ini. Gunakan hosting Node.js yang
terhubung ke repository (auto-deploy setiap push), dengan:
- perintah jalan: `npm start`
- variabel: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `NODE_ENV=production`, `DB_FILE`
- `DB_FILE` menunjuk ke disk permanen (tanpa itu data hilang saat deploy ulang)
- HTTPS aktif dan hanya satu instance server

## Keamanan
Kata sandi di-hash dengan scrypt, sesi disimpan di server (cookie HttpOnly),
percobaan masuk dibatasi. Belum ada: reset kata sandi, verifikasi email,
dan pembatasan pendaftaran massal.
