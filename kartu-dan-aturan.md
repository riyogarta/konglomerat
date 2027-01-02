# Konglomerat: Definisi Kartu dan Aturan

Dokumen ini berdiri sendiri dan menjadi acuan untuk mengerjakan gim di Claude Code.

- Gim kartu digital di web, 2 sampai 5 pemain, manusia dan bot. Untuk dimainkan sendiri, tidak dijual.
- Jumlah, nilai, dan cara kerja kartu mengikuti Monopoly Deal No Mercy. Nama, gambar, dan teks kartu dibuat sendiri. Jangan memakai nama, logo, tokoh, desain, atau teks aslinya.
- Satuan uang: **Kong**.
- Nama gim: **Konglomerat**.
- **Nama semua kartu sudah final dan disetujui pemilik gim** (properti, sewa, dan 14 kartu aksi). Di kode, pisahkan ID kartu dari nama tampilan supaya nama mudah diganti.
- **Setiap kartu aksi, sewa, dan properti serbaguna punya teks penjelasan singkat di bawah namanya**, supaya pemain baru langsung paham gunanya. Teksnya ditulis sendiri dalam bahasa Indonesia, bukan terjemahan kartu asli. Pakai persis teks di tabel "Teks yang tercetak di kartu" pada akhir bagian 6.
- Semua aturan di dokumen ini sudah disetujui pemilik gim. Kalau menemukan hal yang belum diatur: celah kecil yang jawabannya sudah tersirat dari aturan yang ada diputuskan sendiri, dicatat di dokumen ini, lalu dilaporkan di akhir tahap. Yang pilihannya benar-benar mengubah cara main ditanyakan dulu.

## 1. Ringkasan dek

| Kelompok | Jumlah |
|---|---|
| Uang | 18 |
| Properti biasa | 28 |
| Properti Dwiwarna | 9 |
| Properti Bebas | 2 |
| Sewa | 16 |
| Aksi (14 jenis) | 42 |
| **Total kartu main** | **115** |

Jumlah itu untuk dek dasar. Kartu tambahan (6.1) hanya ikut dikocok kalau opsinya diaktifkan.

Lima kartu panduan pada versi fisik diganti layar bantuan. Tiap pemain punya 3 Surat Utang (total 15). **Surat Utang** adalah penanda utang, bukan kartu dan bukan uang: tidak punya nilai dan tidak bisa dipakai membayar. Bentuknya di layar **benar-benar seperti surat** (selembar kertas), bukan koin, keping, atau chip, dan jelas berbeda dari kartu uang. Tiap pemain punya warna sendiri (5 warna berbeda). Suratnya memakai warna pemain itu dan bertuliskan nama pemain yang berutang, supaya jelas milik siapa saat dipegang lawan.

## 2. Uang (18)

| Nilai | Jumlah |
|---|---|
| 1 Kong | 4 |
| 2 Kong | 4 |
| 3 Kong | 3 |
| 4 Kong | 3 |
| 5 Kong | 2 |
| 10 Kong | 1 |
| 15 Kong | 1 |

Total 18 lembar. Jangan ditambah. (Lembar 20 Kong pernah dibahas hanya sebagai ide untuk versi lain nanti.)

## 3. Properti biasa (28)

Lokasi memakai tempat nyata dari seluruh Indonesia. Nama tempat ditulis besar di kartu, lalu kota atau daerahnya (yang dalam kurung) ditulis kecil di bawahnya. Ini wajib ada di setiap kartu properti biasa, supaya sekalian menambah pengetahuan, misalnya kalau ada anak yang ikut main. Ini bukan gim khusus anak.

Semua 28 nama lokasi di bawah ini sudah disetujui pemilik gim.

Kolom sewa dibaca menurut jumlah kartu yang dimiliki: 1 / 2 / 3 / 4. Satuan Kong.

| Warna | Set | Nilai bayar | Sewa | Nama lokasi |
|---|---|---|---|---|
| Cokelat | 2 | 1 | 1 / 2 | Gang Kelinci (Jakarta), Pasar Terapung (Banjarmasin) |
| Biru muda | 3 | 1 | 1 / 2 / 3 | Pantai Losari (Makassar), Pantai Parangtritis (Yogyakarta), Pantai Senggigi (Lombok) |
| Merah muda | 3 | 2 | 1 / 2 / 4 | Kotagede (Yogyakarta), Kota Tua (Jakarta), Kayutangan (Malang) |
| Jingga | 3 | 2 | 1 / 3 / 5 | Jalan Braga (Bandung), Jalan Malioboro (Yogyakarta), Jalan Legian (Bali) |
| Merah | 3 | 3 | 2 / 3 / 6 | Jam Gadang (Bukittinggi), Jembatan Ampera (Palembang), Benteng Rotterdam (Makassar) |
| Kuning | 3 | 3 | 2 / 4 / 6 | Danau Toba (Sumatera Utara), Gunung Bromo (Jawa Timur), Labuan Bajo (Nusa Tenggara Timur) |
| Hijau | 3 | 4 | 2 / 4 / 7 | Bunaken (Sulawesi Utara), Ubud (Bali), Raja Ampat (Papua Barat Daya) |
| Biru tua | 2 | 4 | 3 / 8 | Menteng (Jakarta), Sudirman (Jakarta) |
| Bandara (hitam) | 4 | 2 | 1 / 2 / 3 / 4 | Bandara Soekarno-Hatta (Tangerang), Bandara Ngurah Rai (Bali), Bandara Kualanamu (Deli Serdang), Bandara Sultan Hasanuddin (Makassar) |
| Layanan (abu-abu) | 2 | 2 | 1 / 2 | PLTA Sigura-gura (Sumatera Utara), Waduk Jatiluhur (Purwakarta) |

Di muka kartu, keempat properti Bandara ditulis tanpa kata "Bandara" (misalnya "Soekarno-Hatta"), seperti `mockup-kartu.html`. Nama lengkap dipakai di keterangan saat kartu diketuk dan di catatan permainan.

## 4. Properti serbaguna (11)

Dua warna (9), nama: **Properti Dwiwarna**. Tiap kartu dipakai sebagai salah satu dari dua warnanya, punya nilai, dan bisa dipakai membayar.

| Pasangan | Jumlah | Nilai |
|---|---|---|
| Merah muda / Jingga | 2 | 2 |
| Merah / Kuning | 2 | 3 |
| Biru muda / Cokelat | 1 | 1 |
| Biru muda / Bandara | 1 | 4 |
| Hijau / Biru tua | 1 | 4 |
| Hijau / Bandara | 1 | 4 |
| Bandara / Layanan | 1 | 2 |

Bebas warna (2), nama: **Properti Bebas**. Nilainya 0, jadi tidak bisa dipakai membayar, tetapi tetap bisa diambil lawan (lihat 7.7). Kartu ini mewakili semua warna, dan satu set tidak boleh hanya berisi kartu ini.

Warna kartu serbaguna dipilih saat diletakkan dan setelah itu **terkunci**, kecuali opsi Bebas Ganti Warna diaktifkan (lihat 7.8). Isi kelompok tidak boleh melebihi ukuran set.

## 5. Sewa (16)

Semua lawan membayar.

| Nama | ID | Jumlah | Nilai bank | Efek |
|---|---|---|---|---|
| Tagih Sewa | `rent_pair` | 5 | 1 | Pilih satu dari dua warna di kartu |
| Tagih Sewa Ganda | `double_rent_pair` | 5 | 1 | Sama, sewanya dikali dua |
| Tagih Sewa Bebas | `rent_any` | 3 | 3 | Pilih warna apa pun yang dimiliki |
| Tagih Sewa Ganda Bebas | `double_rent_any` | 3 | 3 | Warna apa pun, sewanya dikali dua |

Pasangan warna untuk Tagih Sewa dan Tagih Sewa Ganda, masing-masing satu kartu: Cokelat/Biru muda, Merah muda/Jingga, Merah/Kuning, Hijau/Biru tua, Bandara/Layanan.

## 6. Aksi (42)

| Nama | ID | Jumlah | Nilai bank | Efek |
|---|---|---|---|---|
| Akuisisi Paksa | `steal_set` | 3 | 3 | Rebut satu set lengkap milik satu lawan, beserta Renovasi di atasnya |
| Akuisisi Warna | `steal_color` | 3 | 3 | Pilih satu warna, ambil semua properti warna itu dari semua lawan. Termasuk dari set lengkap, dan kartu serbaguna yang sedang berwarna itu (lihat 7.7) |
| Akuisisi Properti | `steal_one_each` | 3 | 4 | Ambil satu properti pilihanmu dari tiap lawan |
| Sita Aset | `strip_properties` | 2 | 5 | Satu lawan menyimpan satu properti, sisanya ia bagikan ke pemain lain sesuai pilihannya |
| Rampok | `steal_bank_each` | 3 | 4 | Ambil satu kartu pilihanmu dari bank tiap lawan |
| Kena Pajak | `strip_bank` | 2 | 5 | Satu lawan menyimpan satu kartu bank, sisanya ia bagikan ke pemain lain sesuai pilihannya |
| Tukar Paksa | `swap_bank` | 2 | 4 | Tukar seluruh isi bank dengan satu lawan. Bankmu tidak boleh kosong |
| Palak | `charge_ten` | 3 | 2 | Satu lawan membayar 10 Kong |
| Utang Paksa | `force_debt` | 3 | 2 | Ambil satu Surat Utang milik satu lawan |
| Razia | `steal_hand_type` | 3 | 5 | Pilih satu lawan dan satu jenis (properti, uang, atau aksi). Semua kartu jenis itu di tangannya pindah ke tanganmu |
| Renovasi | `rent_booster` | 3 | 3 | Pasang pada properti atau kelompok warna milikmu, sewa +5 Kong. Set tidak harus lengkap. Maksimal satu per warna untuk tiap pemain (7.9) |
| Cangkul | `draw_to_seven` | 4 | 1 | Ambil kartu sampai tanganmu berisi 7 |
| Giliran Lagi | `extra_turn` | 3 | 1 | Langsung mulai giliran baru, letakkan sampai 3 kartu (rincian di 7.11) |
| Tidak! | `block` | 5 | 4 | Batalkan aksi yang mengenai dirimu, juga di luar giliran. Bisa dibalas dengan kartu Tidak! lain |

