// Bot menahan kartu aksi dan sewa di tangan. Menyimpannya di bank hanya kalau tangan lebih dari 7,
// dan saat harus melepas kartu, yang dilepas kartu yang paling tidak berguna.

import { describe, expect, it } from 'vitest';
import { bank, jalan, siapkan, tangan } from './bantu.js';
import { langkahSah } from '../src/aturan/sah.js';
import { pandangan } from '../src/bot/pandangan.js';
import { pilihLangkah } from '../src/bot/otak.js';
import type { Keadaan } from '../src/aturan/keadaan.js';

const pilih = (k: Keadaan, s = 0, b = 1) => pilihLangkah(pandangan(k, s), langkahSah(k, s), b)[0];

// s03 Tagih Sewa Merah/Kuning, a01 Akuisisi Paksa, a07 dan a08 Akuisisi Properti, a10 Sita Aset,
// a12 Rampok, a15 Kena Pajak, a38 Tidak!, a31 Cangkul, u01 uang.
const PENUH = ['s03', 'a01', 'a07', 'a08', 'a10', 'a12', 'a15', 'a38'];

describe('bot menahan kartu aksi', () => {
  it('tangan belum penuh: kartu aksi tanpa sasaran ditahan, bot selesai', () => {
    for (let b = 1; b <= 20; b++) {
      const k = siapkan(3);
      tangan(k, 0, ['a10', 'a07', 's03']);
      expect(pilih(k, 0, b)).toEqual({ jenis: 'selesai' });
    }
  });

  it('uang tetap disimpan di bank', () => {
    const k = siapkan(3);
    tangan(k, 0, ['a10', 'u01']);
    expect(pilih(k)).toEqual({ jenis: 'bank', kartu: 'u01' });
  });

  it('tangan 8: yang disimpan kartu paling tidak berguna, lalu berhenti di 7', () => {
    let k = siapkan(3);
    tangan(k, 0, PENUH);
    const l = pilih(k);
    expect(l).toEqual({ jenis: 'bank', kartu: 's03' });
    k = jalan(k, 0, l);
    expect(pilih(k)).toEqual({ jenis: 'selesai' });
  });

  it('tangan 8 dengan uang: uang yang disimpan, kartu aksi tetap di tangan', () => {
    const k = siapkan(3);
    tangan(k, 0, [...PENUH.slice(1), 'u01']);
    expect(pilih(k)).toEqual({ jenis: 'bank', kartu: 'u01' });
  });

  it('tidak bisa meletakkan lagi: yang dibuang sewa tanpa warna dan kartu kembar, Tidak! tetap', () => {
    let k = siapkan(3);
    tangan(k, 0, [...PENUH, 'a31']);
    k.diletakkan = 3;
    k = jalan(k, 0, pilih(k));
    expect(k.fase).toBe('buang');
    const l = pilih(k);
    expect(l.jenis).toBe('buang');
    const buang = (l as { kartu: string[] }).kartu.sort();
    expect(buang).toContain('s03');
    expect(buang).not.toContain('a38');
  });

  it('Cangkul tidak dimainkan kalau tangan sudah penuh', () => {
    const k = siapkan(3);
    bank(k, 1, ['u17']);
    tangan(k, 0, ['a31', 'a01', 'a10', 'a15', 'a38', 'a12', 'a07']);
    const l = pilih(k);
    expect(l.jenis === 'main' && l.kartu === 'a31').toBe(false);
  });
});
