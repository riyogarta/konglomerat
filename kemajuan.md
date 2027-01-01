# Kemajuan Konglomerat

Diperbarui: 1 Januari 2027

## Cara kerja (dari pemilik gim, 1 Januari 2027)

- `CLAUDE.md` adalah petunjuk kerja untuk Molt, walaupun di dalamnya tertulis "Claude Code".
- Setiap memulai tahap baru, baca ulang `CLAUDE.md` dan `kartu-dan-aturan.md`. Jangan mengandalkan ingatan dari obrolan.
- Gim dijalankan langsung dengan Node.js di server, sebagai layanan systemd (bagian 10 `kartu-dan-aturan.md`). Jangan memasang layanan atau mengubah Cloudflare Tunnel sebelum disetujui pemilik gim.
- Celah kecil yang jawabannya sudah tersirat: putuskan sendiri, catat di `kartu-dan-aturan.md`, laporkan di akhir tahap. Tanyakan hanya kalau pilihannya benar-benar mengubah cara main.
- Folder kerja: `/home/syne/konglomerat/`. Berkas asli kiriman pemilik gim: `/home/syne/syne/workspace/uploads/konglomerat/`.
- Kerjakan per berkas kecil, jangan menyusun banyak berkas dalam satu jawaban (jawaban yang terlalu panjang terpotong dan hilang).
- Setiap aturan yang berubah harus punya tes sendiri. Tes lama boleh disesuaikan hanya kalau aturannya memang berubah, dengan menyebut tes dan alasannya. Jangan menghapus atau melonggarkan tes supaya lolos.

## Tahap

| Tahap | Status |
|---|---|
| 1. Aturan main dan tesnya | Selesai, disetujui pemilik gim |
| 2. Bot | Selesai, disetujui pemilik gim |
| 3. Tampilan | Sedang dikerjakan |
| 4. Multiplayer | Sedang dikerjakan: bagian 1 (server) dan bagian 2 (tampilan) selesai; tersisa pemeriksaan di peramban dan pemindahan layanan ke npm start |
| 5. Pemasangan di server | Belum |

## Sudah selesai

- 1 Januari 2027: 11 pertanyaan aturan sebelum tahap 1 dijawab pemilik gim dan dicatat di `kartu-dan-aturan.md` (bagian 13).
- 1 Januari 2027: cara pemasangan diganti, `CLAUDE.md` dan bagian 10 `kartu-dan-aturan.md` diperbarui.
- 1 Januari 2027: tahap 1. Modul aturan murni di `src/aturan/` (TypeScript, tanpa jaringan, layar, jam, atau Math.random):
  - `warna.ts`, `kartu.ts`, `acak.ts`: data kartu, warna, pengacak berbenih.
  - `keadaan.ts`, `mulai.ts`, `dek.ts`, `giliran.ts`: keadaan permainan (JSON biasa), persiapan, ambil kartu, alur giliran, penjara, akhir karena dek habis.
  - `meja.ts`, `bayar.ts`: penyusunan otomatis kartu sewarna, set lengkap, sewa, Renovasi, membayar, Surat Utang, pilihan bayar otomatis, penentu pemenang saat dek habis.
  - `efek.ts`, `aksi.ts`, `pk.ts`: efek semua kartu aksi, urutan sasaran, rantai Tidak!, Peninjauan Kembali, Inflasi.
  - `langkah.ts`, `terapkan.ts`, `sah.ts`, `index.ts`: `terapkan(keadaan, kursi, langkah)` dan `langkahSah(keadaan, kursi)`.
- 1 Januari 2027: Peninjauan Kembali bisa memilih kartu aksi atau sewa yang dimainkan penerima pelunasan Surat Utang.
- 1 Januari 2027: aturan tambahan dari pemilik gim dimasukkan ke kode: penyusunan otomatis (7.8), sewa dari kelompok tertinggi dan Renovasi di set lengkap (7.9), Sita Aset (7.9, 7.11), Razia jenis kosong (7.11), akhir karena dek habis (7.12), PK atas aksi yang ditangkis dan semua pemain ditanya (7.13). Tulisan kartu Renovasi: "Satu warna hanya boleh satu Renovasi."
- 1 Januari 2027: aturan tambahan kedua: siapa yang ditanya Tidak! dan PK (7.10, 7.13), Renovasi pada dua set sewarna (7.9), hitungan 3 putaran per kursi dan reset saat kartu masuk buangan (7.12). Batas 15 detik untuk PK diatur server di tahap 4.

