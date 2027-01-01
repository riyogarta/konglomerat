// Tahap 3: tombol layar berasal dari langkah sah (kartu-dan-aturan.md 8).
// Permainan acak dijalankan; di tiap keadaan, semua tombol dibandingkan dengan langkahSah.

import { describe, expect, it } from 'vitest';
import { acakBulat } from '../src/aturan/acak.js';
import { permainanBaru } from '../src/aturan/mulai.js';
import { kursiAktif, langkahSah } from '../src/aturan/sah.js';
import { terapkan } from '../src/aturan/terapkan.js';
import { pandangan } from '../src/bot/pandangan.js';
import type { Langkah } from '../src/aturan/langkah.js';
import { kartu } from '../src/aturan/kartu.js';
import { bank, jalan, meja, siapkan, tangan } from './bantu.js';
import { judulTanya, kartuLangkah, labelLangkah, pilihanJawab, pilihanKartu } from '../src/tampilan/pilihan.js';

const sama = (a: Langkah, b: Langkah) => JSON.stringify(a) === JSON.stringify(b);

function jalankan(benih: number, pemain: number, tambahan: boolean, langkah: number, cek: (v: ReturnType<typeof pandangan>, sah: Langkah[]) => void) {
  const nama = ['Rani', 'Dimas', 'Stip', 'Jeff', 'Eka'].slice(0, pemain);
  let k = permainanBaru(nama, { kartuTambahan: tambahan, bebasGantiWarna: benih % 2 === 0 }, benih, 0);
  let r = benih;
  for (let i = 0; i < langkah && k.fase !== 'selesai'; i++) {
    const s = kursiAktif(k)!;
    const sah = langkahSah(k, s);
    cek(pandangan(k, s), sah);
    let j: number;
    [j, r] = acakBulat(r, sah.length);
    const h = terapkan(k, s, sah[j]);
    if (!h.ok) throw new Error(h.alasan);
    k = h.keadaan;
  }
}

describe('tombol dari langkah sah', () => {
  for (const [benih, n, tambahan] of [
    [11, 2, false],
    [12, 3, true],
    [13, 4, true],
    [14, 5, false],
  ] as const) {
    it(`benih ${benih}, ${n} pemain, tambahan ${tambahan}`, () => {
      let tombol = 0;
      jalankan(benih, n, tambahan, 300, (v, sah) => {
        const ids = new Set(sah.map(kartuLangkah).filter((x): x is string => !!x));
        for (const id of ids) {
          for (const p of pilihanKartu(v, sah, id)) {
            tombol++;
            expect(sah.some((l) => sama(l, p.langkah)), p.label).toBe(true);
            expect(kartuLangkah(p.langkah)).toBe(id);
            expect(p.label).not.toMatch(/undefined|\?|NaN/);
          }
        }
        for (const p of pilihanJawab(v, sah)) {
          tombol++;
          expect(sah.some((l) => sama(l, p.langkah)), p.label).toBe(true);
          expect(p.label).not.toMatch(/undefined|NaN/);
        }
        if (v.tanya) expect(judulTanya(v)).not.toMatch(/undefined|NaN|^$/);
        for (const l of sah) expect(labelLangkah(v, l).length).toBeGreaterThan(0);
      });
      expect(tombol).toBeGreaterThan(0);
    });
  }

  it('satu tombol Tidak! walaupun punya beberapa kartu Tidak!', () => {
    // Disusun langsung: permainan acak jarang memberi satu pemain dua kartu Tidak! saat ditagih.
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    tangan(k, 0, ['s03']);
    tangan(k, 1, ['a38', 'a39']);
    bank(k, 1, ['u12']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    const sah = langkahSah(k, 1);
    expect(sah.filter((l) => l.jenis === 'tidak').length).toBe(2);
    const tombol = pilihanJawab(pandangan(k, 1), sah);
    expect(tombol.filter((p) => p.langkah.jenis === 'tidak').length).toBe(1);
    expect(judulTanya(pandangan(k, 1))).toMatch(/menagihmu \d+ Keping/);
  });

  it('tombol bank kartu uang utama, tombol bank kartu lain tidak', () => {
    jalankan(31, 2, false, 200, (v, sah) => {
      for (const id of new Set(sah.map(kartuLangkah).filter((x): x is string => !!x))) {
        for (const p of pilihanKartu(v, sah, id)) {
          if (p.langkah.jenis !== 'bank') continue;
          expect(p.utama, id).toBe(kartu(id).jenis === 'uang');
        }
      }
    });
  });
});
