// Kelompok properti di meja, set lengkap, sewa, pemeriksaan menang, dan akhir karena dek habis
// (kartu-dan-aturan.md 7.1, 7.8, 7.9, 7.12).

import { INFO_WARNA, sewaDasar, type Warna } from './warna.js';
import { kartu, nilaiKartu } from './kartu.js';
import { acakBulat } from './acak.js';
import type { Keadaan, Kelompok, Pemain } from './keadaan.js';

const isBebas = (id: string) => kartu(id).jenis === 'bebas';

/** Set lengkap: isi mencapai ukuran set dan tidak hanya berisi Properti Bebas (7.8). */
export function lengkap(g: Kelompok): boolean {
  return g.kartu.length >= INFO_WARNA[g.warna].ukuranSet && g.kartu.some((id) => !isBebas(id));
}

/** Sewa satu kelompok, sebelum dikali dua. Properti Bebas yang berdiri sendiri tidak bisa ditagih. */
export function sewaKelompok(g: Kelompok): number {
  if (!g.kartu.some((id) => !isBebas(id))) return 0;
  return sewaDasar(g.warna, g.kartu.length) + (g.renovasi ? 5 : 0);
}

/** Kelompok warna w dengan sewa tertinggi, atau null kalau tidak punya warna itu (7.9). */
export function kelompokSewa(p: Pemain, w: Warna): Kelompok | null {
  const grup = p.meja.filter((g) => g.warna === w);
  if (!grup.length) return null;
  return grup.reduce((a, b) => (sewaKelompok(b) > sewaKelompok(a) ? b : a));
}

/** Warna yang punya set lengkap. Dua set sewarna dihitung satu (7.1). */
export function warnaLengkap(p: Pemain): Warna[] {
  return [...new Set(p.meja.filter(lengkap).map((g) => g.warna))];
}

export function jumlahSetLengkap(p: Pemain): number {
  return p.meja.filter(lengkap).length;
}
/** Opsi Menang Bank: total nilai kartu di bank minimal 60 Kong (keputusan pemilik gim 2 Januari 2027). */
export const BATAS_MENANG_BANK = 60;

export const totalBank = (p: Pemain): number => p.bank.reduce((t, id) => t + nilaiKartu(id), 0);

export function menangLewatBank(k: Keadaan, s: number): boolean {
  return !!k.opsi.menangBank && totalBank(k.pemain[s]) >= BATAS_MENANG_BANK;
}


/** Pemain yang memenuhi syarat menang, diurutkan mulai pemain yang sedang giliran (7.1). */
export function cekMenang(k: Keadaan): number | null {
  const n = k.pemain.length;
  for (let i = 0; i < n; i++) {
    const s = (k.giliran + i) % n;
    if (warnaLengkap(k.pemain[s]).length >= 3 || menangLewatBank(k, s)) return s;
  }
  return null;
}

/** Tetapkan pemenang kalau ada. Dipanggil setiap satu efek selesai. */
export function periksaMenang(k: Keadaan): void {
  if (k.pemenang !== null) return;
  const m = cekMenang(k);
  if (m !== null) {
    k.pemenang = m;
    k.fase = 'selesai';
  }
}

/**
 * Pemenang saat permainan berakhir karena dek habis (7.12): set lengkap terbanyak
 * (dua set sewarna dihitung satu), lalu total bank, lalu total nilai properti di meja, lalu diundi.
 */
export function akhiriDekHabis(k: Keadaan): void {
  const jumlah = (a: string[]) => a.reduce((t, id) => t + nilaiKartu(id), 0);
  const ukuran: ((p: Pemain) => number)[] = [
    (p) => warnaLengkap(p).length,
    (p) => jumlah(p.bank),
    (p) => jumlah(p.meja.flatMap((g) => g.kartu)),
  ];
  let calon = k.pemain.map((_, i) => i);
  for (const f of ukuran) {
    const maks = Math.max(...calon.map((i) => f(k.pemain[i])));
    calon = calon.filter((i) => f(k.pemain[i]) === maks);
  }
  let j = 0;
  if (calon.length > 1) [j, k.acak] = acakBulat(k.acak, calon.length);
  k.pemenang = calon[j];
  k.fase = 'selesai';
  k.log.push('Dek habis dan tidak ada yang meletakkan kartu selama 3 putaran. Permainan selesai.');
}

/**
 * Susun ulang kartu warna w milik kursi s (7.8). Set lengkap yang masih utuh tidak dibongkar.
 * Kartu lainnya disusun menjadi set lengkap sebanyak mungkin, sisanya satu kelompok.
 * Renovasi (7.9) tetap di set lengkap yang ditempelinya selama set itu utuh. Kalau tidak,
 * pindah ke set lengkap warna itu yang lain, atau ke kelompok yang ada kalau belum ada set.
 */