### 6.1 Kartu tambahan (opsional, 10)

Kartu buatan sendiri yang tidak ada di gim acuan. **Bukan bagian dari dek dasar.** Kelimanya satu paket di bawah satu opsi, **Kartu Tambahan**, bawaannya mati. Kalau diaktifkan, semuanya ikut dikocok dan dek menjadi 125 kartu. Datanya dipisah dari dek dasar supaya mudah ditambah.

| Nama | ID | Jumlah | Nilai bank | Teks di kartu |
|---|---|---|---|---|
| Masuk Penjara | `jail` | 2 | 3 | Pilih satu lawan. Ia kehilangan satu giliran. |
| Operasi Tangkap Tangan | `sting` | 2 | 5 | Pilih lawan yang punya dua set lengkap dan uang di bank. Semua hartanya hasil korupsi! Properti, bank, dan kartu di tangannya dibuang. Ia juga kehilangan satu giliran. |
| Ulang Tahun | `birthday` | 3 | 3 | Setiap lawan memberimu 3 Kong. Kalau ia punya satu set lengkap, 6 Kong. Dua set lengkap, 9 Kong. Ditambah satu kartu dari banknya, ia yang memilih. |
| Peninjauan Kembali | `rewind` | 2 | 4 | Pilih satu aksi dalam putaran terakhir. Semua kembali seperti sebelum aksi itu dimainkan. |
| Inflasi | `inflation` | 1 | Tidak bisa disimpan | Setiap lawan kehilangan satu properti dan satu kartu dari banknya, kamu yang memilih. Semuanya kembali ke dek, lalu dikocok. |

Rinciannya di 7.13. Kartu Tidak! hanya punya satu versi: kalimat "Kecuali Inflasi dan Peninjauan Kembali." selalu tercetak, juga saat opsi ini mati.

### Teks yang tercetak di kartu (sudah disetujui)

| Kartu | Teks |
|---|---|
| Properti Dwiwarna | Pilih satu dari dua warna ini saat meletakkannya. |
| Properti Bebas | Pilih warna apa saja saat meletakkannya. Tidak bisa dipakai membayar. |
| Tagih Sewa | Pilih satu dari dua warna ini. Semua lawan membayar sewanya kepadamu. |
| Tagih Sewa Ganda | Pilih satu dari dua warna ini. Semua lawan membayar dua kali sewanya kepadamu. |
| Tagih Sewa Bebas | Pilih satu warna milikmu. Semua lawan membayar sewanya kepadamu. |
| Tagih Sewa Ganda Bebas | Pilih satu warna milikmu. Semua lawan membayar dua kali sewanya kepadamu. |
| Tidak! | Batalkan kartu lawan yang mengenaimu. Bisa dipakai kapan saja, juga untuk membalas Tidak! lawan. Kecuali Inflasi dan Peninjauan Kembali. |
| Akuisisi Paksa | Pilih satu lawan. Ambil satu set lengkap miliknya, termasuk Renovasinya. |
| Akuisisi Warna | Pilih satu warna. Ambil semua properti warna itu dari semua lawan, termasuk dari set lengkap. |
| Akuisisi Properti | Ambil satu properti pilihanmu dari setiap lawan. Boleh dari set lengkap. |
| Sita Aset | Pilih satu lawan. Ia hanya boleh menyimpan satu properti, sisanya wajib ia bagikan ke pemain lain. |
| Rampok | Ambil satu kartu pilihanmu dari bank setiap lawan. |
| Kena Pajak | Pilih satu lawan. Ia hanya boleh menyimpan satu kartu di banknya, sisanya wajib ia bagikan ke pemain lain. |
| Tukar Paksa | Pilih satu lawan. Tukar seluruh isi bankmu dengan seluruh isi banknya. Bankmu tidak boleh kosong. |
| Palak | Pilih satu lawan. Ia harus membayarmu 10 Kong. |
| Utang Paksa | Pilih satu lawan. Ambil satu Surat Utang miliknya. Di gilirannya nanti, ia wajib menebusnya dengan satu kartu dari tangannya. |
| Razia | Pilih satu lawan dan satu jenis kartu: properti, uang, atau aksi. Ambil semua kartu jenis itu dari tangannya. |
| Cangkul | Ambil kartu dari dek sampai tanganmu berisi 7 kartu. |
| Giliran Lagi | Giliranmu lagi. Letakkan sampai 3 kartu. |
| Renovasi | Pasang di salah satu kelompok propertimu. Sewanya naik 5 Kong. Satu warna hanya boleh satu Renovasi. |

## 7. Aturan main

Server adalah wasit. Semua aturan di bagian ini ditegakkan server, dan pilihan yang melanggar tidak ditampilkan atau tidak bisa ditekan di layar pemain.

### 7.1 Menang

- Pemenangnya pemain pertama yang punya 3 set lengkap berbeda warna di meja. Permainan langsung selesai, juga kalau itu terjadi pada giliran pemain lain.
- Dua set lengkap sewarna dihitung satu.
- Surat Utang yang belum lunas tidak menghalangi kemenangan.
- Pemeriksaan dilakukan setiap satu efek selesai. Kalau dua pemain memenuhi syarat bersamaan, yang menang pemain yang sedang giliran, lalu urutan searah jarum jam.
- Aksi yang mengenai beberapa lawan (semua kartu sewa, Akuisisi Warna, Akuisisi Properti, Rampok, Ulang Tahun, Inflasi) diselesaikan satu lawan demi satu lawan, searah jarum jam mulai dari pemain sesudah penyerang. Pemeriksaan menang dilakukan setiap satu lawan selesai.
- Permainan juga bisa berakhir tanpa tiga set lengkap, kalau dek dan tumpukan buangan habis (7.12).
- Kalau opsi Menang Bank 60 aktif, pemain yang total nilai kartu di banknya mencapai 60 Kong atau lebih juga menang. Pemeriksaannya sama dengan tiga set: setiap satu efek selesai, juga pada giliran pemain lain, dan kalau dua pemain memenuhi syarat bersamaan berlaku urutan di atas (keputusan pemilik gim 2 Januari 2027).

### 7.2 Persiapan

- Tiap pemain mendapat 5 kartu dan 3 Surat Utang.
- Permainan pertama di sebuah ruang: pemain pertama diacak.
- Permainan berikutnya di ruang yang sama: pemenang permainan sebelumnya jalan pertama, termasuk kalau pemenangnya bot. Kalau pemenangnya sudah keluar dari ruang, diacak.
- Giliran searah jarum jam.

### 7.3 Urutan giliran

1. Ambil 2 kartu. Kalau tangan kosong pada awal giliran, ambil 5 kartu. Kalau tangan habis di tengah giliran, tidak langsung mengambil kartu: tunggu awal giliran berikutnya, lalu ambil 5.
2. Lunasi Surat Utang yang dipegang lawan (7.6). Satu-satunya kartu yang boleh didahulukan adalah Peninjauan Kembali (7.13).
3. Letakkan kartu dari tangan, maksimal 3 kartu, boleh juga kurang atau tidak sama sekali. Melunasi Surat Utang ikut dihitung.
4. Buang kartu pilihan sendiri sampai tersisa maksimal 7 di tangan.

**Meletakkan kartu** adalah istilah resmi untuk memainkan satu kartu dari tangan pada giliran sendiri. Batasnya 3 kartu per giliran. Di gim dan di kartu selalu pakai istilah ini, jangan "jatah".

Yang dihitung sebagai meletakkan satu kartu: menyimpan kartu ke bank, menaruh properti, memakai aksi atau sewa, memasang Renovasi, melunasi Surat Utang, dan memakai kartu Tidak! atau Peninjauan Kembali pada giliran sendiri, termasuk untuk membalas.
Yang tidak dihitung: memakai kartu Tidak! atau Peninjauan Kembali pada giliran orang lain.

### 7.4 Tempat kartu

| Kartu | Bank | Meja (koleksi properti) | Dipakai efeknya |
|---|---|---|---|
| Uang | Ya | Tidak | Tidak ada efek |
| Properti biasa dan serbaguna | **Tidak pernah** | Ya | Tidak ada efek |
| Sewa dan aksi | Ya, sebagai uang | Tidak | Ya, lalu ke tumpukan buangan |
| Renovasi | Ya, sebagai uang | Ya, menempel pada properti | Ya, menempel dan tidak dibuang |

- Kartu aksi, sewa, atau Renovasi yang sudah masuk bank menjadi uang selamanya, juga setelah pindah ke bank pemain lain.
- Isi bank dan koleksi properti terlihat semua pemain. Isi tangan hanya terlihat pemiliknya, lawan hanya melihat jumlahnya.
- Properti di meja tidak bisa kembali ke tangan atau dipindah ke bank.

### 7.5 Membayar

