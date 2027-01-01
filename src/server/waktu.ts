// Batas Waktu (kartu-dan-aturan.md 8, Opsi permainan) dan batas 15 detik pembatalan PK (7.13).
// Murni: jam (milidetik) diberikan pemanggil.
//
// Cara kerja:
// - Jam giliran: Batas Waktu detik untuk tiap giliran (nomorGiliran). Jam ini berhenti selama
//   pemain lain sedang menjawab, lalu berjalan lagi dengan sisa waktunya.
// - Jam jawab: pemain lain yang sedang ditanya (Tidak!, bayar, bagi, beri, terima) mendapat
//   Batas Waktu detik untuk tiap pertanyaan. Pembatalan PK selalu 15 detik, juga tanpa Batas Waktu.
// - Kotak pemberitahuan (kotak.ts): selama pemain giliran masih punya kotak terbuka, langkahnya
//   ditolak, jadi jam gilirannya juga berhenti (ditahanKotak) dan berjalan lagi setelah OK atau
//   setelah kotaknya tertutup sendiri. Jam lain tidak terpengaruh.
// - Kalau jam habis, server memilihkan (pilihanWaktuHabis): tidak memakai Tidak! atau PK,
//   pembayaran dipilihkan seperti bagian 8, pilihan lain juga dipilihkan, dan giliran selesai otomatis.

import { kursiDitanya, type Keadaan } from '../aturan/keadaan.js';
import type { Langkah } from '../aturan/langkah.js';
import { langkahSah } from '../aturan/sah.js';
import { pilihanOtomatis } from '../aturan/bayar.js';
import { nilaiKartu } from '../aturan/kartu.js';
import type { Ruang } from './ruang.js';

export const WAKTU_PK = 15_000;

/**
 * Kursi yang sedang ditanya dengan jam jawab sendiri: pemain lain (bukan pemain giliran),
 * atau semua yang ditanya untuk pembatalan PK. Selama ada, jam giliran berhenti.
 */
export function ditanyaLain(k: Keadaan): number[] {
  if (k.tanya?.jenis === 'balasPK') return kursiDitanya(k);
  return kursiDitanya(k).filter((s) => s !== k.giliran);
}

/** Pemain giliran tertahan kotak pemberitahuannya sendiri yang belum di-OK. */
export function ditahanKotak(k: Keadaan): boolean {
  return (k.kotak ?? []).some((x) => x.kursi === k.giliran && !x.tanya);
}

/** Kunci satu pertanyaan. Berubah kalau pertanyaannya berganti, supaya jamnya mulai lagi. */
function kunciTanya(k: Keadaan): string {
  if (!k.tanya || !ditanyaLain(k).length) return '';
  if (k.tanya.jenis === 'balasPK' && k.pk) return `${k.nomorGiliran}:pk:${k.pk.nomor}:${k.pk.kartu.length}`;
  const x = k.aksi;
  return `${k.nomorGiliran}:${k.nomorAksi}:${k.tanya.jenis}:${k.tanya.kursi}:${k.tanya.kartu}:${x ? `${x.i}:${x.tidak}` : ''}`;
}

/** Perbarui jam sesudah keadaan permainan berubah. */
export function perbaruiWaktu(r: Ruang, jam: number): void {
  const w = r.waktu;
  const k = r.keadaan;
  if (r.tahap !== 'main' || !k || k.fase === 'selesai') {
    w.tenggatGiliran = null;
    w.tenggatJawab = null;
    w.kunciJawab = '';
    return;
  }
  const batas = r.opsi.batasWaktu * 1000;
  if (k.nomorGiliran !== w.giliranKe) {
    w.giliranKe = k.nomorGiliran;
    w.habis = false;
    w.sisaGiliran = batas;
    w.tenggatGiliran = null;
  }
  const lain = ditanyaLain(k);
  const henti = lain.length > 0 || ditahanKotak(k);
  if (batas && !w.habis) {
    if (!henti && w.tenggatGiliran === null) w.tenggatGiliran = jam + w.sisaGiliran;
    if (henti && w.tenggatGiliran !== null) {
      w.sisaGiliran = Math.max(0, w.tenggatGiliran - jam);
      w.tenggatGiliran = null;
    }
  }
  const kunci = kunciTanya(k);
  if (kunci !== w.kunciJawab) {
    w.kunciJawab = kunci;
    if (!kunci) w.tenggatJawab = null;
    else if (k.tanya!.jenis === 'balasPK') w.tenggatJawab = jam + WAKTU_PK;
    else w.tenggatJawab = batas ? jam + batas : null;
  }
}

/** Permainan berhenti sementara selama `lama` milidetik: semua tenggat digeser. */
export function geserWaktu(r: Ruang, lama: number): void {
  const w = r.waktu;
  if (w.tenggatGiliran !== null) w.tenggatGiliran += lama;
  if (w.tenggatJawab !== null) w.tenggatJawab += lama;
}

/** Sisa waktu (milidetik) untuk kursi ini, atau null kalau tidak sedang dibatasi. */
export function sisaWaktu(r: Ruang, s: number, jam: number): number | null {
  const k = r.keadaan;
  if (r.tahap !== 'main' || !k || k.fase === 'selesai') return null;
  const w = r.waktu;
  const lain = ditanyaLain(k);
  if (lain.includes(s)) return w.tenggatJawab === null ? null : Math.max(0, w.tenggatJawab - jam);
  if (s === k.giliran && !lain.length && w.tenggatGiliran !== null) return Math.max(0, w.tenggatGiliran - jam);
  return null;
}

/** Saat terdekat jam akan habis, untuk penjadwal server. null kalau tidak ada. */
export function tenggatBerikut(r: Ruang): number | null {
  const w = r.waktu;
  const kotak = Object.values(w.jamKotak ?? {}).map((t) => t.tenggat);
  const a = [w.tenggatGiliran, w.tenggatJawab, ...kotak].filter((x): x is number => x !== null);
  return a.length ? Math.min(...a) : null;
}

/**
 * Langkah yang dipilihkan server untuk kursi s saat waktunya habis.
 * 'akhiri' berarti giliran diselesaikan (akhiriGiliranPaksa). null kalau kursi ini tidak sedang ditunggu.
 */
export function pilihanWaktuHabis(k: Keadaan, s: number): Langkah | 'akhiri' | null {
  if (k.fase === 'selesai') return null;
  if (k.tanya) {
    if (!kursiDitanya(k).includes(s)) return null;
    switch (k.tanya.jenis) {
      case 'tidak':
      case 'balasPK':
        return { jenis: 'lewat' };
      case 'bayar':
        return { jenis: 'bayar', kartu: pilihanOtomatis(k, s, k.aksi!.tagihan[String(s)] ?? 0) };
      case 'beri': {
        const bank = [...k.pemain[s].bank].sort((a, b) => nilaiKartu(a) - nilaiKartu(b));
        return bank.length ? { jenis: 'beri', kartu: bank[0] } : null;
      }
      default:
        // Pilih, bagi, dan terima: pilihan sah pertama.
        return langkahSah(k, s)[0] ?? null;
    }
  }
  if (s !== k.giliran || k.aksi || k.pk) return null;
  if (k.fase === 'buang') return langkahSah(k, s)[0] ?? null;
  return 'akhiri';
}
