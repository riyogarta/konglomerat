// Revisi 2 bot: pelunasan Surat Utang dengan kartu yang paling tidak berguna bagi penerima (no. 6),
// dan pembagian Sita Aset / Kena Pajak yang disebar ke pemain tertinggal (no. 7).

import { describe, expect, it } from 'vitest';
import { bank, jalan, meja, siapkan, tangan, utang } from './bantu.js';
import { langkahSah } from '../src/aturan/sah.js';
import { pandangan } from '../src/bot/pandangan.js';
import { pilihLangkah } from '../src/bot/otak.js';
import { terapkan } from '../src/aturan/terapkan.js';
import type { Keadaan } from '../src/aturan/keadaan.js';
import type { Langkah } from '../src/aturan/langkah.js';

// u01 1 Keping, u05 2 Keping, u12 4 Keping, u16 5 Keping, u18 15 Keping, s01 Tagih Sewa cokelat/biru muda,
// a19 Palak, a31 Cangkul, a10 Sita Aset, a15 Kena Pajak.
const pilih = (k: Keadaan, s: number, b = 1): Langkah => pilihLangkah(pandangan(k, s), langkahSah(k, s), b)[0];

/** Kursi 1 wajib melunasi Surat Utang kepada kursi 0. */
function tebus(kartuTangan: string[]): Keadaan {
  let k = siapkan(3);
  utang(k, 1, 0);
  tangan(k, 1, kartuTangan);
  k = jalan(k, 0, { jenis: 'selesai' });
  expect(k.fase).toBe('lunasi');
  // Kartu tarikan awal giliran dikembalikan ke dek supaya isi tangan persis.
  const p = k.pemain[1];
  k.dek.push(...p.tangan.filter((id) => !kartuTangan.includes(id)));
  p.tangan = [...kartuTangan];
  return k;
}

describe('no. 6 menebus Surat Utang', () => {
  it('memakai uang kecil, bukan sewa warna milik penerima atau Palak', () => {
    for (let b = 1; b <= 20; b++) {
      const k = tebus(['s01', 'a19', 'u01', 'u12']);
      meja(k, 0, 'cokelat', ['p01']);
      expect(pilih(k, 1, b)).toEqual({ jenis: 'lunasi', kartu: 'u01', penerima: 0 });
    }
  });

  it('tanpa uang: tetap menghindari sewa warna milik penerima dan Palak', () => {
    for (let b = 1; b <= 20; b++) {
      const k = tebus(['s01', 'a19', 'a31']);
      meja(k, 0, 'cokelat', ['p01']);
      expect(pilih(k, 1, b)).toMatchObject({ jenis: 'lunasi', kartu: 'a31' });
    }
  });

  it('tidak menyerahkan properti yang melengkapi set penerima kalau ada pilihan lain', () => {
    for (let b = 1; b <= 20; b++) {
      const k = tebus(['p02', 'p12']);
      meja(k, 0, 'cokelat', ['p01']);
      expect(pilih(k, 1, b)).toMatchObject({ jenis: 'lunasi', kartu: 'p12' });
    }
  });
});

/** Kursi 0 memainkan kartu a pada kursi 1, lalu kursi 1 diminta membagi. */
function kenaBagi(k: Keadaan, a: string): Keadaan {
  tangan(k, 0, [a]);
  const h = jalan(k, 0, { jenis: 'main', kartu: a, sasaran: 1 });
  expect(h.tanya).toMatchObject({ kursi: 1, jenis: 'bagi' });
  return h;
}

describe('no. 7 membagi Sita Aset dan Kena Pajak', () => {
  it('Sita Aset dengan 4+ properti dan 3 lawan: dibagikan ke lebih dari satu pemain, langkahnya sah', () => {
    for (let b = 1; b <= 10; b++) {
      let k = siapkan(4);
      meja(k, 1, 'merah', ['p12', 'p13', 'p14']);
      meja(k, 1, 'hijau', ['p18', 'p19']);
      meja(k, 1, 'jingga', ['p09']);
      k = kenaBagi(k, 'a10');
      const l = pilih(k, 1, b);
      expect(l.jenis).toBe('bagi');
      if (l.jenis !== 'bagi') return;
      expect(new Set(Object.values(l.ke)).size).toBeGreaterThan(1);
      expect(Object.keys(l.ke)).toHaveLength(5);
      expect(terapkan(k, 1, l).ok).toBe(true);
    }
  });

  it('properti yang melengkapi set lawan dengan dua set lengkap tidak diberikan ke lawan itu', () => {
    let k = siapkan(4);
    meja(k, 2, 'cokelat', ['p01', 'p02']);
    meja(k, 2, 'biru_tua', ['p21', 'p22']);
    meja(k, 2, 'merah', ['p12', 'p13']);
    meja(k, 1, 'merah', ['p14']);
    meja(k, 1, 'hijau', ['p18', 'p19']);
    meja(k, 1, 'jingga', ['p09', 'p10']);
    k = kenaBagi(k, 'a10');
    const l = pilih(k, 1);
    expect(l.jenis).toBe('bagi');
    if (l.jenis !== 'bagi') return;
    expect(l.simpan).not.toBe('p14');
    expect(l.ke.p14).not.toBe(2);
    expect(l.ke.p14).toBeDefined();
    const h = terapkan(k, 1, l);
    expect(h.ok).toBe(true);
    if (h.ok) expect(h.keadaan.pemenang).toBe(null);
  });

  it('Kena Pajak: menyimpan uang terbesar dan menyebar sisanya', () => {
    let k = siapkan(4);
    bank(k, 1, ['u01', 'u05', 'u12', 'u16', 'u18']);
    k = kenaBagi(k, 'a15');
    const l = pilih(k, 1);
    expect(l).toMatchObject({ jenis: 'bagi', simpan: 'u18' });
    if (l.jenis !== 'bagi') return;
    expect(new Set(Object.values(l.ke)).size).toBeGreaterThan(1);
    expect(terapkan(k, 1, l).ok).toBe(true);
  });
});