- Bayar hanya dengan kartu bank dan properti di meja, tidak pernah dari tangan. Pembayar bebas memilih kartunya dan boleh mencampur keduanya, termasuk memecah set lengkapnya sendiri.
- Tidak wajib menghabiskan bank dulu sebelum menyerahkan properti.
- Tiap kartu dihitung sebesar nilainya. Total harus sama atau lebih dari tagihan. **Tidak ada kembalian.**
- Kartu bank masuk bank penerima. Properti masuk koleksi penerima, tidak pernah ke banknya.
- Properti Bebas tidak bisa dipakai membayar.
- Kalau semua kartu yang bisa dibayarkan tidak cukup: serahkan semuanya, ditambah **satu** Surat Utang, berapa pun kekurangannya. Properti Bebas tetap di pemiliknya.
- Istilah di layar: pemain **menerbitkan** Surat Utang. Contoh: "Kalau tidak cukup, kamu menerbitkan satu Surat Utang."
- Tidak boleh memilih berutang selama masih punya kartu yang bisa dibayarkan.
- Kalau ketiga Surat Utang sudah dipegang lawan, tidak ada Surat Utang baru dan sisa tagihan hangus.

### 7.6 Melunasi Surat Utang

- Dilakukan setelah mengambil kartu dan sebelum memainkan kartu lain untuk diri sendiri.
- Satu Surat Utang dilunasi dengan satu kartu apa pun dari tangan, berapa pun nilainya. Dihitung sebagai meletakkan satu kartu. Kalau berutang ke beberapa pemain, urutannya bebas dipilih.
- Penerima wajib langsung memainkannya dan tidak boleh menyimpannya di tangan: uang ke bank, properti ke koleksi, aksi boleh dipakai efeknya atau masuk bank.
- Empat kartu wajib masuk bank kalau diterima lewat pelunasan: Giliran Lagi, Renovasi, Tidak!, dan Peninjauan Kembali.
- Setelah itu Surat Utang kembali ke pemiliknya.
- Kalau kartu di tangan habis atau sudah meletakkan 3 kartu, sisa Surat Utang terbawa ke giliran berikutnya.

### 7.7 Apa yang boleh diambil dari lawan

**Set lengkap tidak kebal.** Ini beda utama dari versi klasik, jadi jangan memakai aturan klasik di sini.

| Kartu aksi | Properti lepas | Properti dalam set lengkap | Properti Bebas |
|---|---|---|---|
| Akuisisi Paksa | Tidak | Ya, satu set utuh | Ya, kalau bagian dari set itu |
| Akuisisi Properti | Ya, satu kartu | Ya, satu kartu, set jadi pecah | Ya, sebagai satu kartu itu |
| Akuisisi Warna | Ya, semua yang sewarna | Ya, semua yang sewarna | Hanya kalau warna terkuncinya sama dengan yang dipilih |
| Sita Aset | Ya, kecuali satu yang disimpan korban | Ya | Ya, kecuali itu yang disimpan |
| Pembayaran (pilihan pembayar) | Ya | Ya | **Tidak pernah** |

- Akuisisi Properti boleh memilih properti biasa, Properti Dwiwarna, atau Properti Bebas. Yang pindah hanya kartu yang dipilih, kartu lain di kelompoknya tetap di pemiliknya.
- Akuisisi Properti tidak bisa memilih Renovasi, karena Renovasi bukan properti. Kapan Renovasi ikut pindah: lihat tabel di 7.9.
- Akuisisi Warna, mode bawaan (warna terkunci): Properti Dwiwarna dan Properti Bebas hanya dihitung sebagai warna terkuncinya. Contoh: Properti Bebas yang terkunci Merah tidak terambil kalau yang disebut Hijau.
- Akuisisi Warna, kalau opsi Bebas Ganti Warna aktif, mengikuti gim acuan: Dwiwarna terambil kalau salah satu dari dua warnanya cocok, dan Properti Bebas selalu ikut terambil, warna apa pun yang disebut.
- Akuisisi Warna hanya bisa memilih warna yang dimiliki minimal satu lawan.
- Akuisisi Paksa hanya bisa dipakai kalau ada lawan yang punya set lengkap.
- Efek ini hanya mengenai properti di meja. Yang mengambil kartu dari tangan hanya Razia.
- Lawan yang tidak punya kartu yang diincar dilewati, dan tidak terkena Surat Utang.

### 7.8 Set dan properti serbaguna

- Kartu di atas ukuran set membentuk kelompok kedua dengan warna yang sama.
- **Kartu sewarna disusun otomatis oleh server**, setiap kali kartu di warna itu bertambah atau berkurang: set lengkap diisi lebih dulu, sebanyak mungkin, sisanya satu kelompok yang belum lengkap. Jadi per warna, tiap pemain paling banyak punya satu kelompok yang belum lengkap. Aturan isi kelompok di bagian ini tetap berlaku. Letak Renovasi mengikuti 7.9.
- Set tidak boleh hanya berisi Properti Bebas. Minimal ada satu properti biasa atau dua warna.
- **Warna terkunci (bawaan).** Pemain memilih warna Properti Dwiwarna atau Properti Bebas saat meletakkannya di meja. Setelah itu warnanya tidak bisa diubah pemiliknya, juga pada gilirannya sendiri. Ini sengaja berbeda dari gim acuan.
- **Opsi Bebas Ganti Warna** (bawaan: mati). Kalau diaktifkan, berlaku aturan gim acuan: pemain boleh mengubah warna kartu serbaguna miliknya kapan saja pada gilirannya sendiri, sesering apa pun, dan itu tidak dihitung sebagai meletakkan kartu. Tidak boleh pada giliran orang lain. Properti Dwiwarna tetap hanya di antara dua warnanya. Renovasi tidak ikut pindah, kecuali kartu serbaguna itu satu-satunya kartu di kelompoknya.
- Kalau properti lain di kelompoknya hilang, kartu serbaguna tetap di warna itu, dan bisa dilengkapi lagi dengan kartu sewarna.
- Properti Bebas yang berdiri sendiri tidak bisa ditagih sewanya.
- **Warna tetap terkunci walaupun kartunya pindah pemilik**, lewat kartu aksi apa pun atau sebagai pembayaran. Pemilik baru menerima kartu itu dengan warna yang sama.
- Pengecualian: kartu serbaguna yang diserahkan dari tangan untuk melunasi Surat Utang belum pernah diletakkan, jadi penerimanya yang memilih warnanya, lalu terkunci.
- Kalau opsi Bebas Ganti Warna aktif, pemilik baru boleh mengubah warnanya pada gilirannya sendiri.

### 7.9 Sewa dan Renovasi

- Sewa dihitung dari jumlah kartu dalam satu kelompok warna, dan ditagihkan ke semua lawan. Harus punya minimal satu kartu warna itu.
- Kalau punya dua kelompok sewarna, sewa selalu dihitung dari kelompok dengan sewa tertinggi, termasuk tambahan Renovasi. Pemain tidak memilih kelompoknya.
- Satu pemain hanya boleh punya satu Renovasi per warna, juga kalau warna itu terdiri dari dua kelompok. Set tidak harus lengkap, dan semua warna boleh, termasuk Bandara dan Layanan.
- Renovasi di satu warna menempel pada set lengkap warna itu. Kalau belum ada set lengkap, pada kelompok yang ada. Set lengkap yang masih utuh tidak dibongkar saat kartu warna itu disusun ulang (7.8), dan Renovasi tetap di set yang ditempelinya. Kalau ada dua set lengkap sewarna, Renovasi menempel pada salah satunya, sewanya sama. Kalau set yang ditempeli Renovasi pecah dan masih ada set lengkap lain sewarna, Renovasi pindah ke set itu.
- Renovasi menambah sewa 5 Kong. Untuk sewa ganda: tambah 5 dulu, baru dikali dua. Contoh: Hijau lengkap dengan Renovasi = (7 + 5) x 2 = 24.
- Renovasi tidak bisa dipindah sendiri, dan tidak bisa dipilih langsung oleh kartu pengambil properti. Ia hanya ikut properti yang ditempelinya:

| Kejadian | Renovasi |
|---|---|
| Satu set direbut dengan Akuisisi Paksa | Ikut pindah. Kalau korban punya dua set lengkap sewarna, penyerang memilih set yang mana, dan Renovasi hanya ikut kalau set itu yang ditempeli. Layar harus menunjukkan set mana yang ditempeli Renovasi |
| Seluruh kelompok terambil Akuisisi Warna | Ikut pindah |
| Properti yang diambil atau dibayarkan adalah satu-satunya kartu di kelompok itu | Ikut pindah |
| Hanya sebagian kartu kelompok yang diambil atau dibayarkan | Tetap di kelompok semula |
| Sita Aset | Ikut salah satu properti yang dilepas dari kelompoknya, korban memilih yang mana. Kalau kelompok itu tidak melepas apa pun, Renovasi tetap |
| Inflasi mengambil satu-satunya properti di kelompok itu | Ikut kembali ke dek |

- Kalau penerima sudah punya Renovasi di warna yang sama, Renovasi yang baru datang masuk bank penerima, senilai 3 Kong. Ini juga berlaku kalau set yang direbut menjadi kelompok kedua: satu pemain hanya boleh punya satu Renovasi per warna.
- Renovasi yang terpasang boleh dipakai membayar senilai 3 Kong, lalu masuk bank penerima.
- Kalau Renovasi ikut pindah karena properti terakhir di kelompoknya dibayarkan, Renovasi itu ikut dihitung 3 Kong dalam pembayaran.

