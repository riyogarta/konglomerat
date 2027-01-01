// Keadaan permainan: satu objek data biasa yang bisa langsung
// disimpan sebagai JSON. Tidak ada kelas dan tidak ada fungsi di dalamnya.

import type { Warna } from './warna.js';
import { idDek } from './kartu.js';
import { kocok } from './acak.js';

export interface Opsi {
  kartuTambahan: boolean;
  bebasGantiWarna: boolean;
}

/** Satu kelompok properti sewarna di meja. Warna kartu serbaguna = warna kelompoknya. */
export interface Kelompok {
  id: number;
  warna: Warna;
  kartu: string[];
  renovasi: string | null;
}

export interface Pemain {
  nama: string;
  tangan: string[];
  bank: string[];
  meja: Kelompok[];
  /** Giliran yang masih harus dilewati karena penjara (7.13). */
  penjara: number;
  /** Nomor aksi terakhir saat giliran pemain ini terakhir berakhir (untuk PK). -1 = belum pernah. */
  akhirGiliran: number;
}

/** Surat Utang: tiap pemain punya 3. pemegang null berarti masih di pemiliknya. */
export interface SuratUtang {
  pemilik: number;
  pemegang: number | null;
}

export type Fase = 'lunasi' | 'main' | 'buang' | 'selesai';
export type JenisTangan = 'properti' | 'uang' | 'aksi';

/** Kelompok dasar tagihan sewa, dicatat saat kartu sewa dimainkan. */
export interface DasarSewa {
  warna: Warna;
  /** Jumlah kartu di kelompok itu. */
  jumlah: number;
  /** Ukuran set lengkap warna itu. */
  ukuran: number;
  renovasi: boolean;
}

/** Kartu aksi atau sewa yang sedang diselesaikan, satu sasaran demi satu sasaran (7.1). */
export interface AksiBerjalan {
  nomor: number;
  kartu: string;
  pelaku: number;
  /** IdAksi, atau 'sewa'. */
  jenis: string;
  warna: Warna | null;
  kelompok: number | null;
  /** Sewa: kelompok dasar saat kartu dimainkan, untuk keterangan di layar bayar. Opsional supaya
   *  ruang tersimpan sebelum field ini ada tetap termuat. */
  dasar?: DasarSewa;
  jenisTangan: JenisTangan | null;
  ganda: boolean;
  /** Tagihan per sasaran (sewa, Palak, Ulang Tahun). Kunci = kursi. */
  tagihan: Record<string, number>;
  sasaran: number[];
  i: number;
  tahap: 'pilih' | 'tidak' | 'efek' | 'jawab' | 'beri';
  /** Jumlah kartu Tidak! dalam rantai sasaran sekarang. */
  tidak: number;
  /** Pilihan pelaku untuk sasaran sekarang. */
  pilihProperti: string | null;
  pilihBank: string | null;
  /** Kartu yang dikumpulkan Inflasi, kembali ke dek di akhir. */
  kumpul: string[];
  /** Dimainkan penerima pelunasan Surat Utang, di luar gilirannya. */
  lunasan: boolean;
  /** Hasil per sasaran untuk catatan langkah. Pemain ditulis @kursi, layar mengganti dengan nama. */
  hasil: string[];
  /** Kotak pemberitahuan yang dikumpulkan selama aksi ini berjalan. Baru diberikan saat aksi selesai,
   *  supaya semua korban (misalnya Inflasi) ditunggu bersamaan. Opsional untuk data lama. */
  kotak?: Kotak[];
}

/** Peninjauan Kembali yang sedang menunggu balasan (7.13). */
export interface PKBerjalan {
  pemakai: number;
  /** Nomor aksi yang dipilih. */
  nomor: number;
  kartu: string[];
  /** Kursi yang masih akan ditawari membalas, berurutan. */
  antre: number[];
}

export type JenisTanya = 'tidak' | 'balasPK' | 'bayar' | 'pilih' | 'bagi' | 'beri' | 'terima';

/** Pertanyaan yang menunggu jawaban satu pemain. */
export interface Tanya {
  kursi: number;
  jenis: JenisTanya;
  /** Untuk 'terima': kartu pelunasan dan kursi yang melunasi. */
  kartu: string | null;
  dari: number | null;
}

/** Simpanan keadaan sebelum satu kartu aksi atau sewa dimainkan (untuk PK). */
export interface Simpanan {
  nomor: number;
  pelaku: number;
  kartu: string;
  /** Dimainkan penerima pelunasan Surat Utang, di luar gilirannya. */
  lunasan: boolean;
  /** Keadaan sebagai JSON, tanpa riwayat dan log. */
  keadaan: string;
}

/**
 * Kotak pemberitahuan untuk pemain yang hartanya diambil (Revisi 2 nomor 5). Hanya untuk layar
 * kursi itu; teks memakai @kursi seperti log. Server menahan permainan sampai kotak di-OK
 * (paling lama 20 detik) dan membuang kotak untuk bot atau kursi yang dimainkan bot.
 */
export interface Kotak {
  kursi: number;
  teks: string;
  nomor: number;
}

