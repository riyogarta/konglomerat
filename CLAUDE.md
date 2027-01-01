# Konglomerat

Gim kartu daring untuk 2 sampai 5 pemain, campuran manusia dan bot. Proyek pribadi, tidak dijual. Berkas ini adalah petunjuk kerja untuk Claude Code.

## Baca dulu

1. `kartu-dan-aturan.md`: sumber utama untuk isi dek, aturan main, ruang main, tampilan, dan server.
2. Lima mockup di bawah. Semuanya sudah disetujui, jadi tirulah tampilannya sedekat mungkin.

| Berkas | Isi |
|---|---|
| `mockup-depan.html` | Halaman depan: isi nama, buat ruang, masuk dengan kode |
| `mockup-ruang-tunggu.html` | Ruang tunggu: kursi manusia dan bot, opsi permainan |
| `mockup-meja.html` | Meja main di ponsel |
| `mockup-pemenang.html` | Layar pemenang dan Ronde Baru |
| `mockup-kartu.html` | Desain semua kartu |

Mockup adalah acuan tampilan, bukan kode jadi. Gambar SVG kartunya boleh diambil langsung dari objek `G` di `mockup-kartu.html`. Kalau gambar atau nama kartu di mockup lain berbeda, ikuti `mockup-kartu.html`. Kalau aturan di mockup berbeda dari `kartu-dan-aturan.md`, ikuti `kartu-dan-aturan.md`.

## Sebelum mulai menulis kode

1. Semua keputusan di `kartu-dan-aturan.md` sudah disetujui pemilik gim. Jangan mengubahnya tanpa bertanya.
2. Kalau menemukan aturan yang bertentangan atau belum diatur, kumpulkan lalu tanyakan, dalam bahasa Indonesia yang sederhana dan disertai saran. Catat jawabannya di `kartu-dan-aturan.md`.
3. Tunjukkan rencana pengerjaan, lalu tunggu persetujuan.

## Teknologi (sudah diputuskan)

- Node.js dengan TypeScript, untuk server dan tampilan.
- WebSocket untuk permainan langsung.
- Aturan main ditulis sekali sebagai modul murni: tidak menyentuh jaringan, layar, jam, atau acak secara langsung. Benih acak dan waktu diberikan dari luar supaya bisa dites. Modul ini dipakai server, bot, dan tampilan.
- Node.js dijalankan langsung di server Linux sendiri, di `/home/syne/konglomerat`, untuk pengembangan maupun pemakaian. Versi Node.js dikunci di proyek.
- Saat pengembangan: satu perintah untuk menjalankan server dan tampilan, otomatis memuat ulang kalau kode berubah.
- Saat dipakai: layanan systemd yang menyala lagi otomatis kalau mati atau server dinyalakan ulang, dibatasi hanya bisa melihat folder gim.
- Port hanya dibuka di 127.0.0.1. Akses luar lewat Cloudflare Tunnel langsung ke port itu, tanpa reverse proxy.
- Keadaan ruang disimpan di folder data di dalam proyek.
- Rinciannya di bagian 10 `kartu-dan-aturan.md`.

Pustaka lain boleh dipilih sendiri. Pilih yang sedikit dan umum dipakai, lalu jelaskan alasannya di rencana.

## Urutan pengerjaan

Kerjakan bertahap. Di akhir tiap tahap, jalankan semua tes, laporkan hasilnya, lalu tunggu persetujuan sebelum lanjut.

1. **Aturan main dan tesnya.** Mulai dari data 115 kartu dasar, kartu tambahan opsional (bagian 6.1 dan 7.13), dan 3 Surat Utang per pemain. Setiap aturan di bagian 7 harus punya tes, termasuk rantai kartu Tidak!, kurang bayar, warna yang terkunci, dan dek habis.
2. **Bot.** Hanya boleh memakai informasi yang boleh dilihat pemain di kursinya. Uji dengan ribuan permainan antarbot: harus selalu selesai, tanpa langkah terlarang, dan jumlah kartu tetap 115, ditambah kartu tambahan yang diaktifkan.
3. **Tampilan.** Rancang untuk ponsel tegak dulu, lalu pastikan tetap enak di laptop.
4. **Multiplayer.** Ruang dan kode, sambung ulang, bot pengganti, Ronde Baru.
5. **Pemasangan di server.** Berkas layanan systemd, skrip untuk memperbarui, dan petunjuk singkatnya.

## Hal yang tidak boleh dilanggar

- Server yang menentukan semuanya. Tampilan hanya mengirim keinginan pemain, dan server menolak langkah yang melanggar aturan.
- Jangan pernah mengirim isi tangan pemain lain atau urutan dek ke tampilan pemain.
- Kursi yang diambil alih bot hanya boleh direbut kembali oleh pemain aslinya, tidak pernah oleh orang baru.
- Nama kartu dan tulisannya sudah disetujui. Pakai persis, jangan diubah tanpa bertanya.
- Jangan memasang layanan atau mengubah Cloudflare Tunnel sebelum disetujui pemilik gim.
- Jangan memakai nama, logo, gambar, atau teks dari Monopoly.
- Uang di kartu jangan dibuat mirip rupiah asli.

## Gaya bahasa

- Semua tulisan di layar memakai bahasa Indonesia yang wajar dan singkat.
- Satuan uangnya **Keping**.
- Jangan memakai kata "jatah". Pakai "meletakkan kartu".
- Jangan memakai tanda pisah panjang di tulisan mana pun.
- Bicaralah dengan pemilik gim dalam bahasa Indonesia.
