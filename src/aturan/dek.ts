// Mengambil kartu dan dek habis (kartu-dan-aturan.md 7.3 dan 7.12).

import { kocok } from './acak.js';
import type { Keadaan } from './keadaan.js';

/**
 * Ambil satu kartu dari dek. Kalau dek kosong, tumpukan buangan dikocok jadi dek baru.
 * Kalau keduanya kosong, tidak ada kartu (null) dan kekurangannya dilewati.
 */
export function ambilSatu(k: Keadaan): string | null {
  if (k.dek.length === 0 && k.buangan.length > 0) {
    const [dek, acak] = kocok(k.acak, k.buangan);
    k.dek = dek;
    k.acak = acak;
    k.buangan = [];
    k.log.push('Dek habis. Tumpukan buangan dikocok menjadi dek baru.');
  }
  return k.dek.shift() ?? null;
}

/** Pemain mengambil sampai `n` kartu. Mengembalikan kartu yang didapat. */
export function ambil(k: Keadaan, s: number, n: number): string[] {
  const dapat: string[] = [];
  for (let i = 0; i < n; i++) {
    const id = ambilSatu(k);
    if (id === null) break;
    dapat.push(id);
  }
  k.pemain[s].tangan.push(...dapat);
  return dapat;
}

/** Ambil kartu di awal giliran: 2, atau 5 kalau tangan kosong (7.3). */
export function ambilAwalGiliran(k: Keadaan, s: number): string[] {
  return ambil(k, s, k.pemain[s].tangan.length === 0 ? 5 : 2);
}

/** Kembalikan kartu ke dek lalu kocok (Inflasi, 7.13). */
export function kembalikanKeDek(k: Keadaan, kartu: string[]): void {
  const [dek, acak] = kocok(k.acak, [...k.dek, ...kartu]);
  k.dek = dek;
  k.acak = acak;
}