- 1 Januari 2027: tahap 2, bot di `src/bot/`:
  - `pandangan.ts`: `pandangan(keadaan, kursi)`, semua yang boleh dilihat satu kursi. Tangan lawan dan isi dek hanya jumlahnya; pengacak, simpanan PK, siapa yang sedang ditanya, dan tahap rantai Tidak! disembunyikan. Server nanti memakai fungsi yang sama untuk data ke tampilan.
  - `otak.ts`: `pilihLangkah(pandangan, langkahSah, benih)`. Memberi nilai tiap langkah sah: melengkapi set dan mengejar 3 warna, membayar dengan kerugian terkecil (bank dulu, set lengkap terakhir), memakai Tidak! hanya untuk serangan yang berarti, mengosongkan bank saat rawan Operasi Tangkap Tangan. Pilihan yang sama nilainya diundi dengan benih dari luar.
  - `main.ts`: permainan antarbot untuk tes dan `npm run uji-bot`.
  - Diputuskan sendiri: bot tidak pernah memakai Bebas Ganti Warna.

- 1 Januari 2027: tahap 3 disetujui pemilik gim: Vite 8.4.6 tanpa kerangka tampilan, huruf disimpan di proyek, meja latihan melawan bot di peramban selama server belum ada. Bandara di muka kartu ditulis tanpa kata "Bandara", seperti mockup. Keduanya dicatat di `kartu-dan-aturan.md` (bagian 3 dan 13).
- 1 Januari 2027: tahap 3, bagian yang sudah jadi:
  - `@fontsource/baloo-2` dan `@fontsource/nunito-sans` 6.0.2 (OFL), `vite` 8.4.6. Perintah baru: `npm run dev`, `npm run build`, `npm run ambil-gambar`. `vite.config.ts`: akar halaman `src/tampilan/web/`, port hanya 127.0.0.1.
  - `alat/ambil-gambar.mjs` menjalankan kode gambar `mockup-kartu.html` dan menulis `src/tampilan/gambar.ts` (75 gambar: properti, serbaguna, sewa, aksi, tambahan, uang, punggung, dan warna kelompok).
  - `src/tampilan/kartu.ts`: HTML muka kartu. Nama, nilai, dan teks dari `src/aturan/kartu.ts`.
  - `src/tampilan/ttd.ts`: tanda tangan coretan dan Surat Utang lengkap.
  - `src/tampilan/pilihan.ts`: mengubah langkah sah menjadi tombol berlabel, dan kalimat untuk tiap pertanyaan.
  - `src/tampilan/latihan.ts`: meja latihan, satu manusia melawan bot di peramban. Layar hanya menerima pandangan kursinya dan langkah sah, lalu mengirim satu langkah (bentuk yang nanti dipakai WebSocket di tahap 4).
  - `src/tampilan/teks-aturan.ts`: isi Aturan Main, Arti semua kartu, Kartu Tambahan, dan Kabar Ekonomi, diambil dari `mockup-meja.html`.
  - `src/tampilan/web/`: `index.html`, `gaya.css` (dari mockup meja dan kartu), `utama.ts` (layar awal latihan, meja, lembar kartu, lawan, kelompok, Surat Utang, Aturan Main, lembar jawaban bayar, Tidak!, PK, pilih, bagi, beri, terima, buang, dan hasil akhir). Huruf dimuat dari paket @fontsource, tidak dari luar. `npm run build` berhasil ke `dist/web/`.
  - `vitest.config.ts`: akar tes tetap folder proyek, terpisah dari akar halaman Vite.

