// Kotak pemberitahuan untuk pemain yang hartanya diambil (Revisi 2 nomor 5, keputusan pemilik
// pengganti rancangan lama). Aturan (src/aturan/efek.ts, pk.ts) menambah keadaan.kotak saat efeknya
// terjadi. Permainan tidak menunggu OK: bot, Batas Waktu, dan pemain lain tetap jalan.
// - Tiap kursi punya satu kotak (semua kejadian yang belum di-OK digabung). Hitung mundur
//   WAKTU_KOTAK dimulai lagi dari kejadian terakhir; setelah itu kotaknya hilang sendiri.
// - Selama kursi itu punya kotak terbuka, langkahnya ditolak sampai OK ditekan. Jam giliran kursi
//   itu berhenti selama kotak menahannya (waktu.ts, ditahanKotak), jadi Batas Waktunya tidak berkurang.
// - Kalau kursi itu ditanya sesuatu, kotaknya dianggap OK dan ditandai `tanya`: teksnya tampil di
//   atas jendela pertanyaan sampai pertanyaan itu selesai.
// - Kotak untuk bot dan kursi yang sedang dimainkan bot langsung dibuang.
// Murni: jam diberikan pemanggil.

import { kursiDitanya } from '../aturan/keadaan.js';
import { berhasil, dimainkanBot, gagal, type HasilRuang, type Ruang } from './ruang.js';
import { perbaruiWaktu } from './waktu.js';

export const WAKTU_KOTAK = 20_000;

/** Kursi s punya kotak terbuka (belum di-OK dan bukan sedang ditanya). */
export function kotakTerbuka(r: Ruang, s: number): boolean {
  return (r.keadaan?.kotak ?? []).some((x) => x.kursi === s && !x.tanya);
}

/** Milidetik sampai kotak kursi s tertutup sendiri, atau null kalau tidak ada kotak terbuka. */
export function sisaKotak(r: Ruang, s: number, jam: number): number | null {
  const t = r.waktu.jamKotak?.[String(s)];
  return t && kotakTerbuka(r, s) ? Math.max(0, t.tenggat - jam) : null;
}

/** Teks penolakan langkah selama kotak kursi itu masih terbuka. */
export const TEKS_TAHAN = 'Tekan OK di pemberitahuanmu dulu.';

/**
 * Rapikan kotak sesudah keadaan atau kursi berubah: buang kotak bot, tandai kotak kursi yang
 * sedang ditanya, buang kotak pertanyaan yang sudah selesai, dan pasang hitung mundur kejadian
 * terakhir tiap kursi. Jam giliran ikut diperbarui. Mengembalikan true kalau kotak berubah.
 */
export function aturKotak(r: Ruang, jam: number): boolean {
  const k = r.keadaan;
  const w = r.waktu;
  let ubah = false;
  if (k?.kotak?.length) {
    const main = r.tahap === 'main' && k.fase !== 'selesai';
    const ditanya = new Set(kursiDitanya(k));
    const sisa = !main ? [] : k.kotak.filter((x) => {
      const c = r.kursi[x.kursi];
      if (!c || dimainkanBot(c)) return false;
      if (x.tanya && !ditanya.has(x.kursi)) return false;
      if (!x.tanya && ditanya.has(x.kursi)) {
        x.tanya = true;
        ubah = true;
      }
      return true;
    });
    if (sisa.length !== k.kotak.length) {
      k.kotak = sisa;
      ubah = true;
    }
  }
  // Hitung mundur per kursi, dimulai lagi setiap ada kejadian baru.
  const jamKotak = { ...(w.jamKotak ?? {}) };
  const akhir = new Map<number, number>();
  for (const x of k?.kotak ?? []) if (!x.tanya) akhir.set(x.kursi, Math.max(akhir.get(x.kursi) ?? 0, x.nomor));
  for (const kunci of Object.keys(jamKotak)) if (!akhir.has(+kunci)) delete jamKotak[kunci];
  for (const [s, nomor] of akhir) {
    const t = jamKotak[String(s)];
    if (!t || t.nomor < nomor) jamKotak[String(s)] = { nomor, tenggat: jam + WAKTU_KOTAK };
  }
  w.jamKotak = jamKotak;
  perbaruiWaktu(r, jam);
  return ubah;
}

/** Tutup kotak terbuka kursi s sampai nomor itu. true kalau ada yang ditutup. */
function tutup(r: Ruang, s: number, jam: number, nomor?: number): boolean {
  const k = r.keadaan;
  const punya = (k?.kotak ?? []).filter((x) => x.kursi === s && !x.tanya && (typeof nomor !== 'number' || x.nomor <= nomor));
  if (!k || !punya.length) return false;
  k.kotak = k.kotak!.filter((x) => !punya.includes(x));
  r.versi++;
  aturKotak(r, jam);
  return true;
}

/**
 * OK yang datang terlambat: kotak bernomor itu sudah tertutup (waktunya habis, atau dianggap OK
 * karena kursinya ditanya). Diabaikan tanpa penolakan dan tanpa mengubah apa pun.
 */
export function okBasi(r: Ruang, s: number, nomor?: number): boolean {
  const k = r.keadaan;
  if (!k || typeof nomor !== 'number' || nomor > (k.nomorKotak ?? 0)) return false;
  return !(k.kotak ?? []).some((x) => x.kursi === s && !x.tanya && x.nomor <= nomor);
}

/** Pemain menekan OK. nomor (boleh kosong): hanya kotak bernomor sampai itu yang ditutup. */
export function okKotak(r: Ruang, s: number, jam: number, nomor?: number): HasilRuang {
  return tutup(r, s, jam, nomor) ? berhasil() : gagal('Tidak ada pemberitahuan untukmu.');
}

/** Kotak yang hitung mundurnya habis ditutup sendiri. true kalau ada yang tertutup. */
export function cekKotak(r: Ruang, jam: number): boolean {
  let ada = false;
  for (const [kunci, t] of Object.entries(r.waktu.jamKotak ?? {})) {
    if (jam < t.tenggat) continue;
    if (tutup(r, +kunci, jam, t.nomor)) ada = true;
    // Hitung mundur tanpa kotak lagi (misalnya keadaan diganti tanpa aturKotak): buang saja.
    else delete r.waktu.jamKotak![kunci];
  }
  return ada;
}
