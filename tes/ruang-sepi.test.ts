// Ruang tanpa pemain manusia tersambung selama 5 menit dihapus (keputusan pemilik gim 2 Januari 2027, bagian 8).

import { describe, expect, it } from 'vitest';
import { Lobi, type Sambungan } from '../src/server/lobi.js';
import type { PesanServer } from '../src/server/pesan.js';
import { TENGGANG_SEPI } from '../src/server/ruang.js';

class Tiruan implements Sambungan {
  terima: PesanServer[] = [];
  kirim(p: PesanServer) {
    this.terima.push(p);
  }
  akhir<T extends PesanServer['t']>(t: T): Extract<PesanServer, { t: T }> | undefined {
    const a = this.terima.filter((p) => p.t === t);
    return a[a.length - 1] as Extract<PesanServer, { t: T }> | undefined;
  }
}

function siapkan() {
  let jam = 1000;
  let n = 0;
  const l = new Lobi({ jam: () => jam, token: () => `token-${++n}`, benih: 7, jedaBot: 0, data: null });
  const a = new Tiruan();
  l.terima(a, { t: 'buat', nama: 'Riyo' });
  const { kode, token } = a.akhir('masuk')!;
  return { l, a, kode, token, maju: (ms: number) => (jam += ms), jam: () => jam };
}

describe('ruang sepi dihapus', () => {
  it('semua pemain terputus 5 menit: ruang dihapus', () => {
    const { l, a, kode, maju } = siapkan();
    l.lepas(a);
    expect(l.ruang.has(kode)).toBe(true);
    maju(TENGGANG_SEPI - 1);
    l.detak();
    expect(l.ruang.has(kode)).toBe(true);
    maju(1);
    expect(l.detakBerikut()).not.toBeNull();
    l.detak();
    expect(l.ruang.has(kode)).toBe(false);
  });

  it('pemain kembali sebelum 5 menit: hitungan mulai dari nol lagi', () => {
    const { l, a, kode, token, maju } = siapkan();
    l.lepas(a);
    maju(TENGGANG_SEPI - 1000);
    const b = new Tiruan();
    l.terima(b, { t: 'kembali', kode, token });
    expect(b.akhir('masuk')).toBeDefined();
    l.lepas(b);
    maju(TENGGANG_SEPI - 1);
    l.detak();
    expect(l.ruang.has(kode)).toBe(true);
    maju(1);
    l.detak();
    expect(l.ruang.has(kode)).toBe(false);
  });

  it('masih ada pemain tersambung: ruang tidak dihapus', () => {
    const { l, kode, maju } = siapkan();
    maju(TENGGANG_SEPI * 3);
    l.detak();
    expect(l.ruang.has(kode)).toBe(true);
  });
});