- 1 Januari 2027: rencana tahap 4 disetujui pemilik gim. Keputusan (meja latihan dihapus, ruang dihapus kalau tidak ada manusia, pustaka ws dan tsx) dicatat di `kartu-dan-aturan.md` bagian 13.
- 1 Januari 2027: tahap 4 bagian 1, server di `src/server/`:
  - `pesan.ts`: semua jenis pesan klien dan server, dengan komentar. Dipakai tampilan di bagian 2.
  - `ruang.ts`: data ruang, kode 4 karakter tanpa O, 0, I, 1, nama kembar, nama bot, Batas Waktu naik turun, pembuat ruang, penghapusan ruang (`ruangHarusDihapus`).
  - `tunggu.ts`: buat ruang, gabung, kursi, opsi (membatalkan siap pemain lain), Siap Bermain, Mulai, Keluar, kembali ke ruang tunggu.
  - `permainan.ts`: mulai permainan, langkah pemain (diperiksa `terapkan`), bot dengan `pilihLangkah` dan ingatan per kursi, putus koneksi, bot sementara, ambil kembali kursi, berhenti sementara, Ronde Baru.
  - `waktu.ts`, `tenggat.ts`: Batas Waktu dan 15 detik PK dengan jam dari luar, pilihan server saat waktu habis.
  - `tampil.ts`: data untuk satu kursi (pandangan, langkah sah, data ruang tanpa token).
  - `simpan.ts`: simpan per ruang di `data/ruang/KODE.json` (tulis ke berkas sementara lalu ganti nama), muat saat mulai.
  - `lobi.ts`: pengelola semua ruang, tanpa jaringan. `server.ts`: HTTP untuk `dist/web` dan WebSocket di `/ws`, hanya 127.0.0.1, ping berkala. `utama.ts`: titik masuk.
  - Modul aturan: `nomorGiliran` di keadaan dan `akhiriGiliranPaksa` (giliran selesai karena waktu habis). Aturan main tidak berubah.
  - Perintah baru: `npm start` (server, port dari PORT, bawaan 4173) dan `npm run server:dev` (tsx watch, bawaan port 4174 supaya tidak bentrok dengan layanan yang berjalan). `npm run dev` lengkap (server dan Vite) diserahkan ke bagian 2.

- 1 Januari 2027: tahap 4 bagian 2, tampilan tersambung ke server:
  - `src/tampilan/klien.ts`: sambungan ke /ws, pesan server menjadi keadaan layar (depan, tunggu, main, selesai), tombol Kembali lewat 'periksa' dan 'kembali', sambung ulang otomatis dengan jeda bertambah.
  - `src/tampilan/token.ts`: token kursi per kode ruang di localStorage. `src/tampilan/sumber.ts`: bentuk Kiriman dan SumberMeja. `src/tampilan/sumber-server.ts`: SumberMeja dari server (langkah dengan versi, Ganti dengan bot, Ambil kembali, catatan lengkap) dan alamat ws:// atau wss://.
  - `src/tampilan/web/`: `utama.ts` (titik masuk), `depan.ts`, `tunggu.ts`, `pemenang.ts`, `hiasan.ts`, `layar.css` (sesuai tiga mockup), dan layar meja yang dipecah menjadi `meja.ts`, `meja-jawab.ts`, `meja-html.ts`, `meja-keadaan.ts` (sisa waktu, berhenti sementara, Ganti dengan bot, Ambil kembali).
  - Meja latihan dilepas dari tampilan. `npm run dev` menjalankan server (tsx watch, port 4174) dan Vite (port 5173, proxy /ws) lewat `alat/dev.mjs`. `alat/cek-layar.mjs` sekarang membuat ruang lewat server.
  - Keputusan kecil dicatat di `kartu-dan-aturan.md` bagian 13.
  - Berkas yang menunggu dihapus pemilik gim: `src/tampilan/latihan.ts` dan `tes/tampilan-latihan.test.ts` (tidak diimpor berkas lain).

## Hasil tes

1 Januari 2027 (tahap 4 bagian 2): `tsc --noEmit` bersih. `vitest run`: 293 tes di 30 berkas lulus, 0 gagal. `npm run build` berhasil ke `dist/web/`.

