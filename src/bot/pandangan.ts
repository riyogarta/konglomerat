// pandangan(keadaan, kursi): semua yang boleh dilihat satu kursi (kartu-dan-aturan.md 7.4, 7.10, 7.13, 8).
// Bot hanya memakai ini dan daftar langkah sah. Server nanti memakai fungsi yang sama
// untuk data yang dikirim ke tampilan pemain.
//
// Yang disembunyikan: isi tangan pemain lain (hanya jumlahnya), isi dan urutan dek
// (hanya jumlahnya), keadaan pengacak, simpanan keadaan untuk PK, siapa yang sedang
// ditanya (kecuali dirinya sendiri), dan tahap rantai Tidak! yang bisa membocorkan
// bahwa seseorang sedang ditanya.
//
// Isi tumpukan buangan terbuka untuk semua pemain (keputusan pemilik gim 1 Januari 2027).

import type { AksiBerjalan, Fase, Kelompok, Keadaan, Kotak, Opsi, SuratUtang, Tanya } from '../aturan/keadaan.js';
import { kursiDitanya } from '../aturan/keadaan.js';

export interface PandanganPemain {
  nama: string;
  /** Isi tangan. Hanya terisi untuk kursi sendiri; untuk lawan selalu kosong. */
  tangan: string[];
  jumlahTangan: number;
  bank: string[];
  meja: Kelompok[];
  penjara: number;
}

export type PandanganAksi = Omit<AksiBerjalan, 'tahap' | 'kotak'>;

export interface PandanganRiwayat {
  nomor: number;
  pelaku: number;
  kartu: string;
  lunasan: boolean;
}

export interface Pandangan {
  kursi: number;
  opsi: Opsi;
  pemain: PandanganPemain[];
  jumlahDek: number;
  jumlahBuangan: number;
  /** Isi tumpukan buangan, yang paling atas di akhir. Terbuka untuk semua pemain. */
  buangan: string[];
  keluar: string[];
  transit: string[];
  giliran: number;
  fase: Fase;
  diletakkan: number;
  surat: SuratUtang[];
  inflasi: number;
  batasPK: number;
  pemenang: number | null;
  aksi: PandanganAksi | null;
  /** PK yang sedang berjalan, tanpa daftar siapa yang ditanya. */
  pk: { pemakai: number; nomor: number; kartu: string[] } | null;
  /** Pertanyaan untuk kursi ini saja. Pertanyaan untuk pemain lain tidak terlihat. */
  tanya: Tanya | null;
  /** Kartu aksi dan sewa yang sudah dimainkan (tanpa simpanan keadaannya). */
  riwayat: PandanganRiwayat[];
  log: string[];
  /** Kotak pemberitahuan untuk kursi ini saja (hartanya diambil), yang belum di-OK. */
  kotak?: Kotak[];
  /** Kursi yang sedang ditunggu menekan OK di kotak pemberitahuannya. Isi kotak orang lain tidak dikirim. */
  ditungguKotak?: number[];
}

export function pandangan(k: Keadaan, kursi: number): Pandangan {
  const salinKelompok = (g: Kelompok): Kelompok => ({ ...g, kartu: [...g.kartu] });
  let aksi: PandanganAksi | null = null;
  if (k.aksi) {
    const { tahap: _t, kotak: _k, ...sisa } = k.aksi;
    aksi = structuredClone(sisa);
  }
  return {
    kursi,
    opsi: { ...k.opsi },
    pemain: k.pemain.map((p, i) => ({
      nama: p.nama,
      tangan: i === kursi ? [...p.tangan] : [],
      jumlahTangan: p.tangan.length,
      bank: [...p.bank],
      meja: p.meja.map(salinKelompok),
      penjara: p.penjara,
    })),
    jumlahDek: k.dek.length,
    jumlahBuangan: k.buangan.length,
    buangan: [...k.buangan],
    keluar: [...k.keluar],
    transit: [...k.transit],
    giliran: k.giliran,
    fase: k.fase,
    diletakkan: k.diletakkan,
    surat: k.surat.map((u) => ({ ...u })),
    inflasi: k.inflasi,
    batasPK: k.batasPK,
    pemenang: k.pemenang,
    aksi,
    pk: k.pk ? { pemakai: k.pk.pemakai, nomor: k.pk.nomor, kartu: [...k.pk.kartu] } : null,
    tanya: k.tanya && kursiDitanya(k).includes(kursi) ? { ...k.tanya } : null,
    riwayat: k.riwayat.map((r) => ({ nomor: r.nomor, pelaku: r.pelaku, kartu: r.kartu, lunasan: r.lunasan })),
    log: [...k.log],
    kotak: (k.kotak ?? []).filter((x) => x.kursi === kursi).map((x) => ({ ...x })),
    ditungguKotak: [...new Set((k.kotak ?? []).map((x) => x.kursi))],
  };
}
