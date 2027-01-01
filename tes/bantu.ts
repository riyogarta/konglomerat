// Alat bantu tes: menyusun keadaan tertentu tanpa mengocok, lalu menjalankan langkah.

import { buatPermainan, type Keadaan, type Opsi } from '../src/aturan/keadaan.js';
import { idDek } from '../src/aturan/kartu.js';
import type { Warna } from '../src/aturan/warna.js';
import type { Langkah } from '../src/aturan/langkah.js';
import { terapkan } from '../src/aturan/terapkan.js';

/** Permainan n pemain, giliran kursi 0, semua kartu di dek berurutan, tangan kosong. */
export function siapkan(n: number, opsi: Partial<Opsi> = {}): Keadaan {
  const o: Opsi = { kartuTambahan: false, bebasGantiWarna: false, ...opsi };
  const k = buatPermainan(['A', 'B', 'C', 'D', 'E'].slice(0, n), o, 1, 0);
  for (const p of k.pemain) p.tangan = [];
  k.dek = idDek(o.kartuTambahan);
  return k;
}

function dariDek(k: Keadaan, id: string): void {
  const i = k.dek.indexOf(id);
  if (i < 0) throw new Error(`Kartu ${id} tidak ada di dek.`);
  k.dek.splice(i, 1);
}

export function tangan(k: Keadaan, s: number, ids: string[]): void {
  for (const id of ids) {
    dariDek(k, id);
    k.pemain[s].tangan.push(id);
  }
}

export function bank(k: Keadaan, s: number, ids: string[]): void {
  for (const id of ids) {
    dariDek(k, id);
    k.pemain[s].bank.push(id);
  }
}

/** Taruh satu kelompok di meja. Mengembalikan id kelompoknya. */
export function meja(k: Keadaan, s: number, warna: Warna, ids: string[], renovasi: string | null = null): number {
  for (const id of ids) dariDek(k, id);
  if (renovasi) dariDek(k, renovasi);
  const id = k.nomorKelompok++;
  k.pemain[s].meja.push({ id, warna, kartu: [...ids], renovasi });
  return id;
}

/** Surat Utang milik `pemilik` dipegang `pemegang`. */
export function utang(k: Keadaan, pemilik: number, pemegang: number, jumlah = 1): void {
  for (const u of k.surat.filter((x) => x.pemilik === pemilik && x.pemegang === null).slice(0, jumlah)) u.pemegang = pemegang;
}

export function jalan(k: Keadaan, s: number, l: Langkah): Keadaan {
  const h = terapkan(k, s, l);
  if (!h.ok) throw new Error(`Ditolak: ${h.alasan}`);
  return h.keadaan;
}

export function ditolak(k: Keadaan, s: number, l: Langkah): string {
  const h = terapkan(k, s, l);
  if (h.ok) throw new Error('Langkah seharusnya ditolak.');
  return h.alasan;
}

export const surat = (k: Keadaan, pemilik: number, pemegang: number | null) =>
  k.surat.filter((x) => x.pemilik === pemilik && x.pemegang === pemegang).length;
