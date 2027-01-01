// Data semua kartu (kartu-dan-aturan.md bagian 1 sampai 6).
// ID kartu dipisah dari nama tampilan supaya nama mudah diganti.

import type { Warna } from './warna.js';

export type IdAksi =
  | 'steal_set'
  | 'steal_color'
  | 'steal_one_each'
  | 'strip_properties'
  | 'steal_bank_each'
  | 'strip_bank'
  | 'swap_bank'
  | 'charge_ten'
  | 'force_debt'
  | 'steal_hand_type'
  | 'rent_booster'
  | 'draw_to_seven'
  | 'extra_turn'
  | 'block'
  | 'jail'
  | 'sting'
  | 'birthday'
  | 'rewind'
  | 'inflation';

export type TipeSewa = 'rent_pair' | 'double_rent_pair' | 'rent_any' | 'double_rent_any';

export interface KartuUang {
  id: string;
  jenis: 'uang';
  nama: string;
  nilai: number;
}
export interface KartuProperti {
  id: string;
  jenis: 'properti';
  nama: string;
  kota: string;
  warna: Warna;
  nilai: number;
}
export interface KartuDwiwarna {
  id: string;
  jenis: 'dwiwarna';
  nama: string;
  teks: string;
  warna: [Warna, Warna];
  nilai: number;
}
export interface KartuBebas {
  id: string;
  jenis: 'bebas';
  nama: string;
  teks: string;
  nilai: 0;
}
export interface KartuSewa {
  id: string;
  jenis: 'sewa';
  nama: string;
  teks: string;
  tipe: TipeSewa;
  /** Dua warna untuk Tagih Sewa dan Tagih Sewa Ganda, null untuk versi Bebas. */
  warna: [Warna, Warna] | null;
  ganda: boolean;
  nilai: number;
}
export interface KartuAksi {
  id: string;
  jenis: 'aksi';
  nama: string;
  teks: string;
  aksi: IdAksi;
  /** Nilai bank. null berarti tidak bisa disimpan di bank (Inflasi). */
  nilai: number | null;
  tambahan: boolean;
}

export type Kartu = KartuUang | KartuProperti | KartuDwiwarna | KartuBebas | KartuSewa | KartuAksi;

// Teks yang tercetak di kartu (bagian 6, tabel "Teks yang tercetak di kartu", dan 6.1).
export const TEKS = {
  dwiwarna: 'Pilih satu dari dua warna ini saat meletakkannya.',
  bebas: 'Pilih warna apa saja saat meletakkannya. Tidak bisa dipakai membayar.',
  rent_pair: 'Pilih satu dari dua warna ini. Semua lawan membayar sewanya kepadamu.',
  double_rent_pair: 'Pilih satu dari dua warna ini. Semua lawan membayar dua kali sewanya kepadamu.',
  rent_any: 'Pilih satu warna milikmu. Semua lawan membayar sewanya kepadamu.',
  double_rent_any: 'Pilih satu warna milikmu. Semua lawan membayar dua kali sewanya kepadamu.',
  block: 'Batalkan kartu lawan yang mengenaimu. Bisa dipakai kapan saja, juga untuk membalas Tidak! lawan. Kecuali Inflasi dan Peninjauan Kembali.',
  steal_set: 'Pilih satu lawan. Ambil satu set lengkap miliknya, termasuk Renovasinya.',
  steal_color: 'Pilih satu warna. Ambil semua properti warna itu dari semua lawan, termasuk dari set lengkap.',
  steal_one_each: 'Ambil satu properti pilihanmu dari setiap lawan. Boleh dari set lengkap.',
  strip_properties: 'Pilih satu lawan. Ia hanya boleh menyimpan satu properti, sisanya wajib ia bagikan ke pemain lain.',
  steal_bank_each: 'Ambil satu kartu pilihanmu dari bank setiap lawan.',
  strip_bank: 'Pilih satu lawan. Ia hanya boleh menyimpan satu kartu di banknya, sisanya wajib ia bagikan ke pemain lain.',
  swap_bank: 'Pilih satu lawan. Tukar seluruh isi bankmu dengan seluruh isi banknya. Bankmu tidak boleh kosong.',
  charge_ten: 'Pilih satu lawan. Ia harus membayarmu 10 Keping.',
  force_debt: 'Pilih satu lawan. Ambil satu Surat Utang miliknya. Di gilirannya nanti, ia wajib menebusnya dengan satu kartu dari tangannya.',
  steal_hand_type: 'Pilih satu lawan dan satu jenis kartu: properti, uang, atau aksi. Ambil semua kartu jenis itu dari tangannya.',
  draw_to_seven: 'Ambil kartu dari dek sampai tanganmu berisi 7 kartu.',
  extra_turn: 'Giliranmu lagi. Letakkan sampai 3 kartu.',
  rent_booster: 'Pasang di salah satu kelompok propertimu. Sewanya naik 5 Keping. Satu warna hanya boleh satu Renovasi.',
  jail: 'Pilih satu lawan. Ia kehilangan satu giliran.',
  sting: 'Pilih lawan yang punya dua set lengkap dan uang di bank. Semua hartanya hasil korupsi! Properti, bank, dan kartu di tangannya dibuang. Ia juga kehilangan satu giliran.',
  birthday: 'Setiap lawan memberimu 3 Keping. Kalau ia punya satu set lengkap, 6 Keping. Dua set lengkap, 9 Keping. Ditambah satu kartu dari banknya, ia yang memilih.',
  rewind: 'Pilih satu aksi dalam putaran terakhir. Semua kembali seperti sebelum aksi itu dimainkan.',
  inflation: 'Setiap lawan kehilangan satu properti dan satu kartu dari banknya, kamu yang memilih. Semuanya kembali ke dek, lalu dikocok.',
} as const;