### 7.10 Kartu Tidak!

- Bisa dipakai saat kartu aksi atau sewa lawan mengenai diri sendiri, termasuk di luar giliran. Hanya melindungi pemakainya, pemain lain tetap kena.
- Bisa dibalas dengan kartu Tidak! lain. Jumlah kartu Tidak! ganjil berarti aksi batal, genap berarti aksi jalan. Contoh: A menagih sewa, B memakai Tidak! (batal), A membalas dengan Tidak! (sewa jalan lagi), B boleh membalas lagi kalau masih punya. Yang boleh saling membalas hanya penyerang dan sasaran.
- Pada giliran sendiri dihitung sebagai meletakkan satu kartu, jadi tidak bisa dipakai kalau sudah meletakkan 3 kartu. Ini terjadi dalam dua keadaan: membalas Tidak! lawan, atau menangkis kartu aksi yang baru diserahkan untuk melunasi Surat Utang dan langsung dipakai penerimanya.
- Tidak bisa menolak Surat Utang akibat kurang bayar, tetapi bisa menangkal Utang Paksa.
- Kartu aksi yang ditangkis tetap dibuang dan tetap dihitung sebagai kartu yang diletakkan.
- **Tombol di layar** (aturan kartunya tidak berubah): tombol "Pakai Tidak!" hanya muncul di layar pemain yang diserang dan memang punya kartunya. Yang tidak punya tidak ditanya apa-apa. Kalau diserang dengan tagihan, tombol itu ada di layar pembayaran yang sama. Layar pemain lain tidak pernah menunjukkan siapa yang sedang ditanya.

### 7.11 Rincian aksi lain

- **Giliran Lagi:** boleh dimainkan sebagai kartu pertama, kedua, atau ketiga. Begitu dimainkan, giliran sekarang langsung selesai dan **sisa kartu yang masih boleh diletakkan hangus**. Sesuaikan tangan ke maksimal 7, lalu mulai giliran baru lengkap: ambil kartu, lunasi Surat Utang, letakkan maksimal 3 kartu. Memainkannya terlalu cepat adalah kesalahan pemain yang disengaja menjadi bagian permainan: jangan dicegah dan jangan diberi peringatan. Soal sisa yang hangus ini **hanya untuk server**: jangan ditulis di kartu, di penjelasan kartu, atau di halaman Aturan Main.
- **Tukar Paksa:** bank sendiri minimal berisi satu kartu. Bank lawan boleh kosong.
- **Razia:** kartu sewa, kartu Tidak!, dan Renovasi dihitung sebagai aksi. Properti Bebas dihitung sebagai properti. Boleh memilih jenis yang ternyata tidak ada di tangan lawan: hasilnya kosong, dan kartu Razia tetap dihitung sebagai kartu yang diletakkan.
- **Cangkul:** kalau tangan sudah berisi 7 atau lebih, tidak mengambil apa-apa.
- **Utang Paksa:** hanya bisa ke lawan yang masih memegang Surat Utang miliknya sendiri.
- **Rampok:** penyerang yang memilih kartunya. Bank kosong dilewati.
- **Sita Aset:** penyerang termasuk penerima. Tiap kartu yang dilepas boleh diberikan ke pemain mana saja selain korban.
- **Sita Aset dan Kena Pajak saat berdua:** semua kartu yang dilepas jatuh ke penyerang.

### 7.12 Dek habis

Kocok tumpukan buangan jadi dek baru. Kalau dek dan tumpukan buangan sama-sama kosong, pemain hanya mengambil kartu yang ada, kekurangannya dilewati.

Kalau dek dan tumpukan buangan sama-sama habis, dan selama 3 putaran penuh tidak ada pemain yang meletakkan kartu, permainan selesai. 3 putaran penuh berarti tiap kursi sudah mendapat 3 giliran, termasuk giliran yang dilewati karena penjara. Hitungan dimulai saat dek dan buangan sama-sama habis, dan kembali ke nol begitu ada yang meletakkan kartu atau ada kartu masuk tumpukan buangan. Pemenangnya ditentukan berurutan:

1. Set lengkap terbanyak, dihitung seperti 7.1 (dua set sewarna dihitung satu).
2. Total bank.
3. Total nilai properti di meja.
4. Diundi.

### 7.13 Rincian kartu tambahan

Hanya berlaku kalau opsi Kartu Tambahan aktif. Untuk Razia, semuanya dihitung sebagai aksi.

**Masuk Penjara**

- Bisa dipakai ke lawan mana saja. Bisa ditolak dengan Tidak!.
- Giliran berikutnya milik sasaran dilewati seluruhnya: tidak mengambil kartu, tidak melunasi Surat Utang, dan tidak meletakkan kartu. Setelah itu ia main seperti biasa.
- Selama di penjara ia tetap bisa diserang dan ditagih, dan tetap boleh memakai Tidak!.
- **Hukumannya bertumpuk.** Setiap kartu Masuk Penjara, atau Operasi Tangkap Tangan yang sah, menambah satu giliran yang dilewati. Sisa hukuman terlihat di papan nama pemain itu.

**Operasi Tangkap Tangan**

- Namanya selalu ditulis lengkap di layar, jangan disingkat OTT.
- Sasaran harus memenuhi **dua syarat sekaligus**: punya dua set lengkap (warnanya boleh sama atau berbeda), dan ada minimal satu kartu di banknya. Kartu aksi yang disimpan di bank ikut dihitung sebagai uang. Kedua syarat juga berlaku untuk pemain yang sedang di penjara. Kalau tidak ada lawan yang memenuhi, kartu ini hanya bisa disimpan di bank.
- Semua properti di meja (dengan Renovasinya), semua isi bank, dan semua kartu di tangan sasaran masuk tumpukan buangan. **Tidak ada yang dibagikan ke pemain lain.** Kalau ada Inflasi di tangan sasaran, kartu itu tidak masuk tumpukan buangan (lihat Inflasi).
- Ia juga masuk penjara satu giliran, dengan aturan yang sama seperti Masuk Penjara. Pada giliran berikutnya yang benar-benar ia mainkan, tangannya kosong sehingga ia mengambil 5 kartu (7.3).
- Surat Utang bukan kartu, jadi tidak ikut dibuang dan tetap di pemegangnya. Utangnya ditagih lagi begitu ia mendapat giliran.
- Kalau sasaran sudah di penjara, hartanya disita dan hukumannya bertambah satu giliran.
- Bisa ditolak dengan Tidak!.
- **Tujuan rancangannya:** pemain dengan dua set harus memilih antara menyimpan uang (rawan ditangkap) dan mengosongkan bank (rawan kehilangan properti saat ditagih). Jangan memberi peringatan soal ini kepada pemain. Bot harus ikut mempertimbangkannya.

**Ulang Tahun**

- Tagihan tiap lawan dihitung dari set lengkap miliknya saat kartu dimainkan: belum ada 3 Kong, satu set 6 Kong, dua set 9 Kong. Dibayar menurut 7.5, termasuk Surat Utang kalau tidak cukup.
- Setelah membayar, tiap lawan menambah satu kartu dari banknya, dipilih oleh lawan itu sendiri. Kalau banknya kosong, tambahan ini dilewati dan tidak menjadi utang.
- Bisa ditolak dengan Tidak!, hanya untuk pemakainya. Penolakan berlaku untuk tagihan dan tambahannya.

**Peninjauan Kembali (PK)**

- Hanya bisa dimainkan pada giliran sendiri, setelah mengambil kartu, dan **harus sebagai peletakan pertama**. Boleh dimainkan sebelum melunasi Surat Utang. Satu-satunya pengecualian adalah untuk membatalkan PK lain.
- Siapa saja boleh memakainya, juga untuk menolong pemain lain. Yang dipilih adalah satu kartu aksi atau sewa milik lawan yang dimainkan sejak giliran pemakai PK sebelumnya berakhir. Giliran yang dilewati karena penjara tetap dihitung sebagai giliran yang sudah berakhir, jadi PK tidak pernah bisa memilih aksi yang sudah lewat satu putaran. Kalau pemakai PK belum pernah mendapat giliran, dihitung sejak permainan dimulai. Kartu Tidak! tidak bisa dipilih, tetapi aksi yang sudah ditangkis dengan Tidak! tetap bisa dipilih.
- Tidak bisa ditolak dengan Tidak!. Hanya bisa dibatalkan dengan PK lain, oleh pemain mana saja, di luar giliran, langsung saat PK itu dimainkan. Saat ada yang memakai PK, tombol untuk membatalkannya hanya muncul di layar pemain lain yang punya PK, bersamaan, dengan waktu 15 detik. Kalau tidak ada yang punya, permainan langsung lanjut. Layar pemain lain tidak pernah menunjukkan siapa yang sedang ditanya. Bisa berbalas: jumlah PK ganjil berarti permainan mundur, genap berarti tidak. PK yang dipakai pada giliran sendiri, termasuk untuk membalas, dihitung sebagai meletakkan satu kartu, sama seperti kartu Tidak!.
- **Seluruh permainan mundur** ke keadaan tepat sebelum aksi itu: meja, bank, tangan, urutan dek, tumpukan buangan, Surat Utang, status penjara, dan giliran. Semua yang terjadi sesudahnya ikut batal.
- Yang tidak ikut kembali: kartu aksi yang dibatalkan dan semua kartu PK yang dipakai. Semuanya masuk tumpukan buangan.
- Permainan dilanjutkan dari pemain yang aksinya dibatalkan. Ia **tidak mengambil kartu lagi**, dan aksi yang batal tetap dihitung sebagai satu kartu yang sudah diletakkan. Ia boleh memakai sisanya atau selesai.
- Dek **tidak dikocok ulang**, jadi pemain berikutnya mengambil kartu yang sama seperti sebelumnya, lalu bebas bermain berbeda. Simpan juga keadaan pengacak, supaya kalau dek habis dan dikocok lagi, hasilnya sama.
- Pemakai PK nanti tetap mengambil 2 kartu. Kalau PK-nya baru diambil setelah aksi itu, ia mendapat satu kartu yang sudah ia ketahui dan satu kartu baru. Kalau PK sudah ada di tangannya sejak sebelum aksi itu, ia mendapat dua kartu yang sama.
- Tidak bisa melewati Inflasi: aksi sebelum Inflasi terakhir, dan Inflasi itu sendiri, tidak bisa dipilih. Contoh: A beraksi, B beraksi, C memainkan Inflasi, D beraksi. E hanya bisa memilih aksi D.
- Tidak bisa dipakai setelah permainan dimenangkan.
- Server menyimpan keadaan permainan sebelum setiap kartu aksi, cukup untuk satu putaran. Layar menampilkan daftar aksi yang bisa dipilih.

