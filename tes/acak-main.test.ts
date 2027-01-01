// Ratusan langkah sah yang dipilih acak: jumlah kartu tetap dan tidak ada kartu ganda.

import { describe, expect, it } from 'vitest';
import { acakBulat } from '../src/aturan/acak.js';
import { semuaKartu, type Keadaan } from '../src/aturan/keadaan.js';
import { idDek } from '../src/aturan/kartu.js';
import { permainanBaru } from '../src/aturan/mulai.js';
import { kursiAktif, langkahSah } from '../src/aturan/sah.js';
import { terapkan } from '../src/aturan/terapkan.js';

function periksaKartu(k: Keadaan, tambahan: boolean): void {
  const semua = semuaKartu(k);
  expect(new Set(semua).size).toBe(semua.length);
  expect(semua.length).toBe(idDek(tambahan).length);
}

function mainAcak(benih: number, pemain: number, tambahan: boolean, langkah: number): Keadaan {
  const nama = ['A', 'B', 'C', 'D', 'E'].slice(0, pemain);
  let k = permainanBaru(nama, { kartuTambahan: tambahan, bebasGantiWarna: benih % 2 === 0 }, benih, 0);
  let r = benih;
  periksaKartu(k, tambahan);
  for (let i = 0; i < langkah && k.fase !== 'selesai'; i++) {
    const s = kursiAktif(k)!;
    const sah = langkahSah(k, s);
    expect(sah.length, `tidak ada langkah sah untuk kursi ${s}`).toBeGreaterThan(0);
    let j: number;
    [j, r] = acakBulat(r, sah.length);
    const h = terapkan(k, s, sah[j]);
    if (!h.ok) throw new Error(h.alasan);
    k = h.keadaan;
    periksaKartu(k, tambahan);
  }
  return k;
}

describe('permainan acak', () => {
  for (const [benih, n, tambahan] of [
    [1, 2, false],
    [2, 3, false],
    [3, 5, false],
    [4, 4, true],
    [5, 5, true],
    [6, 2, true],
  ] as const) {
    it(`benih ${benih}, ${n} pemain, tambahan ${tambahan}`, () => {
      mainAcak(benih, n, tambahan, 400);
    });
  }
});
