// Bot tidak memainkan kartu aksi yang pasti terbuang tanpa hasil karena tidak ada sasaran.
// Manusia tetap boleh memainkannya (kesalahan pemain); ini hanya aturan untuk bot.

import { describe, expect, it } from 'vitest';
import { bank, meja, siapkan, tangan } from './bantu.js';
import { langkahSah } from '../src/aturan/sah.js';
import { pandangan } from '../src/bot/pandangan.js';
import { pilihLangkah } from '../src/bot/otak.js';

// a07 Akuisisi Properti, a12 Rampok, a10 Sita Aset, a15 Kena Pajak, Inflasi dicari dari dek tambahan.
const KARTU: [string, string][] = [
  ['Akuisisi Properti', 'a07'],
  ['Rampok', 'a12'],
  ['Sita Aset', 'a10'],
  ['Kena Pajak', 'a15'],
];

function pilih(k: ReturnType<typeof siapkan>, benih: number) {
  return pilihLangkah(pandangan(k, 0), langkahSah(k, 0), benih)[0];
}

describe('bot tidak membuang kartu aksi tanpa sasaran', () => {
  for (const [nama, id] of KARTU) {
    it(`${nama}: lawan kosong, bot tidak memainkannya`, () => {
      for (let b = 1; b <= 20; b++) {
        const k = siapkan(3, { kartuTambahan: true });
        tangan(k, 0, [id]);
        const l = pilih(k, b);
        expect(l.jenis === 'main' && l.kartu === id).toBe(false);
      }
    });
  }

  it('Inflasi: lawan kosong, bot tidak memainkannya', () => {
    for (let b = 1; b <= 20; b++) {
      const k = siapkan(3, { kartuTambahan: true });
      const inf = k.dek.find((x) => langkahInflasi(x));
      tangan(k, 0, [inf!]);
      const l = pilih(k, b);
      expect(l.jenis === 'main').toBe(false);
    }
  });

  it('Akuisisi Properti dan Rampok tetap dimainkan kalau ada sasaran', () => {
    let k = siapkan(3, { kartuTambahan: true });
    meja(k, 1, 'hijau', ['p18']);
    tangan(k, 0, ['a07']);
    expect(pilih(k, 1)).toMatchObject({ jenis: 'main', kartu: 'a07' });
    k = siapkan(3, { kartuTambahan: true });
    bank(k, 1, ['u17']);
    tangan(k, 0, ['a12']);
    expect(pilih(k, 1)).toMatchObject({ jenis: 'main', kartu: 'a12' });
  });
});

import { idAksi } from '../src/aturan/kartu.js';
function langkahInflasi(id: string) {
  return idAksi(id) === 'inflation';
}
