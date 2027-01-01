// Mengubah langkah sah menjadi tombol untuk layar. Murni: tanpa DOM, supaya bisa dites.
// Layar tidak pernah membuat langkah sendiri untuk giliran biasa; tombol hanya muncul
// kalau langkahnya ada di daftar langkah sah (kartu-dan-aturan.md 8: layar hanya menawarkan langkah sah).
// Pengecualian: membayar, membagikan, dan membuang punya banyak kombinasi, jadi layar menyusun
// pilihannya sendiri dan server yang memeriksa.

import { kartu } from '../aturan/kartu.js';
import { INFO_WARNA, type Warna } from '../aturan/warna.js';
import { sewaKelompok } from '../aturan/meja.js';
import type { Langkah } from '../aturan/langkah.js';
import type { Pandangan } from '../bot/pandangan.js';

export interface Pilihan {
  label: string;
  langkah: Langkah;
  /** Tombol utama (jingga). */
  utama: boolean;
}

const nw = (w: Warna) => INFO_WARNA[w].nama;
const JENIS_TANGAN: Record<string, string> = { properti: 'properti', uang: 'uang', aksi: 'kartu aksi' };

/** Sewa yang bisa ditagih kursi ini untuk warna w: kelompok dengan sewa tertinggi (7.9). */
export function sewaWarna(v: Pandangan, w: Warna): number {
  const grup = v.pemain[v.kursi].meja.filter((g) => g.warna === w);
  return grup.reduce((m, g) => Math.max(m, sewaKelompok(g)), 0);
}

function namaKelompok(v: Pandangan, pemilik: number, id: number): string {
  const g = v.pemain[pemilik].meja.find((x) => x.id === id);
  return g ? nw(g.warna) : 'kelompok';
}

/** Label satu langkah. Kartu yang dimaksud diketahui dari langkahnya. */
export function labelLangkah(v: Pandangan, l: Langkah): string {
  const nama = (s: number) => v.pemain[s]?.nama ?? '?';
  switch (l.jenis) {
    case 'bank': {
      const c = kartu(l.kartu);
      return `Simpan ke bank, ${c.nilai ?? 0} Keping`;
    }
    case 'properti': {
      const c = kartu(l.kartu);
      return c.jenis === 'properti' ? 'Letakkan di meja' : `Letakkan sebagai ${nw(l.warna)}`;
    }
    case 'gantiWarna':
      return `Ganti warna menjadi ${nw(l.warna)}`;
    case 'renovasi':
      return `Pasang di ${namaKelompok(v, v.kursi, l.kelompok)}`;
    case 'lunasi':
      return `Tebus Surat Utang kepada ${nama(l.penerima)}`;
    case 'pk': {
      const r = v.riwayat.find((x) => x.nomor === l.nomor);
      return r ? `Tinjau ${kartu(r.kartu).nama} dari ${nama(r.pelaku)}` : 'Tinjau aksi ini';
    }
    case 'selesai':
      return 'Selesai';
    case 'tidak':
      return 'Pakai Tidak!';
    case 'balasPK':
      return 'Batalkan dengan Peninjauan Kembali';
    case 'lewat':
      return v.tanya?.jenis === 'balasPK' ? 'Biarkan' : 'Terima saja';
    case 'beri':
      return `Berikan ${kartu(l.kartu).nama}`;
    case 'terima':
      if (l.cara === 'bank') return 'Simpan ke bank';
      if (l.cara === 'properti') {
        const c = kartu(v.tanya?.kartu ?? '');
        return c.jenis === 'properti' ? 'Letakkan di meja' : `Letakkan sebagai ${nw(l.warna!)}`;
      }
      return labelAksi(v, v.tanya?.kartu ?? '', l);
    case 'main':
      return labelAksi(v, l.kartu, l);
    case 'pilih':
    case 'bayar':
    case 'bagi':
    case 'buang':
      return 'Kirim';
  }
}

function labelAksi(v: Pandangan, id: string, p: { sasaran?: number; warna?: Warna; kelompok?: number; jenisTangan?: string }): string {
  const c = kartu(id);
  const nama = (s: number) => v.pemain[s]?.nama ?? '?';
  if (c.jenis === 'sewa' && p.warna) {
    const n = sewaWarna(v, p.warna) * (c.ganda ? 2 : 1);
    return `Tagih ${nw(p.warna)}: ${n} Keping`;
  }
  if (p.kelompok !== undefined && p.sasaran !== undefined)
    return `Ambil set ${namaKelompok(v, p.sasaran, p.kelompok)} milik ${nama(p.sasaran)}`;
  if (p.jenisTangan && p.sasaran !== undefined) return `Cari ${JENIS_TANGAN[p.jenisTangan]} di tangan ${nama(p.sasaran)}`;
  if (p.warna) return `Ambil semua ${nw(p.warna)}`;
  if (p.sasaran !== undefined) return `${c.nama}: ${nama(p.sasaran)}`;
  return 'Pakai kartu ini';
}