Contoh: A beraksi, B beraksi, lalu C mengambil 2 kartu dan salah satunya PK. C memakai PK untuk aksi A. Aksi B batal, lalu aksi A batal. PK dan kartu aksi A dibuang, satu kartu lain milik C kembali ke dek. A melanjutkan sisa peletakannya tanpa mengambil kartu, B mengambil 2 kartu yang sama, lalu C mengambil satu kartu yang sudah diketahui dan satu kartu baru.

**Inflasi**

- Hanya ada satu kartu, dan bisa dipakai **tiga kali** dalam satu permainan. Setelah pemakaian ketiga, kartunya keluar dari permainan.
- Pemakainya tidak kena. Tiap lawan kehilangan satu properti di meja dan satu kartu di banknya. Pemakai Inflasi yang memilih kartunya. Kalau hanya punya satu, ya habis. Kalau tidak punya, bagian itu dilewati.
- Kartu yang hilang dan kartu Inflasi kembali ke dek, lalu dek dikocok.
- Tidak bisa ditolak dengan Tidak!, dan tidak bisa dibatalkan dengan PK.
- Tidak bisa disimpan di bank, jadi juga tidak bisa dipakai membayar.
- Tidak bisa dipakai untuk melunasi Surat Utang, karena bukan aset.
- Kalau dibuang karena tangan lebih dari 7, **tetap dihitung sebagai satu dari tiga kali**, tetapi tidak ada kartu lawan yang ditarik. Anggapannya inflasi terjadi, lalu segera diatasi. Kabar Ekonomi ikut berubah, kartunya kembali ke dek dan dek dikocok (atau keluar dari permainan kalau itu yang ketiga), dan PK tidak bisa melewatinya.
- Kalau Inflasi terbuang lewat Operasi Tangkap Tangan, perlakuannya sama persis seperti dibuang karena tangan lebih dari 7.
- Kalau properti yang diambil Inflasi adalah satu-satunya kartu di kelompok yang ber-Renovasi, Renovasinya ikut kembali ke dek. Kalau properti lain di kelompok itu masih ada, Renovasi tetap di kelompoknya.

**Kabar Ekonomi di meja**

Satu baris berita di meja, terlihat semua pemain. **Tetap muncul walaupun opsi Kartu Tambahan mati**, dan dalam keadaan itu selalu memakai kalimat pertama.

| Inflasi sudah terjadi | Tulisan |
|---|---|
| Belum pernah | Ekonom: inflasi terkendali, tetapi berpotensi terjadi hingga 3 kali. |
| 1 kali | Ekonom: tekanan inflasi berlanjut, diperkirakan hingga 2 kali lagi. |
| 2 kali | Ekonom: waspadai satu gelombang inflasi lagi sebelum pasar stabil. |
| 3 kali | Bank Konglomerat: inflasi berakhir, harga kembali stabil. |

## 8. Ruang main

- 2 sampai 5 kursi. Pembuat ruang menentukan jumlah kursi dan mana yang diisi manusia atau bot. Satu manusia lawan 4 bot juga bisa.
- Teman bergabung dengan kode ruang. Kodenya 4 huruf atau angka acak, dibuat otomatis oleh server saat ruang dibuat, dan tidak boleh sama dengan ruang lain yang masih aktif. Hindari karakter yang mirip: O dan 0, I dan 1.
- Tidak ada pendaftaran akun, cukup nama. Kalau ada nama yang sama di satu ruang, yang belakangan diberi pembeda, misalnya "Rani 2".
- **Nama bot** diambil acak oleh server dari daftar ini, tanpa ada yang sama dalam satu ruang: Lari Pagi, Warung Bufet, Jensen Uang, Jeff Besok, Li Kasbon, Amancio Warteg, Elon Mesem, Bill Getuk, Jek Emak, Stip Balsem, Carlos Selimut, Mark Sugihberg. Itu plesetan nama pengusaha dunia. Hanya namanya, jangan memakai wajah atau sindiran tentang orang aslinya.
- **Jangan menulis kata "Bot" di nama atau keterangannya.** Pembedanya warna: kursi, papan nama, dan baris hasil akhir bot berlatar ungu (`#5b3f7d`), pemain manusia biru kehijauan. Gambar robot kecil tetap dipakai, dan keterangannya "Dimainkan komputer". Pengecualian: tulisan "Isi bot" dan "sekarang dimainkan bot" boleh tetap dipakai. Warna Surat Utang tetap mengikuti warna kursi. Kalau bot menggantikan pemain sementara, namanya tetap nama pemain itu, tetapi latarnya ungu selama digantikan.
- Kursi yang sejak awal diisi bot tetap bot sampai selesai. Pemain baru tidak bisa menggantikannya.
- Pemain yang putus koneksi digantikan bot sementara setelah 90 detik tanpa sambungan. Kalau tersambung lagi sebelum itu, kursinya tetap ia pegang (keputusan pemilik gim 2 Januari 2027).
- Pembuat ruang punya tombol untuk mengganti pemain yang diam (masih terhubung tapi tidak bergerak) dengan bot sementara. Pemain itu bisa mengambil lagi kursinya saat kembali, dengan prosedur yang sama seperti putus koneksi.
- Hanya pemain semula yang bisa mengambil kembali kursinya, dibuktikan dengan token rahasia yang diberikan saat bergabung dan disimpan di perambannya. Kendali kembali setelah giliran bot selesai.
- Kalau pembuat ruang keluar atau putus koneksi, perannya otomatis pindah ke pemain manusia yang bergabung paling awal setelah dia, dan permainan jalan terus. Kalau dia kembali, dia mendapat kursinya lagi, tapi tidak lagi sebagai pembuat ruang.
- Di ruang tunggu, pembuat ruang bisa mengeluarkan pemain manusia lain dengan tombol Keluarkan di kursinya, setelah menjawab pertanyaan "Keluarkan Rani dari ruang?". Kursinya menjadi kosong, semua pemain mendapat kabar "Rani dikeluarkan dari ruang.", dan pemain itu kembali ke layar depan dengan pesan "Kamu dikeluarkan dari ruang oleh pembuat ruang." Tokennya tidak berlaku lagi, tetapi ia boleh masuk lagi dengan kode ruang yang sama. Selama permainan dan di layar pemenang tombol ini tidak ada (keputusan pemilik gim 2 Januari 2027).
- Kalau tidak ada manusia yang terhubung sama sekali, permainan berhenti sementara dan dilanjutkan saat ada pemain semula yang kembali.
- Server yang memegang isi dek dan tangan semua pemain. Tiap pemain hanya dikirimi kartunya sendiri.
- Server memvalidasi setiap langkah menurut bagian 7. Layar pemain hanya menawarkan langkah yang sah.

### Permainan berikutnya di ruang yang sama

- Setelah permainan selesai, ruang tidak dibubarkan. Ada tombol untuk memulai permainan baru dengan pemain yang sama, tanpa membuat ruang baru.
- **Tiap pemain manusia menekan tombol itu sebagai tanda siap.** Ronde baru mulai begitu semua pemain manusia yang masih di ruang sudah menekannya. Bot selalu dianggap siap.
- Status tiap pemain manusia selalu terlihat di layar pemenang, misalnya "Rani siap main lagi" atau "Dimas belum siap". Setiap kali ada yang siap, muncul pemberitahuan ke semua pemain, misalnya "Dimas siap main ronde lagi."
- Pemain yang keluar tidak ditunggu lagi, dan kursinya diisi bot. Kalau mau diisi teman baru, kembali dulu ke ruang tunggu.
- Di layar pemenang tidak ada bot sementara. Begitu permainan selesai, kursi yang sedang dimainkan bot sementara kembali menjadi kursi pemain itu, dan pemain yang terputus tidak lagi digantikan bot. Pembuat ruang juga tidak bisa mengganti pemain dengan bot di layar ini. Pemain yang terputus lebih dari 90 detik di layar pemenang dianggap keluar, seperti menekan Keluar: kursinya diisi bot dan ia tidak ditunggu lagi. Kalau semua yang tersisa sudah siap, ronde baru langsung dimulai. Aturan ini hanya berlaku selama masih ada pemain manusia yang tersambung; ruang yang sepi diurus aturan 5 menit (keputusan pemilik gim 2 Januari 2027).
- Nama tombol: **Ronde Baru**. Jangan "Giliran Lagi", karena itu nama kartu.
- Dek dikocok ulang lengkap, semua kartu dan Surat Utang dikembalikan, dan pemenang sebelumnya jalan pertama (7.2).