export interface Keadaan {
  opsi: Opsi;
  pemain: Pemain[];
  dek: string[];
  buangan: string[];
  /** Kartu yang keluar dari permainan (Inflasi setelah pemakaian ketiga). */
  keluar: string[];
  /** Kartu yang sedang dalam perjalanan (kartu aksi yang diselesaikan, pelunasan, PK). */
  transit: string[];
  acak: number;
  giliran: number;
  fase: Fase;
  /** Jumlah kartu yang sudah diletakkan pada giliran ini (maksimal 3). */
  diletakkan: number;
  /** Giliran Lagi: setelah membuang, pemain yang sama mulai giliran baru. */
  lagi: boolean;
  surat: SuratUtang[];
  /** Berapa kali Inflasi sudah terjadi (0 sampai 3). */
  inflasi: number;
  /** PK tidak bisa memilih aksi bernomor <= ini (Inflasi terakhir). */
  batasPK: number;
  pemenang: number | null;
  nomorKelompok: number;
  nomorAksi: number;
  aksi: AksiBerjalan | null;
  pk: PKBerjalan | null;
  tanya: Tanya | null;
  riwayat: Simpanan[];
  /** Per kursi: giliran tanpa peletakan sejak dek dan buangan sama-sama habis (7.12). */
  giliranKosong: number[];
  /** Bertambah setiap ada giliran baru yang dimainkan, juga Giliran Lagi dan mundur karena PK.
   *  Dipakai server untuk Batas Waktu (8). */
  nomorGiliran: number;
  /** Catatan kejadian untuk layar. Pemain ditulis @kursi (misalnya @2); layar mengganti dengan nama atau "kamu".
   *  Isi tangan pemain tidak pernah ditulis di sini. */
  log: string[];
  /** Kotak pemberitahuan yang belum di-OK. Opsional supaya ruang tersimpan lama tetap termuat. */
  kotak?: Kotak[];
  /** Nomor kotak terakhir. */
  nomorKotak?: number;
}

export const MAKS_LETAK = 3;
export const MAKS_TANGAN = 7;

export function buatPermainan(nama: string[], opsi: Opsi, benih: number, pemainPertama: number): Keadaan {
  if (nama.length < 2 || nama.length > 5) throw new Error('Jumlah pemain harus 2 sampai 5.');
  const [dek, acak] = kocok(benih >>> 0, idDek(opsi.kartuTambahan));
  const pemain: Pemain[] = nama.map((n) => ({ nama: n, tangan: [], bank: [], meja: [], penjara: 0, akhirGiliran: -1 }));
  // Tiap pemain mendapat 5 kartu (7.2), dibagikan bergantian.
  for (let i = 0; i < 5; i++) for (const p of pemain) p.tangan.push(dek.shift()!);
  const surat: SuratUtang[] = [];
  for (let i = 0; i < nama.length; i++) for (let j = 0; j < 3; j++) surat.push({ pemilik: i, pemegang: null });
  return {
    opsi: { ...opsi },
    pemain,
    dek,
    buangan: [],
    keluar: [],
    transit: [],
    acak,
    giliran: pemainPertama,
    fase: 'main',
    diletakkan: 0,
    lagi: false,
    surat,
    inflasi: 0,
    batasPK: -1,
    pemenang: null,
    nomorKelompok: 1,
    nomorAksi: 0,
    aksi: null,
    pk: null,
    tanya: null,
    riwayat: [],
    giliranKosong: nama.map(() => 0),
    nomorGiliran: 0,
    log: [],
    kotak: [],
    nomorKotak: 0,
  };
}

/**
 * Tambah satu kotak pemberitahuan untuk kursi s. Selama ada aksi berjalan, kotaknya dikumpulkan
 * dulu di aksi itu dan baru diberikan saat aksi selesai (keluarkanKotak).
 */
export function beriKotak(k: Keadaan, s: number, teks: string): void {
  if (k.aksi) {
    (k.aksi.kotak ??= []).push({ kursi: s, teks, nomor: 0 });
    return;
  }
  k.nomorKotak = (k.nomorKotak ?? 0) + 1;
  (k.kotak ??= []).push({ kursi: s, teks, nomor: k.nomorKotak });
}

/** Berikan kotak yang dikumpulkan satu aksi. Dipanggil setelah k.aksi dikosongkan. */
export function keluarkanKotak(k: Keadaan, daftar: Kotak[] | undefined): void {
  for (const x of daftar ?? []) beriKotak(k, x.kursi, x.teks);
}

/** Salinan dalam. Fungsi aturan selalu bekerja pada salinan. */
export function salin(k: Keadaan): Keadaan {
  return structuredClone(k);
}

/** Urutan lawan searah jarum jam, mulai pemain sesudah `s` (7.1). */
export function urutanLawan(k: Keadaan, s: number): number[] {
  const n = k.pemain.length;
  return Array.from({ length: n - 1 }, (_, i) => (s + 1 + i) % n);
}

/** Semua kartu di semua tempat, untuk pemeriksaan jumlah kartu. */
export function semuaKartu(k: Keadaan): string[] {
  const a = [...k.dek, ...k.buangan, ...k.keluar, ...k.transit, ...(k.aksi?.kumpul ?? [])];
  for (const p of k.pemain) {
    a.push(...p.tangan, ...p.bank);
    for (const g of p.meja) {
      a.push(...g.kartu);
      if (g.renovasi) a.push(g.renovasi);
    }
  }
  return a;
}

/**
 * Kursi yang sedang ditanya. Untuk pembatalan PK bisa lebih dari satu kursi sekaligus:
 * semua pemain lain yang punya PK dan boleh memakainya (7.13). Hanya untuk server;
 * layar pemain lain tidak pernah diberi tahu siapa yang sedang ditanya.
 */
export function kursiDitanya(k: Keadaan): number[] {
  if (!k.tanya) return [];
  if (k.tanya.jenis === 'balasPK' && k.pk) return [...k.pk.antre];
  return [k.tanya.kursi];
}
