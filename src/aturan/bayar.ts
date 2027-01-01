// Membayar tagihan (kartu-dan-aturan.md 7.5 dan 7.9).

import { kartu, nilaiKartu } from './kartu.js';
import type { Keadaan } from './keadaan.js';
import { lengkap, lepasProperti, taruhKelompok } from './meja.js';

export type JenisAset = 'bank' | 'properti' | 'renovasi';
export interface Aset {
  id: string;
  jenis: JenisAset;
  nilai: number;
}

/** Renovasi yang terpasang dihitung 3 Keping saat dipakai membayar (7.9). */
export const NILAI_RENOVASI = 3;

/** Semua kartu yang boleh dipakai membayar: bank, properti di meja (kecuali Properti Bebas), Renovasi terpasang. */
export function asetBayar(k: Keadaan, s: number): Aset[] {
  const p = k.pemain[s];
  const a: Aset[] = p.bank.map((id) => ({ id, jenis: 'bank' as const, nilai: nilaiKartu(id) }));
  for (const g of p.meja) {
    for (const id of g.kartu) if (kartu(id).jenis !== 'bebas') a.push({ id, jenis: 'properti', nilai: nilaiKartu(id) });
    if (g.renovasi) a.push({ id: g.renovasi, jenis: 'renovasi', nilai: NILAI_RENOVASI });
  }
  return a;
}

export function totalAset(k: Keadaan, s: number): number {
  return asetBayar(k, s).reduce((a, b) => a + b.nilai, 0);
}

/**
 * Nilai sebuah pilihan. Renovasi yang ikut pindah karena seluruh kartu kelompoknya
 * dibayarkan ikut dihitung 3 Keping (7.9).
 */
export function nilaiPilihan(k: Keadaan, s: number, pilihan: string[]): number {
  const aset = new Map(asetBayar(k, s).map((a) => [a.id, a]));
  let total = 0;
  const dipilih = new Set(pilihan);
  for (const id of dipilih) total += aset.get(id)?.nilai ?? 0;
  for (const g of k.pemain[s].meja)
    if (g.renovasi && !dipilih.has(g.renovasi) && g.kartu.every((id) => dipilih.has(id))) total += NILAI_RENOVASI;
  return total;
}

/**
 * Rincian pembayaran untuk catatan (Revisi 2 nomor 17): nama properti yang dibayarkan, Renovasi,
 * lalu jumlah Keping dari bank, misalnya "Jam Gadang dan 2 Keping". Dihitung sebelum kartu pindah.
 */
export function rincianBayar(k: Keadaan, s: number, pilihan: string[]): string {
  const p = k.pemain[s];
  const dipilih = new Set(pilihan);
  const bagian: string[] = [];
  let reno = 0;
  for (const g of p.meja) {
    for (const id of g.kartu) if (dipilih.has(id)) bagian.push(kartu(id).nama);
    // Renovasi ikut kalau dipilih langsung atau seluruh kartu kelompoknya dibayarkan (7.9).
    if (g.renovasi && (dipilih.has(g.renovasi) || g.kartu.every((id) => dipilih.has(id)))) reno++;
  }
  if (reno) bagian.push(reno > 1 ? `${reno} Renovasi` : 'Renovasi');
  const bank = p.bank.filter((id) => dipilih.has(id)).reduce((a, id) => a + nilaiKartu(id), 0);
  if (bank > 0) bagian.push(`${bank} Keping`);
  return bagian.length > 1 ? `${bagian.slice(0, -1).join(', ')} dan ${bagian[bagian.length - 1]}` : bagian[0] ?? '';
}

/** null kalau pilihan sah, atau alasan penolakan. */
export function cekPilihanBayar(k: Keadaan, s: number, tagihan: number, pilihan: string[]): string | null {
  const aset = asetBayar(k, s);
  const ada = new Set(aset.map((a) => a.id));
  if (new Set(pilihan).size !== pilihan.length) return 'Ada kartu yang dipilih dua kali.';
  for (const id of pilihan) {
    if (!ada.has(id)) {
      if (kartu(id).jenis === 'bebas') return 'Properti Bebas tidak bisa dipakai membayar.';
      return 'Bayar hanya dengan kartu di bank dan properti di meja.';
    }
  }
  if (nilaiPilihan(k, s, pilihan) >= tagihan) return null;
  if (pilihan.length === aset.length) return null; // Semua diserahkan, sisanya menjadi Surat Utang.
  return `Pembayaranmu kurang. Tagihannya ${tagihan} Keping.`;
}

/**
 * Pindahkan pembayaran dari `dari` ke `ke`. Kalau semua yang bisa dibayarkan tidak cukup,
 * pembayar menerbitkan satu Surat Utang (kalau masih punya). Mengembalikan true kalau
 * Surat Utang diterbitkan.
 */