### Opsi permainan

| Opsi | Bawaan | Kalau diaktifkan |
|---|---|---|
| Bebas Ganti Warna | Mati | Warna Properti Dwiwarna dan Properti Bebas boleh diubah pada giliran sendiri. Cara kerja Akuisisi Warna ikut berubah (7.7) |
| Batas Waktu | 0 | Detik per giliran, diatur pembuat ruang dengan tombol − dan +, tidak diketik. Urutannya 0, 180, 240, 300, dan terus bertambah 60. **0 berarti tanpa batas waktu.** Kalau waktu habis, giliran selesai otomatis. Kalau pemain sedang harus menjawab, dianggap tidak memakai kartu Tidak! dan pembayarannya dipilihkan server: bank dulu dengan kelebihan sekecil mungkin, lalu properti di luar set lengkap, terakhir properti dari set lengkap. Pilihan lain yang belum dijawab juga dipilihkan server |
| Kartu Tambahan | Mati | Kelima jenis kartu di 6.1 ikut dikocok sebagai satu paket, dek menjadi 125 kartu. Saat aktif, pemberitahuannya tampil jelas di ruang tunggu untuk semua pemain |
| Menang Bank 60 | Mati | Pemain yang total nilai kartu di banknya mencapai 60 Kong atau lebih juga menang, selain lewat 3 set lengkap (7.1). Surat Utang yang belum lunas tidak mengurangi total. Di layar pemenang, tempat tiga set diganti total bank pemenang (keputusan pemilik gim 2 Januari 2027) |

- Opsi dipilih pembuat ruang sebelum permainan dimulai, berlaku untuk semua pemain, dan tidak bisa diubah di tengah permainan. Untuk mengubahnya, permainan harus dimulai lagi dari ruang tunggu.
- Status opsi terlihat oleh semua pemain di ruang tunggu, dan halaman Aturan Main menyesuaikan isinya.
- **Siap Bermain:** setelah masuk ruang tunggu, tiap pemain membaca aturan dan opsinya, lalu menekan tombol Siap Bermain. Status "Siap bermain" atau "Belum siap" terlihat di kursi masing-masing, dan tombolnya bisa dibatalkan. Bot selalu siap, dan pembuat ruang menyatakan siap dengan menekan Mulai permainan. Permainan hanya bisa dimulai kalau tidak ada kursi kosong dan semua pemain sudah siap.
- Kalau pembuat ruang mengubah opsi, status siap semua pemain lain dibatalkan dan mereka diberi tahu, supaya tidak ada yang bermain dengan opsi yang belum dibaca.

### Tombol Aturan Main

- Tombol Aturan Main selalu terlihat, di ruang tunggu maupun selama permainan, dan bisa dibuka kapan saja termasuk saat giliran orang lain.
- Isinya ringkasan aturan bagian 7 dalam bahasa sederhana, dan daftar semua kartu beserta keterangannya. Contoh lengkapnya ada di `mockup-meja.html` (tombol Aturan Main): per bagian, bisa dibuka dan ditutup. Pakai isi itu, dan sesuaikan dengan opsi yang aktif.
- Tiap kartu juga bisa diketuk untuk melihat penjelasan lengkapnya.
- Membukanya tidak menghentikan permainan pemain lain.
- Bagian Sewa dan Renovasi memakai kalimat: "Renovasi menambah sewa 5 Kong. Satu warna hanya boleh punya satu."

## 9. Tampilan

- **Dirancang dan dimaksimalkan untuk HP**, dibuka lewat peramban. Di laptop tetap bisa dibuka dan dimainkan, dengan tata letak HP yang sama di tengah layar. Tidak perlu tata letak khusus laptop.
- **Posisi HP tegak.**
- **Acuan tampilan: `mockup-meja.html`**, sudah disukai pemilik gim. Ikuti susunan, warna, gaya kartu, dan cara membukanya. Isinya hanya contoh: kartu aksi, tagihan sewa, dan giliran lawan belum berjalan, dan aturannya tetap mengikuti dokumen ini.
  - Meja biru kehijauan dengan motif kawung, tombol utama jingga, huruf Baloo 2 dan Nunito Sans.
  - Kartu: gambar di atas, nilai di lingkaran pojok kiri atas, nama di pita warna kelompok, kota kecil di bawah nama.
  - Mengetuk kartu membuka lembar dari bawah berisi kartu besar, keterangan, dan pilihan seperti "Letakkan di meja" atau "Simpan ke bank".
  - Set lengkap diberi bingkai jingga. Surat Utang tampil sebagai selembar surat dengan nama dan warna pemain yang berutang. Di kanan bawahnya ada tanda tangan coretan, dibuat **otomatis dari nama yang diketik pemain**: huruf depannya terbaca besar, sisanya coretan acak, ditambah garis bawah miring. Nama yang sama selalu menghasilkan coretan yang sama, nama berbeda coretannya berbeda. Berlaku juga untuk nama bot. Nama yang panjang ditulis lebih kecil supaya muat di satu baris. Jangan berupa gelombang rapi. Contoh hasil yang disetujui: `TTD` pada `mockup-kartu.html`. Cara membuatnya: goresan SVG yang diacak dengan benih dari nama.
- **Acuan halaman depan: `mockup-depan.html`**, sudah disetujui pemilik gim. Semboyan di bawah nama gim: "Rebut aset, jadilah penguasa." Tanpa pendaftaran akun: pemain cukup mengisi nama (diingat di perambannya), lalu membuat ruang atau memasukkan kode 4 huruf atau angka. Pesan yang harus ada: nama belum diisi, kode kurang lengkap, ruang tidak ditemukan, dan permainan sudah mulai. Kalau pemain masih punya kursi di permainan yang berjalan, muncul tombol Kembali di atas. Baris "Contoh: coba kode" hanya alat contoh, jangan ikut dibuat.
- **Acuan desain kartu: `mockup-kartu.html`** (sudah disetujui pemilik gim). Berisi semua muka kartu dengan gambarnya, punggung kartu, dan Surat Utang. Kartu uang: **seluruh kartunya adalah selembar uang kertas tegak** "Bank Konglomerat", bukan gambar uang yang ditempel di dalam kartu. Tiap pecahan punya warna dan gambar lokasi sendiri. Rancangan sendiri, jangan dibuat mirip rupiah asli. Gambarnya SVG di dalam objek `G` pada berkas itu dan bisa langsung dipakai di gim. Kartu di layar kecil cukup menampilkan gambar, nilai, dan nama. Keterangan lengkapnya muncul saat kartu diketuk. **Keterangan di kartu ditulis di tengah, mendatar maupun tegak**, di ruang putih di bawah pita nama.
- **Acuan ruang tunggu: `mockup-ruang-tunggu.html`**, sudah disetujui pemilik gim. Berisi kode ruang dengan tombol salin, pengatur jumlah kursi 2 sampai 5, daftar kursi (manusia, bot, atau kosong), opsi permainan, tombol Aturan Main, dan tombol mulai. Tombol mulai baru aktif kalau tidak ada kursi kosong dan semua pemain sudah siap. Di layar pemain lain, tombol itu menjadi Siap Bermain. Hanya pembuat ruang yang bisa mengubah kursi dan opsi. Tombol Salin kode juga hanya ada di layar pembuat ruang, pemain lain cukup melihat kodenya. Kalau opsi Kartu Tambahan aktif, muncul pemberitahuan di bawah kode ruang. Tombol "Coba: teman masuk" atau "Coba: teman siap" dan "Lihat sebagai teman" hanya alat contoh, jangan ikut dibuat.
- **Acuan layar pemenang: `mockup-pemenang.html`**, sudah disetujui pemilik gim. Berisi nama pemenang, tiga set yang membuatnya menang, hasil akhir semua pemain, keterangan siapa jalan pertama di ronde berikutnya, tombol Ruang tunggu, dan tombol Ronde Baru. Guntingan kertas hanya muncul di layar pemenangnya. Hasil akhir diurutkan menurut jumlah set lengkap, lalu total bank. Tombol Ronde Baru bisa ditekan semua pemain sebagai tanda siap, dan layar menunjukkan siapa yang sudah siap (lihat bagian 8). Tombol "Contoh: lihat kalau kalah" hanya alat contoh, jangan ikut dibuat.
- Tidak semua kartu ditampilkan sekaligus. Informasi diringkas, lalu dibuka dengan ketukan.

| Bagian layar | Isi |
|---|---|
| Atas | Papan kecil per lawan: nama, koin dengan jumlah uang di bank, gambar kartu dengan jumlah kartu di tangan, lalu kotak warna propertinya dengan jumlahnya (misalnya 2/3). Set lengkap berbingkai kuning, Renovasi bertanda segitiga putih. Lebih dari 6 warna: 5 yang paling mendekati lengkap, lalu "+N". Diketuk: meja lawan itu terbuka penuh. Di bawahnya baris giliran dengan tombol "?" (Aturan Main), dek dan buangan kecil, dan Kabar Ekonomi |
| Tengah | Satu-satunya bagian yang menggulir. Properti sendiri dibuat pendek: warna, jumlah, dan sewanya. Bank, dengan Surat Utang yang dipegang di sebelahnya. Diketuk: isinya terbuka |
| Catatan | Tempat tetap tepat di atas kartu tangan, 3 sampai 4 baris. Langkah terbaru tebal, boleh dua baris. Diketuk: riwayat lengkap |
| Bawah | Kartu di tangan, kecil (gambar, nilai, nama), bisa digeser ke samping. Keterangan dan tabel sewa muncul saat diketuk |