export function susunWarna(k: Keadaan, s: number, w: Warna): void {
  const p = k.pemain[s];
  const lama = p.meja.filter((g) => g.warna === w);
  if (!lama.length) return;
  const ukuran = INFO_WARNA[w].ukuranSet;
  const tetap = lama.filter((g) => lengkap(g) && g.kartu.length === ukuran);
  const bongkar = lama.filter((g) => !tetap.includes(g));
  const semua = bongkar.flatMap((g) => g.kartu);
  const biasa = semua.filter((id) => !isBebas(id));
  const bebas = semua.filter(isBebas);
  const jumlahSet = Math.min(Math.floor(semua.length / ukuran), biasa.length);
  const isi: string[][] = [];
  for (let i = 0; i < jumlahSet; i++) isi.push([biasa.shift()!]);
  const sisa = [...biasa, ...bebas];
  for (const a of isi) while (a.length < ukuran) a.push(sisa.shift()!);
  if (sisa.length) isi.push(sisa);
  const nomor = bongkar.map((g) => g.id);
  const baru: Kelompok[] = isi.map((kartu, i) => ({ id: nomor[i] ?? k.nomorKelompok++, warna: w, kartu, renovasi: null }));
  const hasil = [...tetap, ...baru];
  const reno = lama.map((g) => g.renovasi).filter((r): r is string => r !== null);
  const pemegang = tetap.find((g) => g.renovasi) ?? null;
  const r = pemegang?.renovasi ?? reno[0] ?? null;
  for (const g of tetap) g.renovasi = null;
  if (r) (pemegang ?? hasil.find(lengkap) ?? hasil[0]).renovasi = r;
  // Satu Renovasi per warna (7.9). Tidak seharusnya terjadi, tetapi kartu tidak boleh hilang.
  p.bank.push(...reno.filter((x) => x !== r));
  const sebelum = p.meja.slice(0, p.meja.indexOf(lama[0])).filter((g) => g.warna !== w).length;
  const lain = p.meja.filter((g) => g.warna !== w);
  lain.splice(sebelum, 0, ...hasil);
  p.meja = lain;
}

/** Taruh satu properti dengan warna tertentu di meja pemain. */
export function taruhProperti(k: Keadaan, s: number, id: string, warna: Warna): void {
  taruhKelompok(k, s, warna, [id], null);
}

/**
 * Taruh kartu properti (dan Renovasi yang ikut) di meja kursi s, lalu susun ulang warnanya.
 * Kalau penerima sudah punya Renovasi di warna itu, yang baru datang masuk banknya (7.9).
 */
export function taruhKelompok(k: Keadaan, s: number, warna: Warna, isi: string[], renovasi: string | null): void {
  const p = k.pemain[s];
  let reno = renovasi;
  if (reno && p.meja.some((g) => g.warna === warna && g.renovasi)) {
    p.bank.push(reno);
    reno = null;
  }
  p.meja.push({ id: k.nomorKelompok++, warna, kartu: [...isi], renovasi: reno });
  susunWarna(k, s, warna);
}

/** Cari kelompok berisi kartu tertentu. */
export function cariKartu(p: Pemain, id: string): Kelompok | undefined {
  return p.meja.find((g) => g.kartu.includes(id));
}

export interface Lepas {
  id: string;
  warna: Warna;
  /** Renovasi yang ikut, kalau kartu ini yang terakhir di kelompoknya. */
  renovasi: string | null;
}

/**
 * Lepas beberapa properti dari meja sekaligus. Renovasi ikut kartu terakhir yang
 * mengosongkan kelompoknya (7.9). Warna yang berubah disusun ulang sekali, sesudah semua dilepas.
 */
export function lepasProperti(k: Keadaan, s: number, ids: string[]): Lepas[] {
  const p = k.pemain[s];
  const hasil: Lepas[] = [];
  const warna = new Set<Warna>();
  for (const id of ids) {
    const g = cariKartu(p, id);
    if (!g) throw new Error(`Properti ${id} tidak ada di meja.`);
    g.kartu = g.kartu.filter((x) => x !== id);
    let renovasi: string | null = null;
    if (g.kartu.length === 0) {
      renovasi = g.renovasi;
      p.meja = p.meja.filter((x) => x !== g);
    }
    hasil.push({ id, warna: g.warna, renovasi });
    warna.add(g.warna);
  }
  for (const w of warna) susunWarna(k, s, w);
  return hasil;
}

export function lepasSatu(k: Keadaan, s: number, id: string): Lepas {
  return lepasProperti(k, s, [id])[0];
}

/** Lepas satu kelompok utuh beserta Renovasinya. */
export function lepasKelompok(k: Keadaan, s: number, idKelompok: number): Kelompok {
  const p = k.pemain[s];
  const g = p.meja.find((x) => x.id === idKelompok);
  if (!g) throw new Error(`Kelompok ${idKelompok} tidak ada.`);
  p.meja = p.meja.filter((x) => x !== g);
  susunWarna(k, s, g.warna);
  return g;
}