export function lakukanBayar(k: Keadaan, dari: number, ke: number, tagihan: number, pilihan: string[]): boolean {
  const kurang = nilaiPilihan(k, dari, pilihan) < tagihan;
  const p = k.pemain[dari];
  const q = k.pemain[ke];
  // Renovasi yang dipilih langsung: dilepas dari kelompoknya, masuk bank penerima.
  for (const g of p.meja)
    if (g.renovasi && pilihan.includes(g.renovasi)) {
      q.bank.push(g.renovasi);
      g.renovasi = null;
    }
  for (const id of pilihan) {
    const i = p.bank.indexOf(id);
    if (i >= 0) {
      p.bank.splice(i, 1);
      q.bank.push(id);
    }
  }
  const prop = pilihan.filter((id) => p.meja.some((g) => g.kartu.includes(id)));
  for (const r of lepasProperti(k, dari, prop)) taruhKelompok(k, ke, r.warna, [r.id], r.renovasi);
  if (!kurang) return false;
  const surat = k.surat.find((x) => x.pemilik === dari && x.pemegang === null);
  if (!surat) return false; // Ketiga Surat Utang sudah dipegang lawan: sisa tagihan hangus.
  surat.pemegang = ke;
  return true;
}

/** Subset dengan jumlah terkecil yang >= target, dengan kartu sesedikit mungkin. */
function pilihMinimal(items: Aset[], target: number): Aset[] | null {
  if (target <= 0) return [];
  const total = items.reduce((a, b) => a + b.nilai, 0);
  if (total < target) return null;
  const dari: (number[] | null)[] = new Array(total + 1).fill(null);
  dari[0] = [];
  items.forEach((it, i) => {
    if (it.nilai <= 0) return;
    for (let s = total - it.nilai; s >= 0; s--) {
      const a = dari[s];
      const b = dari[s + it.nilai];
      if (a && (!b || a.length + 1 < b.length)) dari[s + it.nilai] = [...a, i];
    }
  });
  for (let s = target; s <= total; s++) if (dari[s]) return dari[s]!.map((i) => items[i]);
  return null;
}

/**
 * Pilihan pembayaran dari server (Batas Waktu habis, juga dipakai bot sederhana):
 * bank dulu dengan kelebihan sekecil mungkin, lalu properti di luar set lengkap,
 * lalu Renovasi, terakhir properti dari set lengkap (8, Opsi permainan).
 * Sesudah itu kartu yang tidak diperlukan dilepas lagi: properti dulu (dari set lengkap,
 * lalu yang lepas), lalu Renovasi, terakhir bank. Hasilnya tidak memuat kartu yang bisa
 * dilepas tanpa membuat pembayaran kurang.
 */
export function pilihanOtomatis(k: Keadaan, s: number, tagihan: number): string[] {
  const kasar = pilihanBerlapis(k, s, tagihan);
  if (nilaiPilihan(k, s, kasar) < tagihan) return kasar; // Semua diserahkan.
  const aset = new Map(asetBayar(k, s).map((a) => [a.id, a]));
  const diSet = new Set(k.pemain[s].meja.filter(lengkap).flatMap((g) => g.kartu));
  const urutLepas = (id: string): number => {
    const a = aset.get(id)!;
    if (a.jenis === 'properti') return diSet.has(id) ? 0 : 1;
    return a.jenis === 'renovasi' ? 2 : 3;
  };
  let hasil = [...kasar];
  const pangkas = () => {
    const calon = [...hasil].sort((a, b) => urutLepas(a) - urutLepas(b) || aset.get(b)!.nilai - aset.get(a)!.nilai);
    for (const id of calon) {
      const tanpa = hasil.filter((x) => x !== id);
      if (nilaiPilihan(k, s, tanpa) >= tagihan) hasil = tanpa;
    }
  };
  pangkas();
  // Bank dipilih ulang untuk kekurangan yang tersisa, dengan kelebihan sekecil mungkin.
  const bukanBank = hasil.filter((id) => aset.get(id)!.jenis !== 'bank');
  const bank = [...aset.values()].filter((a) => a.jenis === 'bank');
  const m = pilihMinimal(bank, tagihan - nilaiPilihan(k, s, bukanBank));
  if (m) {
    hasil = [...m.map((a) => a.id), ...bukanBank];
    pangkas();
  }
  return hasil;
}

function pilihanBerlapis(k: Keadaan, s: number, tagihan: number): string[] {
  const aset = asetBayar(k, s);
  const p = k.pemain[s];
  const diSet = new Set(p.meja.filter(lengkap).flatMap((g) => g.kartu));
  const lapisan: Aset[][] = [
    aset.filter((a) => a.jenis === 'bank'),
    aset.filter((a) => a.jenis === 'properti' && !diSet.has(a.id)),
    aset.filter((a) => a.jenis === 'renovasi'),
    aset.filter((a) => a.jenis === 'properti' && diSet.has(a.id)),
  ];
  const hasil: string[] = [];
  let sisa = tagihan;
  for (const l of lapisan) {
    if (sisa <= 0) break;
    const m = pilihMinimal(l, sisa);
    const ambil = m ?? l;
    hasil.push(...ambil.map((a) => a.id));
    sisa -= ambil.reduce((a, b) => a + b.nilai, 0);
  }
  return hasil;
}
