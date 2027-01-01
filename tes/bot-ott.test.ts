// Revisi bot 1 Januari 2027: undian menahan uang saat punya dua set lengkap, kartu Operasi Tangkap Tangan
// yang sudah aman, cadangan bank dari kartu aksi, Surat Utang sebagai hasil, Giliran Lagi paling akhir,
// dan mendahulukan memecah set lawan yang sudah punya dua set lengkap.

import { describe, expect, it } from 'vitest';
import { bank, jalan, meja, siapkan, tangan, utang } from './bantu.js';
import { langkahSah } from '../src/aturan/sah.js';
import { pandangan } from '../src/bot/pandangan.js';
import { pilihLangkah, type IngatanBot } from '../src/bot/otak.js';
import type { Keadaan } from '../src/aturan/keadaan.js';

// t03 dan t04 Operasi Tangkap Tangan, a01 Akuisisi Paksa, a19 Palak, a31 Cangkul, a35 Giliran Lagi, a38 Tidak!.
const pilih = (k: Keadaan, b = 1, ingat: IngatanBot = {}) => pilihLangkah(pandangan(k, 0), langkahSah(k, 0), b, ingat)[0];

function keBuangan(k: Keadaan, id: string): void {
  k.dek.splice(k.dek.indexOf(id), 1);
  k.buangan.push(id);
}

/** Kursi 0 punya dua set lengkap dan satu kartu uang di tangan, bank kosong. */
function duaSet(tambahan = true): Keadaan {
  const k = siapkan(3, { kartuTambahan: tambahan });
  meja(k, 0, 'cokelat', ['p01', 'p02']);
  meja(k, 0, 'biru_tua', ['p21', 'p22']);
  tangan(k, 0, ['u12']);
  return k;
}

describe('menahan uang saat punya dua set lengkap', () => {
  it('Kartu Tambahan aktif: diundi 50:50, kedua hasil muncul', () => {
    const hasil = new Set<string>();
    for (let b = 1; b <= 40; b++) hasil.add(pilih(duaSet(), b).jenis);
    expect([...hasil].sort()).toEqual(['bank', 'selesai']);
  });

  it('hasil undian dipegang selama jumlah set tidak berubah', () => {
    for (let b = 1; b <= 20; b++) {
      const ingat: IngatanBot = {};
      const pertama = pilih(duaSet(), b, ingat).jenis;
      for (let c = 100; c < 110; c++) expect(pilih(duaSet(), c, ingat).jenis).toBe(pertama);
    }
  });

  it('revisi 2 no. 26: dua set lengkap sewarna juga memicu undian menahan uang', () => {
    const hasil = new Set<string>();
    for (let b = 1; b <= 40; b++) {
      const k = siapkan(3, { kartuTambahan: true });
      meja(k, 0, 'kuning', ['p15', 'p16', 'p17']);
      meja(k, 0, 'kuning', ['d03', 'd04', 'b01']);
      tangan(k, 0, ['u12']);
      hasil.add(pilih(k, b).jenis);
    }
    expect([...hasil].sort()).toEqual(['bank', 'selesai']);
  });

  it('diundi ulang saat jumlah set berubah', () => {
    const ingat: IngatanBot = { set: 1 };
    pilih(duaSet(), 3, ingat);
    expect(ingat.set).toBe(2);
    expect(ingat.tahan).toBeTypeOf('boolean');
  });

  it('kedua Operasi Tangkap Tangan sudah aman (buangan dan bank lawan): uang disimpan', () => {
    for (let b = 1; b <= 20; b++) {
      const k = duaSet();
      keBuangan(k, 't03');
      bank(k, 1, ['t04']);
      expect(pilih(k, b)).toEqual({ jenis: 'bank', kartu: 'u12' });
    }
  });

  it('kartu di tangan sendiri juga dihitung aman', () => {
    for (let b = 1; b <= 20; b++) {
      const k = duaSet();
      tangan(k, 0, ['t03']);
      keBuangan(k, 't04');
      expect(pilih(k, b)).toMatchObject({ jenis: 'bank', kartu: 'u12' });
    }
  });

  it('satu masih di dek: belum aman, tetap diundi', () => {
    const hasil = new Set<string>();
    for (let b = 1; b <= 40; b++) {
      const k = duaSet();
      keBuangan(k, 't03');
      hasil.add(pilih(k, b).jenis);
    }
    expect(hasil.has('selesai')).toBe(true);
  });

  it('buangan sudah dikocok jadi dek baru: kartu yang tadinya di buangan tidak dihitung aman lagi', () => {
    const k = duaSet();
    keBuangan(k, 't03');
    keBuangan(k, 't04');
    const ingat: IngatanBot = { set: 2, tahan: true };
    expect(pilih(k, 1, ingat)).toEqual({ jenis: 'bank', kartu: 'u12' });
    // Buangan dikocok kembali ke dek.
    k.dek.push(...k.buangan);
    k.buangan = [];
    expect(pilih(k, 1, ingat)).toEqual({ jenis: 'selesai' });
  });

  it('Kartu Tambahan mati: uang disimpan seperti biasa', () => {
    for (let b = 1; b <= 20; b++) expect(pilih(duaSet(false), b)).toEqual({ jenis: 'bank', kartu: 'u12' });
  });
});