- `tampilan-klien.test.ts` (18): jeda sambung ulang, putus lalu kembali dengan token, token per kode ruang, layar depan (nama kosong, kode kurang, penolakan server, tombol Kembali, muat ulang halaman, token tidak berlaku, kursi dibuka di tempat lain), pesan server ke layar, kabar, tolak, catatan, alamat WebSocket.
- `tampilan-klien-ronde.test.ts` (1): meja ronde lama dibuang saat ronde baru.
- `tampilan-klien-server.test.ts` (1): Klien tampilan dengan server sungguhan: buat, gabung, bot, opsi, siap, mulai, putus dan sambung ulang, main sampai selesai, Ronde Baru, keluar.
- `tampilan-layar-ruang.test.ts` (13): layar depan, ruang tunggu (pembuat dan pemain lain), layar pemenang (menang dan kalah), sisa waktu, berhenti sementara, Ambil kembali, Ganti dengan bot.
- `tampilan-latihan.test.ts` diganti 1 tes: tidak ada berkas yang masih mengimpor meja latihan (5 tes lama dibuang karena meja latihan dihapus atas keputusan pemilik gim).
- `layar.test.ts` dan `layar-tampil.test.ts`: hanya baris impor yang berubah (layar meja pindah ke `web/meja.ts`, Kiriman ke `sumber.ts`). Isi tes sama.

Sebelumnya, 1 Januari 2027 (tahap 4 bagian 1): `tsc --noEmit` bersih. `vitest run`: 264 tes di 26 berkas lulus, 0 gagal (224 tes lama dan 40 tes server baru).

Sebelumnya (tahap 3): `npm run build` berhasil, 156 tes lulus.

Uji bot: `UJI_BOT=1000 npm run uji-bot` dengan benih 1000-1999 dan 2000-2999, total 2.000 permainan antarbot (2 sampai 5 pemain, dengan dan tanpa Kartu Tambahan dan Bebas Ganti Warna). Semua selesai, tidak ada langkah ditolak, jumlah kartu tetap. 1.000 permainan makan sekitar 3 menit.

- `kartu.test.ts` (10): isi dek, nilai, teks kartu.
- `giliran.test.ts` (17): 7.1, 7.2, 7.3, 7.4, 7.6, 7.12.
- `bayar.test.ts` (16): 7.5, 7.9.
- `aksi.test.ts` (25): 7.7, 7.8, 7.10, 7.11, Cangkul, Giliran Lagi.
- `tambahan.test.ts` (14): 7.13 (Penjara, Operasi Tangkap Tangan, Ulang Tahun, Peninjauan Kembali, Inflasi).
- `pk-lunasan.test.ts` (2): Peninjauan Kembali atas aksi dari pelunasan Surat Utang.
- `aturan-baru.test.ts` (19): aturan tambahan pertama 1 Januari 2027 dan tulisan kartu Renovasi.
- `aturan-tombol.test.ts` (13): aturan tambahan kedua 1 Januari 2027.
- `bot.test.ts` (10): 200 permainan antarbot (atur dengan `UJI_BOT` dan `UJI_BOT_MULAI`), pandangan tidak membocorkan tangan lawan, dek, dan siapa yang ditanya, keputusan bot tetap sama walaupun tangan lawan dan dek diacak ulang, dan 6 tes pilihan bot.
- `acak-main.test.ts` (6): 6 permainan acak x 400 langkah sah, 2 sampai 5 pemain, dengan dan tanpa kartu tambahan; jumlah kartu tetap dan tidak ada kartu ganda.
- `tampilan-kartu.test.ts` (7): 125 kartu punya gambar, semua gambar mockup terpakai, nama dan teks dari data kartu, Bandara tanpa kata "Bandara", tulisan Renovasi, Inflasi tanpa nilai, punggung.
- `tampilan-pilihan.test.ts` (6): di 4 permainan acak, setiap tombol berasal dari langkah sah, label tanpa isi kosong, satu tombol Tidak! walaupun punya dua kartu Tidak!, tombol bank utama hanya untuk uang.
- `tampilan-latihan.test.ts` (5): 3 permainan latihan sampai selesai (2, 3, 5 pemain), kiriman hanya memuat tangan kursi manusia, langkah tidak sah ditolak tanpa mengubah keadaan.
- `tampilan-ttd.test.ts` (6): coretan tetap untuk nama yang sama, berbeda untuk nama lain, huruf depan, nama panjang lebih kecil, nama di-escape.

