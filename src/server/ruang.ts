// Data satu ruang main dan aturan ruang tunggu (kartu-dan-aturan.md 8).
// Murni: tanpa jaringan, jam, atau Math.random. Acak memakai pengacak berbenih dari modul aturan,
// token dibuat pemanggil. Ruang adalah data biasa yang bisa langsung disimpan sebagai JSON.

import { acakBulat } from '../aturan/acak.js';
import type { Keadaan } from '../aturan/keadaan.js';
import type { IngatanBot } from '../bot/otak.js';
import type { JenisKursi, OpsiRuang, Tahap } from './pesan.js';

/** Huruf dan angka untuk kode ruang, tanpa O, 0, I, dan 1 (8). */
export const HURUF_KODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PANJANG_KODE = 4;
export const PANJANG_NAMA = 12;
export const MIN_KURSI = 2;
export const MAKS_KURSI = 5;

/** Nama bot (8). Diambil acak tanpa kembar dalam satu ruang. */
export const NAMA_BOT = [
  'Lari Pagi', 'Warung Bufet', 'Jensen Uang', 'Jeff Besok', 'Li Kasbon', 'Amancio Warteg',
  'Elon Mesem', 'Bill Getuk', 'Jek Emak', 'Stip Balsem', 'Carlos Selimut', 'Mark Sugihberg',
];

export interface KursiRuang {
  jenis: JenisKursi;
  nama: string;
  /** Token rahasia pemain manusia. Bot dan kursi kosong: null. */
  token: string | null;
  /** Nomor urut masuk ruang, untuk perpindahan pembuat ruang dan pemenang sebelumnya. */
  urutan: number;
  siap: boolean;
  siapRonde: boolean;
  terhubung: boolean;
  /** Kursi manusia yang sedang dimainkan bot sementara. */
  diganti: boolean;
  /** Saat sambungan pemain putus selama permainan, menunggu tenggang sebelum diganti bot. null kalau tidak. */
  putusSejak?: number | null;
  /** Pemain sudah minta kursinya kembali, menunggu giliran bot selesai. */
  mintaKembali: boolean;
  /** nomorGiliran terakhir saat bot sementara melangkah pada giliran kursi ini sendiri, -1 kalau belum. */
  botGiliran: number;
  /** Bot yang menggantikan pemain yang keluar. Diberi nama bot di ronde berikutnya. */
  pengganti: boolean;
  ingat: IngatanBot;
}

/** Keadaan Batas Waktu dan batas 15 detik PK (lihat waktu.ts). Semua waktu dalam milidetik dari jam suntikan. */
export interface Waktu {
  /** nomorGiliran yang waktunya sedang dihitung. */
  giliranKe: number;
  /** Saat waktu giliran habis. null kalau tanpa batas waktu, atau jamnya berhenti karena pemain lain sedang menjawab. */
  tenggatGiliran: number | null;
  /** Sisa waktu giliran selama jamnya berhenti. */
  sisaGiliran: number;
  /** Pertanyaan untuk pemain lain (atau pembatalan PK, 15 detik) yang waktunya sedang dihitung. */
  kunciJawab: string;
  tenggatJawab: number | null;
  /** Waktu giliran ini sudah habis: semua pilihan pemain giliran dipilihkan server. */
  habis: boolean;
  /** Sejak kapan permainan berhenti sementara (tidak ada manusia tersambung), null kalau berjalan. */
  berhentiSejak: number | null;
  /** Hitung mundur kotak pemberitahuan per kursi (kunci = kursi, lihat kotak.ts): nomor kejadian
   *  terakhir dan saat kotaknya tertutup sendiri. Opsional supaya ruang tersimpan lama tetap termuat. */
  jamKotak?: Record<string, { nomor: number; tenggat: number }>;
}

