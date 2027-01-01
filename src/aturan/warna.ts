// Kelompok warna properti (kartu-dan-aturan.md bagian 3).

export const WARNA = [
  'cokelat',
  'biru_muda',
  'merah_muda',
  'jingga',
  'merah',
  'kuning',
  'hijau',
  'biru_tua',
  'bandara',
  'layanan',
] as const;

export type Warna = (typeof WARNA)[number];

export interface InfoWarna {
  nama: string;
  ukuranSet: number;
  /** Nilai bayar satu kartu properti biasa warna ini. */
  nilai: number;
  /** Sewa menurut jumlah kartu: indeks 0 = 1 kartu. */
  sewa: number[];
}

export const INFO_WARNA: Record<Warna, InfoWarna> = {
  cokelat: { nama: 'Cokelat', ukuranSet: 2, nilai: 1, sewa: [1, 2] },
  biru_muda: { nama: 'Biru muda', ukuranSet: 3, nilai: 1, sewa: [1, 2, 3] },
  merah_muda: { nama: 'Merah muda', ukuranSet: 3, nilai: 2, sewa: [1, 2, 4] },
  jingga: { nama: 'Jingga', ukuranSet: 3, nilai: 2, sewa: [1, 3, 5] },
  merah: { nama: 'Merah', ukuranSet: 3, nilai: 3, sewa: [2, 3, 6] },
  kuning: { nama: 'Kuning', ukuranSet: 3, nilai: 3, sewa: [2, 4, 6] },
  hijau: { nama: 'Hijau', ukuranSet: 3, nilai: 4, sewa: [2, 4, 7] },
  biru_tua: { nama: 'Biru tua', ukuranSet: 2, nilai: 4, sewa: [3, 8] },
  bandara: { nama: 'Bandara', ukuranSet: 4, nilai: 2, sewa: [1, 2, 3, 4] },
  layanan: { nama: 'Layanan', ukuranSet: 2, nilai: 2, sewa: [1, 2] },
};

/** Sewa dasar untuk sejumlah kartu dalam satu kelompok, tanpa Renovasi. */
export function sewaDasar(w: Warna, jumlahKartu: number): number {
  if (jumlahKartu <= 0) return 0;
  const s = INFO_WARNA[w].sewa;
  return s[Math.min(jumlahKartu, s.length) - 1];
}