Tes lama yang disesuaikan karena aturannya berubah (tidak ada yang dihapus atau dilonggarkan):

- `bayar.test.ts`, 14 tes yang memainkan kartu sewa: kartu sewa sekarang memilih warna, bukan kelompok (7.9). Harapan hasilnya tetap sama. Dua pesan penolakan ikut berganti: "Warna itu tidak ada di kartu ini." dan "Kamu belum punya properti warna itu."
- `tambahan.test.ts`, 2 tes PK, dan `pk-lunasan.test.ts`, 1 tes: hanya pemain lain yang punya PK ditanya (7.13, aturan tambahan kedua). Langkah "lewat" dari pemain tanpa PK dibuang, diganti pemeriksaan bahwa tidak ada yang ditanya. Harapan hasil akhirnya tetap sama.
- `aturan-baru.test.ts`: tes "semua pemain lain ditanya, juga yang tidak punya kartu PK" dihapus karena aturannya dibatalkan pemilik gim. Penggantinya di `aturan-tombol.test.ts`. Tes "aksi yang sudah ditangkis tetap bisa dipilih" kehilangan satu langkah "lewat" dengan alasan yang sama.

Tes tahap 4 bagian 1:

- `server-ruang.test.ts` (14): kode ruang, nama kembar, nama bot, kursi, mulai, opsi membatalkan siap, Batas Waktu naik turun, pembuat ruang, penghapusan ruang, pemain keluar diganti bot.
- `server-waktu.test.ts` (9): Batas Waktu dengan jam tiruan: giliran selesai, membuang, Surat Utang terbawa, pembayaran otomatis (bank dengan kelebihan terkecil, properti di luar set lengkap dulu), Tidak! tidak dipakai, 15 detik PK, berhenti sementara.
- `server-kursi.test.ts` (8): putus koneksi, bot sementara, kendali kembali setelah giliran bot, ganti pemain diam, kursi bot tetap bot, berhenti sementara, Ronde Baru.
- `server-simpan.test.ts` (4): simpan dan muat dari folder sementara, berkas rusak, penghapusan berkas, token salah.
- `server-ws.test.ts` (5): 20 permainan penuh lewat WebSocket sungguhan (port 0), 2 sampai 5 kursi, campuran klien manusia tiruan dan bot, dengan dan tanpa Kartu Tambahan, sebagian klien putus lalu kembali dengan token. Setiap pesan ke tiap pemain diperiksa: tidak ada tangan lawan, isi dek, atau token orang lain.

## Pertanyaan terbuka

Tidak ada.

## Langkah berikutnya (tahap 4)

1. Pemeriksaan di peramban (`npm run dev`, lalu `node alat/cek-layar.mjs`), dibandingkan dengan mockup.
2. Memindahkan layanan dari vite preview ke `npm start` (perlu izin pemilik gim).

## Langkah berikutnya (tahap 3, lama)

1. Mencoba meja latihan di peramban (`npm run dev`) dan mengambil tangkapan layar 390x844 dan laptop, dibandingkan dengan mockup. Perlu persetujuan pemilik gim untuk menjalankan server pengembangan di latar belakang.
2. Layar depan, ruang tunggu, dan pemenang sesuai mockup-nya (isi ruang tunggu baru hidup di tahap 4).

## Revisi tampilan meja dan bot (1 Januari 2027)

- Meja mengikuti `mockup-meja.html` baru: papan lawan dengan koin, kartu, dan kotak warna; baris giliran dengan "?"; dek, buangan terbuka, dan Kabar Ekonomi; properti sendiri pendek; catatan tetap di atas kartu tangan; kartu tangan kecil.
- `pandangan` memuat isi buangan. Bot punya ingatan per kursi (`IngatanBot`) untuk undian menahan uang.
- Tes baru: `tes/bot-ott.test.ts`, tambahan di `tes/layar-tampil.test.ts`. Pemeriksaan peramban: `node alat/cek-layar.mjs`.