const NAMA_SEWA: Record<TipeSewa, string> = {
  rent_pair: 'Tagih Sewa',
  double_rent_pair: 'Tagih Sewa Ganda',
  rent_any: 'Tagih Sewa Bebas',
  double_rent_any: 'Tagih Sewa Ganda Bebas',
};

// Bagian 2.
const UANG: [number, number][] = [
  [1, 4],
  [2, 4],
  [3, 3],
  [4, 3],
  [5, 2],
  [10, 1],
  [15, 1],
];

// Bagian 3. Nilai bayar mengikuti warnanya.
const PROPERTI: [Warna, number, [string, string][]][] = [
  ['cokelat', 1, [['Gang Kelinci', 'Jakarta'], ['Pasar Terapung', 'Banjarmasin']]],
  ['biru_muda', 1, [['Pantai Losari', 'Makassar'], ['Pantai Parangtritis', 'Yogyakarta'], ['Pantai Senggigi', 'Lombok']]],
  ['merah_muda', 2, [['Kotagede', 'Yogyakarta'], ['Kota Tua', 'Jakarta'], ['Kayutangan', 'Malang']]],
  ['jingga', 2, [['Jalan Braga', 'Bandung'], ['Jalan Malioboro', 'Yogyakarta'], ['Jalan Legian', 'Bali']]],
  ['merah', 3, [['Jam Gadang', 'Bukittinggi'], ['Jembatan Ampera', 'Palembang'], ['Benteng Rotterdam', 'Makassar']]],
  ['kuning', 3, [['Danau Toba', 'Sumatera Utara'], ['Gunung Bromo', 'Jawa Timur'], ['Labuan Bajo', 'Nusa Tenggara Timur']]],
  ['hijau', 4, [['Bunaken', 'Sulawesi Utara'], ['Ubud', 'Bali'], ['Raja Ampat', 'Papua Barat Daya']]],
  ['biru_tua', 4, [['Menteng', 'Jakarta'], ['Sudirman', 'Jakarta']]],
  ['bandara', 2, [
    ['Bandara Soekarno-Hatta', 'Tangerang'],
    ['Bandara Ngurah Rai', 'Bali'],
    ['Bandara Kualanamu', 'Deli Serdang'],
    ['Bandara Sultan Hasanuddin', 'Makassar'],
  ]],
  ['layanan', 2, [['PLTA Sigura-gura', 'Sumatera Utara'], ['Waduk Jatiluhur', 'Purwakarta']]],
];

// Bagian 4: [warna A, warna B, jumlah, nilai].
const DWIWARNA: [Warna, Warna, number, number][] = [
  ['merah_muda', 'jingga', 2, 2],
  ['merah', 'kuning', 2, 3],
  ['biru_muda', 'cokelat', 1, 1],
  ['biru_muda', 'bandara', 1, 4],
  ['hijau', 'biru_tua', 1, 4],
  ['hijau', 'bandara', 1, 4],
  ['bandara', 'layanan', 1, 2],
];

// Bagian 5.
const PASANGAN_SEWA: [Warna, Warna][] = [
  ['cokelat', 'biru_muda'],
  ['merah_muda', 'jingga'],
  ['merah', 'kuning'],
  ['hijau', 'biru_tua'],
  ['bandara', 'layanan'],
];

// Bagian 6: [id, nama, jumlah, nilai bank].
const AKSI: [IdAksi, string, number, number][] = [
  ['steal_set', 'Akuisisi Paksa', 3, 3],
  ['steal_color', 'Akuisisi Warna', 3, 3],
  ['steal_one_each', 'Akuisisi Properti', 3, 4],
  ['strip_properties', 'Sita Aset', 2, 5],
  ['steal_bank_each', 'Rampok', 3, 4],
  ['strip_bank', 'Kena Pajak', 2, 5],
  ['swap_bank', 'Tukar Paksa', 2, 4],
  ['charge_ten', 'Palak', 3, 2],
  ['force_debt', 'Utang Paksa', 3, 2],
  ['steal_hand_type', 'Razia', 3, 5],
  ['rent_booster', 'Renovasi', 3, 3],
  ['draw_to_seven', 'Cangkul', 4, 1],
  ['extra_turn', 'Giliran Lagi', 3, 1],
  ['block', 'Tidak!', 5, 4],
];