describe('cadangan bank dari kartu aksi', () => {
  // Tujuh kartu aksi tanpa sasaran: lawan kosong, jadi tidak ada yang layak dimainkan.
  const TUJUH = ['a31', 'a10', 'a15', 'a12', 'a07', 'a38', 'a01'];

  it('punya properti, bank kosong, tanpa uang: simpan kartu yang paling tidak berguna (Cangkul)', () => {
    const k = siapkan(3);
    meja(k, 0, 'merah', ['p12']);
    tangan(k, 0, TUJUH);
    expect(pilih(k)).toEqual({ jenis: 'bank', kartu: 'a31' });
  });

  it('tanpa properti di meja: kartu aksi tetap ditahan', () => {
    const k = siapkan(3);
    tangan(k, 0, TUJUH);
    expect(pilih(k)).toEqual({ jenis: 'selesai' });
  });

  it('bank sudah berisi: kartu aksi tetap ditahan', () => {
    const k = siapkan(3);
    meja(k, 0, 'merah', ['p12']);
    bank(k, 0, ['u01']);
    tangan(k, 0, TUJUH);
    expect(pilih(k)).toEqual({ jenis: 'selesai' });
  });

  it('tidak berlaku saat bot sengaja menahan uang', () => {
    const k = siapkan(3, { kartuTambahan: true });
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    meja(k, 0, 'biru_tua', ['p21', 'p22']);
    tangan(k, 0, TUJUH);
    expect(pilih(k, 1, { set: 2, tahan: true })).toEqual({ jenis: 'selesai' });
  });
});

describe('Surat Utang termasuk hasil', () => {
  it('Palak ke lawan tanpa harta yang masih punya Surat Utang tetap dimainkan', () => {
    const k = siapkan(2);
    tangan(k, 0, ['a19']);
    expect(pilih(k)).toEqual({ jenis: 'main', kartu: 'a19', sasaran: 1 });
  });

  it('ketiga Surat Utang lawan sudah dipegang: Palak tidak dimainkan', () => {
    const k = siapkan(2);
    utang(k, 1, 0, 3);
    tangan(k, 0, ['a19']);
    const l = pilih(k);
    expect(l.jenis === 'main' && l.kartu === 'a19').toBe(false);
  });
});

describe('urutan pertimbangan', () => {
  it('Giliran Lagi dimainkan paling akhir, setelah kartu lain yang berguna', () => {
    const k = siapkan(3);
    meja(k, 0, 'merah', ['p12']);
    tangan(k, 0, ['a35', 'p13', 'u01']);
    const l = pilih(k);
    expect(l.jenis === 'main' && l.kartu === 'a35').toBe(false);
    const k2 = siapkan(3);
    tangan(k2, 0, ['a35']);
    expect(pilih(k2)).toMatchObject({ jenis: 'main', kartu: 'a35' });
  });

  it('merebut set lawan yang sudah punya dua set lengkap didahulukan dari melengkapi set sendiri', () => {
    const k = siapkan(3);
    meja(k, 1, 'cokelat', ['p01', 'p02']);
    meja(k, 1, 'biru_tua', ['p21', 'p22']);
    meja(k, 2, 'hijau', ['p18', 'p19', 'p20']);
    meja(k, 0, 'merah', ['p12', 'p13']);
    tangan(k, 0, ['a01', 'p14']);
    expect(pilih(k)).toMatchObject({ jenis: 'main', kartu: 'a01', sasaran: 1 });
  });

  it('menang sekarang tetap nomor satu, juga saat ada lawan dengan dua set lengkap', () => {
    // Bot punya dua set; menaruh Merah ketiga langsung menang. Lawan 1 juga punya dua set,
    // tetapi warnanya sama dengan set bot, jadi merebutnya tidak memenangkan bot.
    const k = siapkan(3);
    meja(k, 1, 'hijau', ['p18', 'p19', 'p20']);
    meja(k, 1, 'layanan', ['p27', 'p28']);
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    meja(k, 0, 'biru_tua', ['p21', 'p22']);
    meja(k, 0, 'merah', ['p12', 'p13']);
    meja(k, 0, 'hijau', ['d09']);
    tangan(k, 0, ['a10', 'p14']);
    const l = pilih(k);
    expect(l).toMatchObject({ jenis: 'properti', kartu: 'p14' });
    expect(jalan(k, 0, l).pemenang).toBe(0);
  });
});
