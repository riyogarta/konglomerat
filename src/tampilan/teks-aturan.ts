// Dibuat dari mockup-meja.html (tombol Aturan Main dan Kabar Ekonomi) oleh ambil_am.py. Isi teksnya jangan diubah di sini
// tanpa mengubah mockup-nya juga.
// Pengecualian yang disetujui pemilik gim: kalimat Renovasi tetap "Satu warna hanya boleh ..." (keputusan 1 Januari 2027,
// kartu-dan-aturan.md bagian 13), walaupun mockup-meja.html baru menulis "Satu kelompok".

export const ATURAN_MAIN: [string, string[]][] = [
 [
  "Tujuan",
  [
   "Jadilah pemain pertama yang punya 3 set lengkap berbeda warna di meja. Begitu tercapai, permainan langsung selesai, juga kalau itu terjadi di giliran pemain lain."
  ]
 ],
 [
  "Giliranmu",
  [
   "Ambil 2 kartu. Kalau tanganmu kosong di awal giliran, ambil 5 kartu.",
   "Lunasi dulu Surat Utangmu yang dipegang lawan, kalau ada. Hanya Peninjauan Kembali yang boleh dimainkan lebih dulu.",
   "Letakkan sampai 3 kartu. Boleh kurang, boleh juga tidak sama sekali.",
   "Kalau kartu di tanganmu lebih dari 7, buang pilihanmu sampai tersisa 7."
  ]
 ],
 [
  "Meletakkan kartu",
  [
   "Uang disimpan di bank.",
   "Properti diletakkan di meja, dikelompokkan menurut warna. Properti tidak pernah masuk bank.",
   "Kartu aksi dan sewa bisa dipakai efeknya, atau disimpan di bank sebagai uang.",
   "Kartu yang sudah masuk bank menjadi uang selamanya, efeknya tidak bisa dipakai lagi."
  ]
 ],
 [
  "Membayar",
  [
   "Bayar dengan kartu di bank, properti di meja, atau campuran keduanya. Kamu yang memilih. Kartu di tangan tidak bisa dipakai membayar.",
   "Tidak ada kembalian.",
   "Uang masuk bank penerima, properti masuk meja penerima.",
   "Properti Bebas tidak bisa dipakai membayar.",
   "Kalau semua yang kamu punya tidak cukup, serahkan semuanya, lalu terbitkan satu Surat Utang, berapa pun kekurangannya."
  ]
 ],
 [
  "Surat Utang",
  [
   "Tiap pemain punya 3 Surat Utang. Surat yang kamu terbitkan dipegang oleh pemain yang kamu utangi.",
   "Di giliranmu berikutnya, tebus tiap surat dengan satu kartu apa pun dari tanganmu, kecuali Inflasi, berapa pun nilainya. Ini dihitung sebagai meletakkan satu kartu.",
   "Penerima langsung memainkan kartu itu, dan suratnya kembali kepadamu.",
   "Kalau belum semua bisa ditebus, sisanya terbawa ke giliran berikutnya.",
   "Kalau ketiga suratmu sudah dipegang lawan, kekurangan bayar berikutnya hangus.",
   "Surat Utang yang belum lunas tidak menghalangimu menang."
  ]
 ],
 [
  "Sewa dan Renovasi",
  [
   "Besar sewa tergantung jumlah kartu di satu warna. Ketuk kelompok propertimu untuk melihatnya.",
   "Tagih Sewa berlaku untuk semua lawan. Kamu harus punya minimal satu kartu warna itu.",
   "Renovasi menambah sewa 5 Keping. Satu warna hanya boleh punya satu.",
   "Pada Tagih Sewa Ganda, tambahan Renovasi dihitung dulu, baru dikali dua."
  ]
 ],
 [
  "Set dan kartu serbaguna",
  [
   "Set lengkap tidak kebal. Set bisa direbut, dan bisa pecah kalau satu kartunya diambil atau dipakai membayar.",
   "Warna Properti Dwiwarna dan Properti Bebas dipilih saat diletakkan, lalu terkunci, juga setelah pindah pemilik. Kalau opsi Bebas Ganti Warna aktif, warnanya boleh diubah di giliran sendiri.",
   "Satu set tidak boleh hanya berisi Properti Bebas."
  ]
 ],
 [
  "Kartu Tidak!",
  [
   "Pakai saat kartu aksi atau sewa lawan mengenaimu, juga di luar giliranmu. Pemain lain yang ikut kena tidak terlindungi.",
   "Lawan boleh membalas dengan Tidak! lain, dan kamu boleh membalasnya lagi.",
   "Di luar giliranmu, memakainya tidak dihitung sebagai meletakkan kartu."
  ]
 ]
];