export interface Ruang {
  kode: string;
  tahap: Tahap;
  kursi: KursiRuang[];
  pembuat: number | null;
  /** Nomor urut masuk pembuat ruang sekarang, supaya peran bisa pindah ke yang masuk setelahnya. */
  urutanPembuat: number;
  opsi: OpsiRuang;
  keadaan: Keadaan | null;
  versi: number;
  ronde: number;
  /** Urutan kursi pemenang permainan sebelumnya. */
  pemenangLalu: number | null;
  /** Pengacak berbenih ruang: nama bot, pemain pertama, benih dek, dan pilihan bot. */
  acak: number;
  nomorUrut: number;
  /** Saat paling awal bot boleh melangkah lagi. */
  botBoleh: number;
  waktu: Waktu;
  /** Sejak kapan tidak ada pemain manusia tersambung, null kalau ada. Opsional untuk ruang tersimpan lama. */
  sepiSejak?: number | null;
}

/** Pemberitahuan untuk satu kursi, atau semua kursi kalau untuk = null. */
export interface Kabar {
  untuk: number | null;
  teks: string;
}

export type HasilRuang = { ok: true; kabar: Kabar[] } | { ok: false; alasan: string };

export const berhasil = (...kabar: Kabar[]): HasilRuang => ({ ok: true, kabar });
export const gagal = (alasan: string): HasilRuang => ({ ok: false, alasan });

export function waktuAwal(): Waktu {
  return { giliranKe: -1, tenggatGiliran: null, sisaGiliran: 0, kunciJawab: '', tenggatJawab: null, habis: false, berhentiSejak: null, jamKotak: {} };
}

export function kursiKosong(urutan = -1): KursiRuang {
  return {
    jenis: 'kosong', nama: '', token: null, urutan, siap: false, siapRonde: false, terhubung: false,
    diganti: false, putusSejak: null, mintaKembali: false, botGiliran: -1, pengganti: false, ingat: {},
  };
}

/** Ambil bilangan acak 0..batas-1 dari pengacak ruang. */
export function undi(r: { acak: number }, batas: number): number {
  const [n, a] = acakBulat(r.acak, batas);
  r.acak = a;
  return n;
}

/** Kode baru yang tidak sama dengan kode ruang aktif. `acak` = keadaan pengacak; mengembalikan [kode, acak berikutnya]. */
export function buatKode(acak: number, dipakai: (kode: string) => boolean): [string, number] {
  const r = { acak };
  for (;;) {
    let kode = '';
    for (let i = 0; i < PANJANG_KODE; i++) kode += HURUF_KODE[undi(r, HURUF_KODE.length)];
    if (!dipakai(kode)) return [kode, r.acak];
  }
}

/** Kode dari ketikan pemain: huruf besar, tanpa spasi. */
export function rapikanKode(kode: string): string {
  return String(kode ?? '').replace(/\s+/g, '').toUpperCase();
}

/** Nama dari ketikan pemain: spasi dirapikan, paling panjang 12 huruf. Kosong kalau tidak ada isinya. */
export function rapikanNama(nama: string): string {
  return [...String(nama ?? '').replace(/\s+/g, ' ').trim()].slice(0, PANJANG_NAMA).join('').trim();
}

const samaNama = (a: string, b: string) => a.toLocaleLowerCase('id') === b.toLocaleLowerCase('id');

/** Nama kembar diberi pembeda: "Rani", lalu "Rani 2", "Rani 3", dan seterusnya (8). */
export function namaUnik(r: Ruang, nama: string): string {
  const ada = (n: string) => r.kursi.some((k) => k.jenis !== 'kosong' && samaNama(k.nama, n));
  if (!ada(nama)) return nama;
  for (let i = 2; ; i++) if (!ada(`${nama} ${i}`)) return `${nama} ${i}`;
}

/** Nama bot acak yang belum dipakai di ruang ini. */
export function namaBot(r: Ruang): string {
  const bebas = NAMA_BOT.filter((n) => !r.kursi.some((k) => k.jenis !== 'kosong' && samaNama(k.nama, n)));
  if (!bebas.length) return namaUnik(r, NAMA_BOT[0]);
  return bebas[undi(r, bebas.length)];
}

export function kursiBot(r: Ruang): KursiRuang {
  return { ...kursiKosong(r.nomorUrut++), jenis: 'bot', nama: namaBot(r), siap: true, siapRonde: true, terhubung: true };
}

