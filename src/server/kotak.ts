// Kotak pemberitahuan untuk pemain yang hartanya diambil (Revisi 2 nomor 5).
// Aturan (src/aturan/efek.ts, aksi.ts, pk.ts) mengisi keadaan.kotak. Server menahan permainan
// selama masih ada kotak manusia yang belum di-OK: bot tidak melangkah, langkah pemain ditolak,
// dan jam Batas Waktu tidak berjalan. Satu gelombang paling lama WAKTU_KOTAK; semua korban
// dalam gelombang yang sama ditunggu bersamaan. Kotak untuk bot dan kursi yang sedang dimainkan
// bot sementara langsung dibuang. Murni: jam diberikan pemanggil.

import type { Kotak } from '../aturan/keadaan.js';
import { berhasil, dimainkanBot, gagal, type HasilRuang, type Ruang } from './ruang.js';
import { geserWaktu } from './waktu.js';

export const WAKTU_KOTAK = 20_000;

/** Sedang ada gelombang kotak yang ditunggu. */
export function adaKotak(r: Ruang): boolean {
  return (r.waktu.tenggatKotak ?? null) !== null;
}

/** Kursi manusia yang sedang ditunggu menekan OK. */
export function kursiDitungguKotak(r: Ruang): number[] {
  return [...new Set((r.keadaan?.kotak ?? []).map((x) => x.kursi))];
}

/** Teks penolakan selama menunggu, misalnya "Menunggu Rani...". */
export function teksMenunggu(r: Ruang): string {
  const nama = kursiDitungguKotak(r).map((s) => r.kursi[s]?.nama ?? '?');
  const daftar = nama.length > 1 ? `${nama.slice(0, -1).join(', ')} dan ${nama.at(-1)}` : nama[0] ?? '';
  return `Menunggu ${daftar}...`;
}

/** Gelombang selesai (semua sudah OK, waktu habis, atau tidak ada lagi yang ditunggu). */
export function akhiriKotak(r: Ruang, jam: number): void {
  const w = r.waktu;
  const sejak = w.kotakSejak ?? jam;
  w.tenggatKotak = null;
  w.kotakSejak = null;
  // Waktu menunggu tidak mengurangi jam giliran atau jam jawab siapa pun.
  geserWaktu(r, Math.max(0, jam - sejak));
  if (r.keadaan) r.keadaan.kotak = [];
  r.versi++;
}

/**
 * Rapikan kotak sesudah keadaan atau kursi berubah: buang kotak yang tidak ditunggu,
 * mulai gelombang baru kalau perlu, atau akhiri gelombang yang sudah kosong.
 * Mengembalikan true kalau ada yang berubah.
 */
export function aturKotak(r: Ruang, jam: number): boolean {
  const k = r.keadaan;
  let ubah = false;
  if (k?.kotak?.length) {
    const main = r.tahap === 'main' && k.fase !== 'selesai';
    const sisa: Kotak[] = main ? k.kotak.filter((x) => r.kursi[x.kursi] && !dimainkanBot(r.kursi[x.kursi])) : [];
    if (sisa.length !== k.kotak.length) {
      k.kotak = sisa;
      ubah = true;
    }
  }
  const ada = !!k?.kotak?.length;
  if (ada && !adaKotak(r)) {
    r.waktu.tenggatKotak = jam + WAKTU_KOTAK;
    r.waktu.kotakSejak = jam;
    ubah = true;
  } else if (!ada && adaKotak(r)) {
    akhiriKotak(r, jam);
    ubah = true;
  }
  return ubah;
}

/** Pemain menekan OK. nomor (boleh kosong): hanya kotak bernomor sampai itu yang ditutup. */
export function okKotak(r: Ruang, s: number, jam: number, nomor?: number): HasilRuang {
  const k = r.keadaan;
  const punya = (k?.kotak ?? []).filter((x) => x.kursi === s && (typeof nomor !== 'number' || x.nomor <= nomor));
  if (!k || !punya.length) return gagal('Tidak ada pemberitahuan untukmu.');
  k.kotak = k.kotak!.filter((x) => !punya.includes(x));
  r.versi++;
  aturKotak(r, jam);
  return berhasil();
}

/** Waktu gelombang habis: semua kotak di-OK otomatis. true kalau terjadi. */
export function cekKotak(r: Ruang, jam: number): boolean {
  if (!adaKotak(r) || jam < r.waktu.tenggatKotak!) return false;
  akhiriKotak(r, jam);
  return true;
}
