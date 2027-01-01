// Alur giliran (kartu-dan-aturan.md 7.3, 7.6, dan penjara di 7.13).

import { idAksi } from './kartu.js';
import { ambilAwalGiliran } from './dek.js';
import { MAKS_LETAK, MAKS_TANGAN, salin, type Keadaan } from './keadaan.js';
import { akhiriDekHabis } from './meja.js';

/** Surat Utang milik kursi s yang sedang dipegang lawan. */
export function suratTerutang(k: Keadaan, s: number) {
  return k.surat.filter((x) => x.pemilik === s && x.pemegang !== null);
}

/** Kartu tangan yang boleh dipakai melunasi: semua kecuali Inflasi (7.13). */
export function kartuPelunas(k: Keadaan, s: number): string[] {
  return k.pemain[s].tangan.filter((id) => idAksi(id) !== 'inflation');
}

/** Masih wajib melunasi Surat Utang sebelum meletakkan kartu lain (7.6). */
export function wajibLunasi(k: Keadaan, s: number): boolean {
  return suratTerutang(k, s).length > 0 && kartuPelunas(k, s).length > 0 && k.diletakkan < MAKS_LETAK;
}

/** Buang simpanan PK yang sudah tidak bisa dipilih siapa pun. */
function pangkasRiwayat(k: Keadaan): void {
  const batas = Math.max(k.batasPK, Math.min(...k.pemain.map((p) => p.akhirGiliran)));
  k.riwayat = k.riwayat.filter((r) => r.nomor > batas);
}

/**
 * Catat satu giliran kursi s yang berakhir (juga yang dilewati karena penjara) (7.12).
 * Hitungan hanya berjalan selama dek dan buangan sama-sama habis. Kalau ada yang meletakkan
 * kartu, atau ada kartu masuk buangan, semua hitungan kembali ke nol. Permainan selesai
 * kalau tiap kursi sudah mendapat 3 giliran seperti itu. Mengembalikan true kalau selesai.
 */
function catatGiliran(k: Keadaan, s: number, diletakkan: number): boolean {
  if (k.dek.length === 0 && k.buangan.length === 0 && diletakkan === 0) k.giliranKosong[s]++;
  else k.giliranKosong = k.pemain.map(() => 0);
  if (k.giliranKosong.every((n) => n >= 3)) {
    akhiriDekHabis(k);
    return true;
  }
  return false;
}

/**
 * Mulai giliran kursi k.giliran. Pemain di penjara dilewati seluruhnya: tidak mengambil
 * kartu, tidak melunasi, tidak meletakkan. Giliran yang dilewati tetap dihitung
 * sebagai giliran yang sudah berakhir (untuk Peninjauan Kembali).
 */
export function mulaiGiliran(k: Keadaan): void {
  pangkasRiwayat(k);
  for (let batas = 0; batas < 100; batas++) {
    const s = k.giliran;
    const p = k.pemain[s];
    if (p.penjara > 0) {
      p.penjara--;
      p.akhirGiliran = k.nomorAksi;
      k.log.push(`@${s} di penjara. Gilirannya dilewati.`);
      k.giliran = (s + 1) % k.pemain.length;
      if (catatGiliran(k, s, 0)) return;
      continue;
    }
    k.diletakkan = 0;
    k.lagi = false;
    k.nomorGiliran++;
    // Batas antargiliran di catatan (Revisi 2 nomor 19); layar menampilkannya berbeda.
    k.log.push(`Giliran @${s}.`);
    ambilAwalGiliran(k, s);
    k.fase = wajibLunasi(k, s) ? 'lunasi' : 'main';
    return;
  }
}

/** Akhiri giliran sekarang. `lagi` = Giliran Lagi: pemain yang sama mulai giliran baru. */
export function pindahGiliran(k: Keadaan, lagi = false): void {
  if (k.fase === 'selesai') return;
  const s = k.giliran;
  k.pemain[s].akhirGiliran = k.nomorAksi;
  if (catatGiliran(k, s, k.diletakkan)) return;
  if (!lagi) k.giliran = (s + 1) % k.pemain.length;
  mulaiGiliran(k);
}

/** Akhir peletakan (Selesai atau Giliran Lagi): buang dulu kalau tangan lebih dari 7. */
export function akhiriPeletakan(k: Keadaan, lagi: boolean): void {
  k.lagi = lagi;
  if (k.pemain[k.giliran].tangan.length > MAKS_TANGAN) {
    k.fase = 'buang';
    return;
  }
  pindahGiliran(k, lagi);
}

/**
 * Batas Waktu habis (8, Opsi permainan): giliran selesai otomatis, juga saat masih harus
 * melunasi Surat Utang (sisanya terbawa ke giliran berikutnya, 7.6). Kalau tangan lebih dari 7,
 * pemain masih harus membuang. Hanya dipanggil server, bukan langkah yang bisa dikirim pemain.
 */
export function akhiriGiliranPaksa(k0: Keadaan): Keadaan {
  const k = salin(k0);
  if (k.fase !== 'main' && k.fase !== 'lunasi') return k;
  if (k.aksi || k.pk || k.tanya) return k;
  k.log.push(`Waktu @${k.giliran} habis.`);
  akhiriPeletakan(k, false);
  return k;
}

/** Setelah satu pelunasan selesai: tetap melunasi kalau masih wajib, kalau tidak lanjut main. */
export function setelahLunasi(k: Keadaan): void {
  if (k.fase !== 'lunasi') return;
  if (!wajibLunasi(k, k.giliran)) k.fase = 'main';
}