/** Kartu yang disentuh sebuah langkah, untuk mengelompokkan tombol per kartu. */
export function kartuLangkah(l: Langkah): string | null {
  return 'kartu' in l && typeof l.kartu === 'string' ? l.kartu : null;
}

/** Urutan tombol dalam satu lembar kartu: yang memakai efek dulu, bank terakhir. */
const URUT: Partial<Record<Langkah['jenis'], number>> = {
  lunasi: 0, pk: 1, properti: 2, gantiWarna: 2, main: 3, renovasi: 3, bank: 9,
};

/** Tombol untuk satu kartu di tangan (atau di meja, untuk Bebas Ganti Warna) pada giliran sendiri. */
export function pilihanKartu(v: Pandangan, sah: Langkah[], id: string): Pilihan[] {
  const milik = sah.filter((l) => kartuLangkah(l) === id && l.jenis !== 'buang' && l.jenis !== 'tidak' && l.jenis !== 'balasPK' && l.jenis !== 'beri');
  milik.sort((a, b) => (URUT[a.jenis] ?? 5) - (URUT[b.jenis] ?? 5));
  const c = kartu(id);
  return milik.map((l) => ({
    label: labelLangkah(v, l),
    langkah: l,
    // Uang: tombol bank yang utama. Kartu lain: tombol bank abu-abu, seperti mockup-meja.html.
    utama: l.jenis !== 'bank' || c.jenis === 'uang',
  }));
}

/** Tombol untuk pertanyaan yang tidak butuh memilih kartu (Tidak!, PK, menerima pelunasan). */
export function pilihanJawab(v: Pandangan, sah: Langkah[]): Pilihan[] {
  const t = v.tanya;
  if (!t) return [];
  const a = sah.filter((l) => ['tidak', 'balasPK', 'lewat', 'terima'].includes(l.jenis));
  // Satu tombol Tidak! cukup walaupun punya beberapa kartu Tidak!.
  const unik: Langkah[] = [];
  for (const l of a) if (!unik.some((x) => x.jenis === l.jenis && (l.jenis === 'tidak' || l.jenis === 'balasPK'))) unik.push(l);
  return unik.map((l) => ({ label: labelLangkah(v, l), langkah: l, utama: l.jenis !== 'lewat' }));
}

/** Kalimat penjelasan pertanyaan yang sedang menunggu kursi ini. */
export function judulTanya(v: Pandangan): string {
  const t = v.tanya;
  if (!t) return '';
  const x = v.aksi;
  const nama = (s: number | null | undefined) => (s === null || s === undefined ? '?' : v.pemain[s]?.nama ?? '?');
  const namaKartu = x ? kartu(x.kartu).nama : '';
  switch (t.jenis) {
    case 'tidak':
      return x ? `${nama(x.pelaku)} memainkan ${namaKartu} kepadamu.` : 'Kartu Tidak! dimainkan.';
    case 'balasPK':
      return v.pk ? `${nama(v.pk.pemakai)} memainkan Peninjauan Kembali.` : 'Peninjauan Kembali dimainkan.';
    case 'bayar': {
      const n = x?.tagihan[String(v.kursi)] ?? 0;
      return `${nama(x?.pelaku)} menagihmu ${n} Keping lewat ${namaKartu}.`;
    }
    case 'pilih':
      return x?.jenis === 'inflation'
        ? `Pilih yang ditarik dari ${nama(x.sasaran[x.i])}.`
        : `Pilih yang kamu ambil dari ${nama(x?.sasaran[x.i])}.`;
    case 'bagi':
      return x?.jenis === 'strip_bank'
        ? `${nama(x.pelaku)} memainkan Kena Pajak. Simpan satu kartu bank, bagikan sisanya.`
        : `${nama(x?.pelaku)} memainkan Sita Aset. Simpan satu properti, bagikan sisanya.`;
    case 'beri':
      return `Ulang Tahun ${nama(x?.pelaku)}. Berikan satu kartu dari bankmu.`;
    case 'terima':
      return `${nama(t.dari)} menebus Surat Utang dengan kartu ini. Mau diapakan?`;
  }
}
