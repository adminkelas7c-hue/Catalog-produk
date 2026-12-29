# Form Laporan Publik Central Support

- `public-report.html`: halaman yang dibagikan kepada pelanggan.
- `public.css`: tampilan formulir publik.
- `public.js`: validasi dan penyimpanan laporan demo.
- `index.html`, `style.css`, `script.js`: dashboard admin demo.

Setelah deploy GitHub Pages, bagikan URL `https://USERNAME.github.io/NAMA-REPOSITORY/public-report.html`.

PENTING: Versi ini menyimpan tiket di localStorage browser pengunjung. Karena browser pengunjung dan admin berbeda, laporan publik belum otomatis masuk ke dashboard admin. Untuk operasional sungguhan, hubungkan `public.js` ke backend/API dan database, lalu lindungi dashboard admin dengan autentikasi server-side. Jangan simpan password admin di JavaScript atau repository publik.
