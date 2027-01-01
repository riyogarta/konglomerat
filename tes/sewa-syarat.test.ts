// Syarat kartu sewa (7.9): hanya warna yang dipunyai penagih, Properti Bebas sendirian tidak bisa ditagih,
// dan tanpa warna yang memenuhi kartu sewa hanya bisa disimpan di bank.

import { describe, expect, it } from 'vitest';
import { ditolak, jalan, meja, siapkan, tangan } from './bantu.js';
import { langkahSah } from '../src/aturan/sah.js';
import type { Keadaan } from '../src/aturan/keadaan.js';

// s03 Tagih Sewa Merah/Kuning, s08 Tagih Sewa Ganda Merah/Kuning, s11 Tagih Sewa Bebas, s14 Tagih Sewa Ganda Bebas.
const warnaMain = (k: Keadaan, id: string) =>
  langkahSah(k, 0)
    .filter((l) => l.jenis === 'main' && l.kartu === id)
    .map((l) => (l as { warna?: string }).warna)
    .sort();
const bisaBank = (k: Keadaan, id: string) => langkahSah(k, 0).some((l) => l.jenis === 'bank' && l.kartu === id);

describe('7.9 syarat kartu sewa', () => {
  for (const id of ['s03', 's08']) {
    it(`${id} (dua warna): harus punya salah satu warnanya, hanya warna yang dipunyai yang bisa dipilih`, () => {
      let k = siapkan(3);
      meja(k, 0, 'hijau', ['p18']);
      tangan(k, 0, [id]);
      expect(warnaMain(k, id)).toEqual([]);
      expect(bisaBank(k, id)).toBe(true);
      ditolak(k, 0, { jenis: 'main', kartu: id, warna: 'merah' });
      ditolak(k, 0, { jenis: 'main', kartu: id, warna: 'hijau' });

      k = siapkan(3);
      meja(k, 0, 'merah', ['p12']);
      tangan(k, 0, [id]);
      expect(warnaMain(k, id)).toEqual(['merah']);
      ditolak(k, 0, { jenis: 'main', kartu: id, warna: 'kuning' });
      k = jalan(k, 0, { jenis: 'main', kartu: id, warna: 'merah' });
      expect(k.buangan).toContain(id);
    });
  }

  for (const id of ['s11', 's14']) {
    it(`${id} (bebas): hanya warna yang dipunyai yang bisa dipilih`, () => {
      const k = siapkan(3);
      meja(k, 0, 'merah', ['p12']);
      meja(k, 0, 'hijau', ['p18']);
      tangan(k, 0, [id]);
      expect(warnaMain(k, id)).toEqual(['hijau', 'merah']);
      ditolak(k, 0, { jenis: 'main', kartu: id, warna: 'kuning' });
    });
  }

  it('Properti Bebas yang berdiri sendiri tidak bisa ditagih sewanya', () => {
    const k = siapkan(3);
    meja(k, 0, 'merah', ['b01']);
    tangan(k, 0, ['s03', 's08', 's11', 's14']);
    for (const id of ['s03', 's08', 's11', 's14']) {
      expect(warnaMain(k, id)).toEqual([]);
      ditolak(k, 0, { jenis: 'main', kartu: id, warna: 'merah' });
    }
  });

  it('tanpa warna yang memenuhi, keempat jenis kartu sewa hanya bisa disimpan di bank', () => {
    const k = siapkan(3);
    tangan(k, 0, ['s03', 's08', 's11', 's14']);
    for (const id of ['s03', 's08', 's11', 's14']) {
      expect(warnaMain(k, id)).toEqual([]);
      expect(bisaBank(k, id)).toBe(true);
    }
    const lain = langkahSah(k, 0).filter((l) => l.jenis !== 'bank' && l.jenis !== 'selesai');
    expect(lain).toEqual([]);
  });
});
