// Tahap 4 bagian 2: meja ronde lama tidak ikut terbawa ke ronde baru atau ruang tunggu.

import { describe, expect, it } from 'vitest';
import { Klien } from '../src/tampilan/klien.js';
import { gudangMemori } from '../src/tampilan/token.js';
import type { PesanServer, RuangTampil } from '../src/server/pesan.js';
import { siapkan } from './bantu.js';
import { pandangan } from '../src/bot/pandangan.js';

function ruang(tahap: RuangTampil['tahap'], ronde: number): RuangTampil {
  return {
    kode: 'KM7T', tahap, kursiSaya: 0, pembuat: 0, berhenti: false, ronde, jalanPertama: null, mintaKembali: false,
    opsi: { bebasGantiWarna: false, kartuTambahan: false, batasWaktu: 0 },
    kursi: [{ jenis: 'manusia', nama: 'Riyo', siap: false, siapRonde: false, terhubung: true, diganti: false, pembuat: true }],
  };
}

describe('meja per ronde', () => {
  it('ronde baru membuang meja ronde lama sampai pesan meja baru datang', () => {
    const k = new Klien({
      sambung: () => ({ kirim: () => {}, tutup: () => {} }),
      gudang: gudangMemori(),
      sesi: gudangMemori(),
      jam: () => 0,
      tunda: () => () => {},
    });
    const meja: PesanServer = { t: 'meja', versi: 3, pandangan: pandangan(siapkan(2), 0), sah: [], sisaWaktu: null, logAwal: 0 };
    k.terima({ t: 'ruang', ruang: ruang('selesai', 1) });
    k.terima(meja);
    expect(k.meja).not.toBeNull();
    k.terima({ t: 'ruang', ruang: ruang('selesai', 1) });
    expect(k.meja).not.toBeNull();
    k.terima({ t: 'ruang', ruang: ruang('main', 2) });
    expect(k.meja).toBeNull();
    expect(k.versi).toBe(-1);
  });
});