/** Batas Waktu satu langkah naik atau turun: 0, 180, 240, 300, lalu bertambah 60 (8). */
export function langkahWaktu(detik: number, arah: 1 | -1): number {
  if (arah > 0) return detik < 180 ? 180 : detik + 60;
  return detik <= 180 ? 0 : detik - 60;
}

/**
 * Ruang dihapus kalau sudah tidak ada pemain manusia di dalamnya (keputusan pemilik gim 1 Januari 2027).
 * Pemain yang menekan Keluar tidak lagi di ruang. Pemain yang hanya putus koneksi masih dihitung,
 * supaya permainan bisa dilanjutkan saat ia kembali. Ubah di sini kalau aturannya berubah.
 */
export function ruangHarusDihapus(r: Ruang): boolean {
  return !r.kursi.some((k) => k.jenis === 'manusia');
}

/** Ruang tanpa pemain manusia tersambung selama 5 menit dihapus (keputusan pemilik gim 2 Januari 2027). */
export const TENGGANG_SEPI = 300_000;

/** Catat sejak kapan tidak ada pemain manusia tersambung. */
export function aturSepi(r: Ruang, jam: number): void {
  if (adaManusiaTerhubung(r)) r.sepiSejak = null;
  else if (r.sepiSejak == null) r.sepiSejak = jam;
}

/** Ruang sudah sepi lebih lama dari TENGGANG_SEPI. */
export function ruangSepi(r: Ruang, jam: number): boolean {
  return r.sepiSejak != null && jam >= r.sepiSejak + TENGGANG_SEPI;
}

/** Kursi manusia yang sedang dikendalikan bot (putus koneksi atau diganti pembuat ruang). */
export function dimainkanBot(k: KursiRuang): boolean {
  return k.jenis === 'bot' || (k.jenis === 'manusia' && k.diganti);
}

/** Tidak ada manusia yang tersambung: permainan berhenti sementara (8). */
export function adaManusiaTerhubung(r: Ruang): boolean {
  return r.kursi.some((k) => k.jenis === 'manusia' && k.terhubung);
}

/**
 * Peran pembuat ruang. Kalau pembuat ruang tidak lagi tersambung, perannya pindah ke manusia
 * tersambung yang masuk paling awal setelah dia; kalau tidak ada, yang masuk paling awal (8).
 * Kalau tidak ada manusia tersambung, peran tetap di tempatnya. Mengembalikan true kalau berpindah.
 */
export function aturPembuat(r: Ruang): boolean {
  const sekarang = r.pembuat === null ? null : r.kursi[r.pembuat];
  const masihAda = !!sekarang && sekarang.jenis === 'manusia' && sekarang.urutan === r.urutanPembuat;
  if (masihAda && sekarang.terhubung) return false;
  const calon = r.kursi
    .map((k, i) => ({ k, i }))
    .filter(({ k, i }) => k.jenis === 'manusia' && k.terhubung && i !== r.pembuat)
    .sort((a, b) => a.k.urutan - b.k.urutan);
  if (!calon.length) {
    // Tidak ada manusia lain yang tersambung. Pembuat yang hanya putus tetap memegang perannya.
    if (!masihAda) r.pembuat = null;
    return false;
  }
  const pilih = calon.find(({ k }) => k.urutan > r.urutanPembuat) ?? calon[0];
  r.pembuat = pilih.i;
  r.urutanPembuat = pilih.k.urutan;
  return true;
}

/** null kalau permainan boleh dimulai, atau alasan penolakannya (8, Siap Bermain). */
export function alasanBelumMulai(r: Ruang): string | null {
  const kosong = r.kursi.filter((k) => k.jenis === 'kosong').length;
  if (kosong) return `Masih ${kosong} kursi kosong.`;
  const belum = r.kursi.filter((k, i) => k.jenis === 'manusia' && i !== r.pembuat && !k.siap).length;
  if (belum) return `${belum} pemain belum siap.`;
  return null;
}
