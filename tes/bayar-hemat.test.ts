// Usulan pembayaran tidak boros (bug 2): urutan bank, properti di luar set lengkap, Renovasi,
// properti dari set lengkap; lalu kartu yang tidak diperlukan dilepas, properti dulu, baru bank.
// Tidak boleh ada kartu terpilih yang bisa dilepas sementara tagihan tetap tertutup.

import { describe, expect, it } from 'vitest';
import { bank, jalan, meja, siapkan, tangan } from './bantu.js';
import { asetBayar, nilaiPilihan, pilihanOtomatis } from '../src/aturan/bayar.js';
import { acak } from '../src/aturan/acak.js';
import { pandangan } from '../src/bot/pandangan.js';
import { langkahSah } from '../src/aturan/sah.js';
import { pilihLangkah } from '../src/bot/otak.js';
import type { Keadaan } from '../src/aturan/keadaan.js';

/** Kartu terpilih yang bisa dilepas tanpa membuat pembayaran kurang. */
function bisaDilepas(k: Keadaan, s: number, tagihan: number, pilihan: string[]): string[] {
  if (nilaiPilihan(k, s, pilihan) < tagihan) return [];
  return pilihan.filter((id) => nilaiPilihan(k, s, pilihan.filter((x) => x !== id)) >= tagihan);
}

describe('usulan pembayaran', () => {
  it('tagihan 6, bank 3, 1, 1, properti 2: membayar pas 6', () => {
    const k = siapkan(2);
    bank(k, 0, ['u09', 'u01', 'u02']);
    meja(k, 0, 'merah_muda', ['p06']);
    const p = pilihanOtomatis(k, 0, 6);
    expect(nilaiPilihan(k, 0, p)).toBe(6);
    expect(p).toContain('u09');
    expect(p).toContain('p06');
    expect(bisaDilepas(k, 0, 6, p)).toEqual([]);
  });

  it('tagihan 6, bank 1, Renovasi 3, properti 2 dan 2: membayar pas 6', () => {
    const k = siapkan(2);
    bank(k, 0, ['u01']);
    meja(k, 0, 'merah_muda', ['p06', 'p07'], 'a28');
    const p = pilihanOtomatis(k, 0, 6);
    expect(nilaiPilihan(k, 0, p)).toBe(6);
    expect(p).toContain('u01');
    expect(p).toContain('a28');
    expect(p.filter((id) => id === 'p06' || id === 'p07')).toHaveLength(1);
    expect(bisaDilepas(k, 0, 6, p)).toEqual([]);
  });

  it('bank cukup: properti tidak ikut', () => {
    const k = siapkan(2);
    bank(k, 0, ['u15', 'u01']);
    meja(k, 0, 'merah', ['p12']);
    expect(pilihanOtomatis(k, 0, 5)).toEqual(['u15']);
  });

  it('properti dari set lengkap dipakai paling akhir', () => {
    const k = siapkan(2);
    bank(k, 0, ['u01']);
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    meja(k, 0, 'merah', ['p12']);
    const p = pilihanOtomatis(k, 0, 4);
    expect(p).toContain('p12');
    expect(p).not.toContain('p01');
    expect(p).not.toContain('p02');
  });

  /** Harta acak untuk kursi s. */
  function hartaAcak(benih: number): Keadaan {
    const k = siapkan(2);
    let b = benih;
    const ambil = (daftar: string[], n: number) => {
      const hasil: string[] = [];
      for (let i = 0; i < n; i++) {
        const [x, b2] = acak(b);
        b = b2;
        const id = daftar[Math.floor(x * daftar.length)];
        if (!hasil.includes(id)) hasil.push(id);
      }
      return hasil;
    };
    bank(k, 0, ambil(['u01', 'u02', 'u05', 'u06', 'u09', 'u12', 'u15', 'u17', 'a01', 'a19'], 4));
    const merah = ambil(['p12', 'p13', 'p14'], 3);
    if (merah.length) meja(k, 0, 'merah', merah, merah.length === 3 ? 'a28' : null);
    const hijau = ambil(['p18', 'p19'], 2);
    if (hijau.length) meja(k, 0, 'hijau', hijau);
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    return k;
  }

  it('harta acak: usulan otomatis tidak pernah memuat kartu yang bisa dilepas', () => {
    for (let benih = 1; benih <= 400; benih++) {
      const k = hartaAcak(benih);
      const total = asetBayar(k, 0).reduce((a, b) => a + b.nilai, 0);
      for (let tagihan = 1; tagihan <= total + 2; tagihan++) {
        const p = pilihanOtomatis(k, 0, tagihan);
        expect(bisaDilepas(k, 0, tagihan, p), `benih ${benih}, tagihan ${tagihan}: ${p.join(',')}`).toEqual([]);
        if (tagihan <= total) expect(nilaiPilihan(k, 0, p)).toBeGreaterThanOrEqual(tagihan);
      }
    }
  });

  it('bot membayar Palak tanpa kartu yang bisa dilepas', () => {
    for (let benih = 1; benih <= 150; benih++) {
      const k0 = hartaAcak(benih);
      // Kursi 0 ditagih Palak 10 oleh kursi 1.
      k0.giliran = 1;
      tangan(k0, 1, ['a20']);
      const k = jalan(k0, 1, { jenis: 'main', kartu: 'a20', sasaran: 0 });
      if (k.tanya?.jenis !== 'bayar') continue;
      const [l] = pilihLangkah(pandangan(k, 0), langkahSah(k, 0), benih);
      if (l.jenis !== 'bayar') continue;
      expect(bisaDilepas(k, 0, 10, l.kartu), `benih ${benih}: ${l.kartu.join(',')}`).toEqual([]);
    }
  });
});