// Bagian 6.1: [id, nama, jumlah, nilai bank].
const TAMBAHAN: [IdAksi, string, number, number | null][] = [
  ['jail', 'Masuk Penjara', 2, 3],
  ['sting', 'Operasi Tangkap Tangan', 2, 5],
  ['birthday', 'Ulang Tahun', 3, 3],
  ['rewind', 'Peninjauan Kembali', 2, 4],
  ['inflation', 'Inflasi', 1, null],
];

function bangunDekDasar(): Kartu[] {
  const d: Kartu[] = [];
  const id = (awalan: string, n: number) => `${awalan}${String(n).padStart(2, '0')}`;
  let n = 0;
  for (const [nilai, jumlah] of UANG)
    for (let i = 0; i < jumlah; i++) d.push({ id: id('u', ++n), jenis: 'uang', nama: `${nilai} Keping`, nilai });
  n = 0;
  for (const [warna, nilai, daftar] of PROPERTI)
    for (const [nama, kota] of daftar) d.push({ id: id('p', ++n), jenis: 'properti', nama, kota, warna, nilai });
  n = 0;
  for (const [a, b, jumlah, nilai] of DWIWARNA)
    for (let i = 0; i < jumlah; i++)
      d.push({ id: id('d', ++n), jenis: 'dwiwarna', nama: 'Properti Dwiwarna', teks: TEKS.dwiwarna, warna: [a, b], nilai });
  d.push({ id: 'b01', jenis: 'bebas', nama: 'Properti Bebas', teks: TEKS.bebas, nilai: 0 });
  d.push({ id: 'b02', jenis: 'bebas', nama: 'Properti Bebas', teks: TEKS.bebas, nilai: 0 });
  n = 0;
  for (const tipe of ['rent_pair', 'double_rent_pair'] as const)
    for (const pasangan of PASANGAN_SEWA)
      d.push({ id: id('s', ++n), jenis: 'sewa', nama: NAMA_SEWA[tipe], teks: TEKS[tipe], tipe, warna: [...pasangan], ganda: tipe === 'double_rent_pair', nilai: 1 });
  for (const tipe of ['rent_any', 'double_rent_any'] as const)
    for (let i = 0; i < 3; i++)
      d.push({ id: id('s', ++n), jenis: 'sewa', nama: NAMA_SEWA[tipe], teks: TEKS[tipe], tipe, warna: null, ganda: tipe === 'double_rent_any', nilai: 3 });
  n = 0;
  for (const [aksi, nama, jumlah, nilai] of AKSI)
    for (let i = 0; i < jumlah; i++) d.push({ id: id('a', ++n), jenis: 'aksi', nama, teks: TEKS[aksi], aksi, nilai, tambahan: false });
  return d;
}

function bangunDekTambahan(): Kartu[] {
  const d: Kartu[] = [];
  let n = 0;
  for (const [aksi, nama, jumlah, nilai] of TAMBAHAN)
    for (let i = 0; i < jumlah; i++)
      d.push({ id: `t${String(++n).padStart(2, '0')}`, jenis: 'aksi', nama, teks: TEKS[aksi], aksi, nilai, tambahan: true });
  return d;
}

export const DEK_DASAR: readonly Kartu[] = bangunDekDasar();
export const DEK_TAMBAHAN: readonly Kartu[] = bangunDekTambahan();

const SEMUA = new Map<string, Kartu>([...DEK_DASAR, ...DEK_TAMBAHAN].map((k) => [k.id, k]));

export function kartu(id: string): Kartu {
  const k = SEMUA.get(id);
  if (!k) throw new Error(`Kartu tidak dikenal: ${id}`);
  return k;
}

export function idDek(kartuTambahan: boolean): string[] {
  return [...DEK_DASAR, ...(kartuTambahan ? DEK_TAMBAHAN : [])].map((k) => k.id);
}

export function isProperti(id: string): boolean {
  const j = kartu(id).jenis;
  return j === 'properti' || j === 'dwiwarna' || j === 'bebas';
}

export function isAksiAtauSewa(id: string): boolean {
  const j = kartu(id).jenis;
  return j === 'aksi' || j === 'sewa';
}

export function idAksi(id: string): IdAksi | null {
  const k = kartu(id);
  return k.jenis === 'aksi' ? k.aksi : null;
}

/** Nilai kartu saat dipakai membayar atau disimpan di bank. */
export function nilaiKartu(id: string): number {
  return kartu(id).nilai ?? 0;
}

/** Warna yang boleh dipilih untuk kartu properti ini. */
export function warnaBoleh(id: string, semuaWarna: readonly Warna[]): Warna[] {
  const k = kartu(id);
  if (k.jenis === 'properti') return [k.warna];
  if (k.jenis === 'dwiwarna') return [...k.warna];
  if (k.jenis === 'bebas') return [...semuaWarna];
  return [];
}