export const ARTI_KARTU: [string, string][] = [
 [
  "Properti Dwiwarna",
  "Pilih satu dari dua warna ini saat meletakkannya."
 ],
 [
  "Properti Bebas",
  "Pilih warna apa saja saat meletakkannya. Tidak bisa dipakai membayar."
 ],
 [
  "Tagih Sewa",
  "Pilih satu dari dua warna ini. Semua lawan membayar sewanya kepadamu."
 ],
 [
  "Tagih Sewa Ganda",
  "Pilih satu dari dua warna ini. Semua lawan membayar dua kali sewanya kepadamu."
 ],
 [
  "Tagih Sewa Bebas",
  "Pilih satu warna milikmu. Semua lawan membayar sewanya kepadamu."
 ],
 [
  "Tagih Sewa Ganda Bebas",
  "Pilih satu warna milikmu. Semua lawan membayar dua kali sewanya kepadamu."
 ],
 [
  "Tidak!",
  "Batalkan kartu lawan yang mengenaimu. Bisa dipakai kapan saja, juga untuk membalas Tidak! lawan. Kecuali Inflasi dan Peninjauan Kembali."
 ],
 [
  "Akuisisi Paksa",
  "Pilih satu lawan. Ambil satu set lengkap miliknya, termasuk Renovasinya."
 ],
 [
  "Akuisisi Warna",
  "Pilih satu warna. Ambil semua properti warna itu dari semua lawan, termasuk dari set lengkap."
 ],
 [
  "Akuisisi Properti",
  "Ambil satu properti pilihanmu dari setiap lawan. Boleh dari set lengkap."
 ],
 [
  "Sita Aset",
  "Pilih satu lawan. Ia hanya boleh menyimpan satu properti, sisanya wajib ia bagikan ke pemain lain."
 ],
 [
  "Rampok",
  "Ambil satu kartu pilihanmu dari bank setiap lawan."
 ],
 [
  "Kena Pajak",
  "Pilih satu lawan. Ia hanya boleh menyimpan satu kartu di banknya, sisanya wajib ia bagikan ke pemain lain."
 ],
 [
  "Tukar Paksa",
  "Pilih satu lawan. Tukar seluruh isi bankmu dengan seluruh isi banknya. Bankmu tidak boleh kosong."
 ],
 [
  "Palak",
  "Pilih satu lawan. Ia harus membayarmu 10 Keping."
 ],
 [
  "Utang Paksa",
  "Pilih satu lawan. Ambil satu Surat Utang miliknya. Di gilirannya nanti, ia wajib menebusnya dengan satu kartu dari tangannya."
 ],
 [
  "Razia",
  "Pilih satu lawan dan satu jenis kartu: properti, uang, atau aksi. Ambil semua kartu jenis itu dari tangannya."
 ],
 [
  "Cangkul",
  "Ambil kartu dari dek sampai tanganmu berisi 7 kartu."
 ],
 [
  "Giliran Lagi",
  "Giliranmu lagi. Letakkan sampai 3 kartu."
 ],
 [
  "Renovasi",
  "Pasang di salah satu kelompok propertimu. Sewanya naik 5 Keping. Satu warna hanya boleh satu Renovasi."
 ]
];

export const KARTU_TAMBAHAN: [string, string][] = [
 [
  "Masuk Penjara",
  "Pilih satu lawan. Ia kehilangan satu giliran."
 ],
 [
  "Operasi Tangkap Tangan",
  "Pilih lawan yang punya dua set lengkap dan uang di bank. Semua hartanya hasil korupsi! Properti, bank, dan kartu di tangannya dibuang. Ia juga kehilangan satu giliran."
 ],
 [
  "Ulang Tahun",
  "Setiap lawan memberimu 3 Keping. Kalau ia punya satu set lengkap, 6 Keping. Dua set lengkap, 9 Keping. Ditambah satu kartu dari banknya, ia yang memilih."
 ],
 [
  "Peninjauan Kembali",
  "Pilih satu aksi dalam putaran terakhir. Semua kembali seperti sebelum aksi itu dimainkan."
 ],
 [
  "Inflasi",
  "Setiap lawan kehilangan satu properti dan satu kartu dari banknya, kamu yang memilih. Semuanya kembali ke dek, lalu dikocok."
 ]
];

/** Kabar Ekonomi menurut jumlah Inflasi yang sudah terjadi (0 sampai 3). */
export const KABAR_EKONOMI: string[] = [
 "Ekonom: inflasi terkendali, tetapi berpotensi terjadi hingga 3 kali.",
 "Ekonom: tekanan inflasi berlanjut, diperkirakan hingga 2 kali lagi.",
 "Ekonom: waspadai satu gelombang inflasi lagi sebelum pasar stabil.",
 "Bank Konglomerat: inflasi berakhir, harga kembali stabil."
];
