// Paling banyak MAKS_RUANG ruang di server sekaligus (keputusan pemilik gim 2 Januari 2027).

import { describe, expect, it } from 'vitest';
import { Lobi, MAKS_RUANG, type Sambungan } from '../src/server/lobi.js';
import { PESAN_DEPAN, type PesanServer } from '../src/server/pesan.js';

class Tiruan implements Sambungan {
  terima: PesanServer[] = [];
  kirim(p: PesanServer) {
    this.terima.push(p);
  }
  akhir(): PesanServer | undefined {
    return this.terima[this.terima.length - 1];
  }
}

describe('batas jumlah ruang', () => {
  it('bawaan 50 ruang', () => {
    expect(MAKS_RUANG).toBe(50);
  });

  it('ruang ke-51 ditolak, dan boleh dibuat lagi setelah satu ruang dihapus', () => {
    let n = 0;
    const l = new Lobi({ jam: () => 1000, token: () => `token-${++n}`, benih: 7, jedaBot: 0, data: null });
    const s: Tiruan[] = [];
    for (let i = 0; i < MAKS_RUANG; i++) {
      const a = new Tiruan();
      l.terima(a, { t: 'buat', nama: `P${i}` });
      expect(a.akhir()?.t).not.toBe('tolak');
      s.push(a);
    }
    expect(l.ruang.size).toBe(MAKS_RUANG);

    const lebih = new Tiruan();
    l.terima(lebih, { t: 'buat', nama: 'Telat' });
    expect(lebih.akhir()).toEqual({ t: 'tolak', alasan: PESAN_DEPAN.ruangHabis });
    expect(l.ruang.size).toBe(MAKS_RUANG);

    // Pemain satu-satunya keluar: ruangnya dihapus, tempat terbuka lagi.
    l.terima(s[0], { t: 'keluar' });
    expect(l.ruang.size).toBe(MAKS_RUANG - 1);
    l.terima(lebih, { t: 'buat', nama: 'Telat' });
    expect(lebih.terima.some((p) => p.t === 'masuk')).toBe(true);
  });

  it('bergabung ke ruang yang sudah ada tetap boleh saat server penuh', () => {
    let n = 0;
    const l = new Lobi({ jam: () => 1000, token: () => `token-${++n}`, benih: 7, jedaBot: 0, data: null, maksRuang: 1 });
    const a = new Tiruan();
    l.terima(a, { t: 'buat', nama: 'Riyo' });
    const kode = (a.terima.find((p) => p.t === 'masuk') as Extract<PesanServer, { t: 'masuk' }>).kode;
    const b = new Tiruan();
    l.terima(b, { t: 'buat', nama: 'Rani' });
    expect(b.akhir()).toEqual({ t: 'tolak', alasan: PESAN_DEPAN.ruangHabis });
    l.terima(b, { t: 'gabung', kode, nama: 'Rani' });
    expect(b.terima.some((p) => p.t === 'masuk')).toBe(true);
  });
});