- Kabar Ekonomi (7.13) tampil di sebelah dek dan buangan.
- Tumpukan buangan terbuka untuk semua pemain: kartu teratas terlihat, dan diketuk menampilkan seluruh isinya.
- Tinggi layar dinamis (`100dvh`). Papan lawan, catatan, dan kartu tangan tetap di tempatnya. Tulisan minimal 13 piksel, tombol minimal 44 piksel. Diperiksa di 360 x 640 dan 390 x 710 dengan 4 lawan. Di mockup barisnya bisa diketuk untuk melihat keempat kalimat, itu hanya alat contoh.
- Yang juga harus terlihat: giliran siapa sekarang, dan sudah meletakkan berapa dari 3 kartu.

## 10. Server

- Dipasang di **server Linux milik sendiri**, bukan VPS.
- Gim berada di `/home/syne/konglomerat`, untuk pengembangan maupun pemakaian.
- Satu aplikasi web dengan koneksi WebSocket untuk permainan langsung. Klien membuka lewat HTTPS dan WSS.
- Node.js dijalankan langsung di server. **Versi Node.js dikunci di proyek.**
- **Saat pengembangan:** satu perintah untuk menjalankan server dan tampilan, otomatis memuat ulang kalau kode berubah.
- **Saat dipakai:** dijalankan sebagai layanan systemd, menyala lagi otomatis kalau mati atau server dinyalakan ulang.
- Berkas layanan systemd membatasi gim supaya hanya bisa melihat foldernya sendiri: `ProtectHome=tmpfs` dan `BindPaths=/home/syne/konglomerat`. Kalau Node.js terpasang di dalam `/home/syne`, foldernya ditambahkan dengan `BindReadOnlyPaths`. (Saat ini Node.js terpasang di `/usr/bin/node`, di luar `/home/syne`.)
- Port hanya dibuka di 127.0.0.1. **Cloudflare Tunnel langsung ke port itu, tanpa reverse proxy.** Tunnel dikelola dari dashboard Cloudflare, dan alamat gim ditambahkan sebagai public hostname di tunnel itu. Tidak perlu membuka port.
- Kirim sinyal berkala (ping) lewat WebSocket supaya koneksi yang sedang diam tidak diputus, dan klien menyambung ulang otomatis.
- Keadaan ruang disimpan di **folder data di dalam proyek**, supaya permainan bisa dilanjutkan setelah layanan dimulai ulang.
- **Layanan tidak dipasang dan Cloudflare Tunnel tidak diubah sebelum disetujui pemilik gim.**
- Teknologi (sudah disetujui): Node.js dengan TypeScript, logika aturan dipisah sebagai modul murni yang dites sendiri, dan dipakai bersama oleh server dan bot.

## 11. Sumber angka

- Jumlah per jenis kartu: Geeky Hobbies dan Official Game Rules, keduanya sama.
- Nilai bank, sewa, dan pasangan warna: spesifikasi proyek cozycommons/cc (merujuk lembar aturan Hasbro G3071, foto kartu, dan video kartu), sama persis dengan katalog proyek EricCora/monopolyDeal.
- Pecahan uang: cozycommons/cc (menghitung dari video kartu) dan aturan Stealr No Mercy sama-sama 4/4/3/3/2/1/1. EricCora mencatat 1 Kong lima lembar dan 4 Kong dua lembar, yang disebut keliru oleh cozycommons/cc.

## 12. Belum diputuskan

- Alamat (subdomain) gimnya.

## 13. Riwayat keputusan

1 Januari 2027, sebelum tahap 1, disetujui pemilik gim:

1. Urutan sasaran aksi yang mengenai beberapa lawan (7.1).
2. Batas Renovasi satu per warna untuk tiap pemain (6, 7.9).
3. Penggabungan dua kelompok sewarna yang belum lengkap (7.8).
4. ~~Pilihan kelompok saat menagih sewa (7.9).~~ Diganti: sewa selalu dari kelompok dengan sewa tertinggi (lihat di bawah).
5. Renovasi yang ikut pindah saat membayar dihitung 3 Kong (7.9).
6. Inflasi dan Renovasi (7.9, 7.13).
7. Inflasi terbuang lewat Operasi Tangkap Tangan (7.13).
8. Tidak! dan Peninjauan Kembali dari pelunasan wajib masuk bank (7.6).
9. Aksi yang bisa dipilih Peninjauan Kembali, termasuk giliran yang dilewati karena penjara (7.13).
10. Peninjauan Kembali pada giliran sendiri dihitung meletakkan kartu (7.3, 7.13).
11. Dek dan tumpukan buangan sama-sama kosong (7.12).
12. Gim dijalankan langsung dengan Node.js di server dan layanan systemd, tahap 5 menjadi Pemasangan di server (10).

Diputuskan sendiri karena sudah tersirat dari aturan yang ada:

- ~~Renovasi saat dua kelompok digabung ikut kelompok yang paling banyak kartunya (7.8).~~ Diganti: Renovasi menempel pada set lengkap (7.9).
- Pemakai PK yang belum pernah mendapat giliran: aksi dihitung sejak permainan dimulai (7.13).
- Peninjauan Kembali bisa memilih kartu aksi atau sewa yang dimainkan penerima pelunasan Surat Utang, karena itu tetap kartu aksi atau sewa yang dimainkan lawan (7.13). Permainan mundur ke giliran pemain yang melunasi: Surat Utangnya tetap lunas, pelunasannya tetap dihitung meletakkan satu kartu, dan tidak ada peletakan tambahan bagi siapa pun (7.6, 7.13).

1 Januari 2027, setelah tahap 1, disetujui pemilik gim:

1. Kartu sewarna disusun otomatis oleh server, set lengkap diisi lebih dulu. Sewa selalu dari kelompok dengan sewa tertinggi, menggantikan keputusan nomor 4 di atas (7.8, 7.9).
2. Renovasi menempel pada set lengkap warna itu, kalau belum ada pada kelompok yang ada (7.9).
3. Permainan selesai kalau dek dan buangan habis dan 3 putaran penuh tidak ada yang meletakkan kartu, beserta urutan penentu pemenangnya (7.12).
4. Renovasi saat Sita Aset, dan penyerang termasuk penerima Sita Aset (7.9, 7.11).
5. PK boleh memilih aksi yang sudah ditangkis (7.13). ~~Semua pemain ditanya saat PK dimainkan.~~ Dibatalkan, lihat di bawah.
6. Razia boleh memilih jenis yang ternyata tidak ada (7.11).
7. Tulisan "Isi bot" dan "sekarang dimainkan bot" boleh dipakai (8).
8. Tulisan kartu Renovasi menjadi "Pasang di salah satu kelompok propertimu. Sewanya naik 5 Kong. Satu warna hanya boleh satu Renovasi." Halaman Aturan Main memakai kalimat yang searti: "Renovasi menambah sewa 5 Kong. Satu warna hanya boleh punya satu." Mockup `mockup-kartu.html` dan `mockup-meja.html` ikut disesuaikan (6, 8).

Diputuskan sendiri karena sudah tersirat dari aturan yang ada (setelah tahap 1):

- Dua set lengkap sewarna: Renovasi menempel pada salah satunya, sewanya sama (7.9).
- ~~Hitungan 3 putaran: satu putaran berarti tiap pemain satu giliran.~~ Diganti: tiap kursi 3 giliran (lihat di bawah). Tetap berlaku: hitungan mulai saat dek dan buangan habis (7.12).
- Set lengkap untuk penentu pemenang dihitung seperti 7.1, dua set sewarna dihitung satu (7.12).

1 Januari 2027, aturan tambahan kedua, disetujui pemilik gim (menggantikan yang berbeda di atas):

1. Tombol "Pakai Tidak!" hanya muncul di layar pemain yang diserang dan punya kartunya; untuk tagihan ada di layar pembayaran. Aturan kartunya tidak berubah (7.10).
2. Tombol pembatalan PK hanya untuk pemain lain yang punya PK, 15 detik; kalau tidak ada yang punya, langsung lanjut. Aturan lama bahwa semua pemain selalu ditanya dibatalkan (7.13).
3. Layar pemain lain tidak pernah menunjukkan siapa yang sedang ditanya (7.10, 7.13).
4. Akuisisi Paksa ke pemain dengan dua set lengkap sewarna: penyerang memilih setnya, Renovasi hanya ikut kalau set itu yang ditempeli, dan layar menunjukkannya (7.9).
5. Set yang ditempeli Renovasi pecah: Renovasi pindah ke set lengkap lain sewarna (7.9).
6. Kartu masuk buangan mengembalikan hitungan 3 putaran ke nol. 3 putaran penuh berarti tiap kursi sudah mendapat 3 giliran, termasuk giliran penjara (7.12).

Diputuskan sendiri karena sudah tersirat (aturan tambahan kedua):

- Pemegang PK ditanya bersamaan, bukan bergiliran, karena waktunya satu 15 detik untuk semua. Batas waktunya diatur server (tahap 4); yang tidak menjawab dianggap tidak membatalkan (7.13).
- Pemegang PK yang sudah meletakkan 3 kartu di gilirannya sendiri tidak ditanya, karena tidak boleh memakainya (7.3, 7.13).
- Sasaran tagihan yang tidak punya harta tetapi punya kartu Tidak! tetap melihat layar pembayaran, supaya bisa memakai Tidak! (7.10).
- Set lengkap yang masih utuh tidak dibongkar saat kartu sewarna disusun ulang, supaya Renovasi tetap di set yang ditempelinya (7.8, 7.9).

1 Januari 2027, tahap 3, disetujui pemilik gim:

1. Tampilan memakai Vite tanpa kerangka tampilan, huruf Baloo 2 dan Nunito Sans disimpan di proyek, dan selama server belum ada meja bisa dicoba sebagai meja latihan melawan bot di peramban (9).
2. Properti Bandara di muka kartu ditulis tanpa kata "Bandara", seperti `mockup-kartu.html`. Nama lengkap tetap di keterangan dan catatan permainan (3).

1 Januari 2027, revisi tampilan meja dan bot, disetujui pemilik gim:

1. `mockup-meja.html` diganti acuan baru untuk layar ponsel sekitar 390 x 710 (9).
2. Isi tumpukan buangan terbuka untuk semua pemain, dan ada tampilan untuk melihat seluruh isinya (8, 9).
3. Kalimat "menebus satu surat dihitung meletakkan satu kartu" hanya di bagian Surat Utang di Aturan Main, mengikuti mockup baru (9).
4. Bot: urutan pertimbangan (menang, memecah set lawan yang punya dua set lengkap, melengkapi set sendiri, baru menagih dan menyimpan uang); undian 50:50 menahan uang saat punya dua set lengkap selama Operasi Tangkap Tangan belum aman semua; kartu aksi disimpan sebagai cadangan bank saat bank kosong; Surat Utang dihitung hasil; Giliran Lagi dimainkan paling akhir. Ini cara main bot, aturan main tidak berubah.

Diputuskan sendiri karena sudah tersirat:

- Kalimat Renovasi di Aturan Main tetap "Satu warna hanya boleh punya satu", sesuai keputusan 1 Januari 2027 nomor 8 di atas, walaupun mockup baru menulis "Satu kelompok" (6, 9).

1 Januari 2027, tahap 4 (Multiplayer), disetujui pemilik gim:

1. Meja latihan lokal dihapus. Semua permainan lewat ruang di server, juga 1 manusia lawan 4 bot (8, 9). Pemakaian meja latihan di tampilan dilepas di bagian 2 tahap 4.
2. Ruang dihapus langsung ketika sudah tidak ada pemain manusia di ruang itu. Pemain yang menekan Keluar tidak lagi di ruang; pemain yang hanya putus koneksi masih dihitung, supaya permainan bisa dilanjutkan saat ia kembali (8). Aturannya ada di satu fungsi, `ruangHarusDihapus` di `src/server/ruang.ts`.
- Ruang juga dihapus kalau tidak ada pemain manusia yang tersambung selama 5 menit, di tahap mana pun (ruang tunggu, permainan, atau layar pemenang). Hitungan mulai lagi dari nol begitu ada pemain yang tersambung. Setelah server hidup lagi, setiap ruang tersimpan diberi 5 menit penuh. Aturannya di TENGGANG_SEPI, aturSepi, dan ruangSepi di src/server/ruang.ts (keputusan pemilik gim 2 Januari 2027).
- Server menampung paling banyak 50 ruang sekaligus. Kalau sudah 50, membuat ruang baru ditolak dengan pesan "Server sedang penuh. Coba buat ruang lagi nanti."; bergabung atau kembali ke ruang yang sudah ada tetap boleh. Tempat terbuka lagi begitu ada ruang yang dihapus. Aturannya di MAKS_RUANG di src/server/lobi.ts (keputusan pemilik gim 2 Januari 2027).
3. Pustaka: `ws` untuk WebSocket, `tsx` untuk menjalankan TypeScript di server dan saat pengembangan (10).

Diputuskan sendiri karena sudah tersirat (tahap 4):

- Nama paling panjang 12 huruf, seperti `mockup-depan.html`. Nama kembar dibandingkan tanpa membedakan huruf besar dan kecil (8).
- Ruang baru berisi 4 kursi: pembuat ruang dan 3 kursi kosong, seperti `mockup-ruang-tunggu.html`. Jumlah kursi tidak bisa dikurangi kalau kursi terakhir masih diisi pemain manusia (8).
- Pemain hanya bisa bergabung dengan kode selama ruang di ruang tunggu. Saat permainan berjalan atau di layar pemenang, muncul "Permainan sudah mulai." (8, 9).
- Pemain yang keluar di ruang tunggu mengosongkan kursinya. Pemain yang keluar saat permainan atau di layar pemenang diganti bot dengan namanya sendiri sampai permainan itu selesai; di ronde berikutnya atau di ruang tunggu bot itu mendapat nama bot (8).
- Peran pembuat ruang pindah ke manusia tersambung yang masuk paling awal setelah pembuat ruang; kalau tidak ada yang masuk setelahnya, ke yang masuk paling awal. Kalau tidak ada manusia lain yang tersambung, peran tetap pada pembuat ruang yang putus (8).
- Kendali kembali setelah giliran bot selesai: kalau bot belum melangkah di giliran kursi itu, kendali langsung kembali. Kalau sudah, kendali kembali begitu giliran itu berakhir (8).
- Pemain yang tidak tersambung saat permainan dimulai atau Ronde Baru langsung dimainkan bot sementara. Di layar pemenang hanya kursi bot yang dianggap siap untuk Ronde Baru; pemain manusia, juga yang terputus, harus menekan Ronde Baru sendiri, keluar, atau terputus lebih dari 90 detik sehingga dianggap keluar (8, keputusan pemilik gim 2 Januari 2027).
- Batas Waktu berlaku untuk tiap giliran. Selama pemain lain sedang menjawab (Tidak!, membayar, membagikan, memberi, menerima pelunasan), jam giliran berhenti dan pemain yang ditanya mendapat Batas Waktu sendiri untuk pertanyaan itu. Kalau waktunya habis, pilihannya dipilihkan server (8).
- Waktu giliran habis: semua pilihan pemain giliran pada giliran itu dipilihkan server. Kartu yang belum diletakkan tetap di tangan. Kalau masih harus melunasi Surat Utang, sisanya terbawa ke giliran berikutnya (7.6). Kalau tangan lebih dari 7, server membuang kartu yang pertama di tangan (8).
- Pilihan lain yang dipilihkan server: Ulang Tahun memberi kartu bank yang nilainya paling kecil; memilih properti atau kartu bank lawan, membagikan kartu, dan menerima pelunasan memakai pilihan sah pertama (8).
- Batas 15 detik pembatalan PK berlaku juga saat Batas Waktu 0, dan yang tidak menjawab dianggap tidak membatalkan (7.13).
- Permainan yang berhenti sementara menghentikan semua hitungan waktu, lalu dilanjutkan dengan sisa waktunya. Setelah server dimulai ulang, semua ruang tersimpan dimuat dalam keadaan berhenti sementara sampai pemain semula kembali (8, 10).
- Server mengirim 40 baris catatan terakhir di setiap pesan meja; catatan lengkap dikirim kalau diminta (9).
- Langkah yang dikirim untuk meja yang sudah berubah ditolak dengan "Meja sudah berubah.", supaya ketukan ganda tidak terkirim dua kali (8).
- Kursi yang dibuka di peramban lain dengan token yang sama pindah ke peramban baru; peramban lama mendapat "Kursimu dibuka di tempat lain." (8).
- Keadaan permainan mendapat nomor giliran (`nomorGiliran`) supaya server tahu kapan giliran baru dimulai, juga untuk Giliran Lagi dan permainan yang mundur karena PK. Aturan main tidak berubah (8).

Diputuskan sendiri karena sudah tersirat (tahap 4 bagian 2, tampilan):

- Sambung ulang otomatis: jeda 0,5 detik, lalu dua kali lipat sampai paling lama 10 detik. Selama putus, tanda "Koneksi terputus. Menyambung ulang..." tampil di atas layar, dan langkah tidak dikirim (10).
- Token kursi disimpan di peramban per kode ruang, paling banyak 5 ruang terakhir. Token yang ditolak server (ruang tidak ada atau kursi tidak ditemukan) dibuang. Muat ulang halaman di tab yang sama langsung kembali ke ruang itu (8, 9).
- Kursi yang dibuka di peramban lain: peramban lama kembali ke layar depan dan tidak merebut kursinya secara otomatis; tombol Kembali tetap ada (8).
- Tombol Kembali di layar depan menampilkan ruang terbaru yang kursinya masih ada (9).
- Tombol Keluar ada di ruang tunggu dan di layar pemenang, dengan pertanyaan konfirmasi, karena kursi tidak bisa diambil kembali (8).
- Layar pemenang punya tombol Lihat meja untuk melihat meja terakhir. Tombol Ruang tunggu hanya tampil di layar pembuat ruang, karena hanya dia yang bisa melakukannya (8, 9).
- Hasil akhir di layar pemenang: pemenang selalu di baris pertama, lalu urut jumlah set lengkap dan total bank (7.12, 9).
- Tombol Ganti dengan bot ada di lembar pemain lain (ketuk papan lawan), hanya di layar pembuat ruang dan hanya untuk pemain manusia yang belum digantikan. Tombol Ambil kembali tampil di atas meja selama kursi sendiri dimainkan bot (8).
- Sisa Batas Waktu tampil sebagai menit:detik di baris giliran, merah kalau kurang dari 30 detik. Papan lawan manusia yang putus diberi tanda "Putus"; selama digantikan bot berlatar ungu (8).
