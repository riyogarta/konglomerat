// Aturan tambahan kedua (1 Januari 2027): siapa yang ditanya Tidak! dan PK (7.10, 7.13),
// Renovasi pada dua set sewarna (7.9), dan hitungan 3 putaran saat kartu habis (7.12).

import { describe, expect, it } from 'vitest';
import { bank, ditolak, jalan, meja, siapkan, surat, tangan } from './bantu.js';
import { kursiDitanya, type Keadaan } from '../src/aturan/keadaan.js';
import { langkahSah } from '../src/aturan/sah.js';

const T = { kartuTambahan: true };

describe('7.10 tombol Tidak!', () => {
  it('tagihan: tombol Tidak! ada di layar pembayaran yang sama', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    tangan(k, 0, ['s03']);
    tangan(k, 1, ['a38']);
    bank(k, 1, ['u12']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    expect(k.tanya).toMatchObject({ kursi: 1, jenis: 'bayar' });
    expect(langkahSah(k, 1)).toContainEqual({ jenis: 'tidak', kartu: 'a38' });
    k = jalan(k, 1, { jenis: 'tidak', kartu: 'a38' });
    expect(k.aksi).toBeNull();
    expect(k.pemain[1].bank).toEqual(['u12']);
    expect(k.buangan.sort()).toEqual(['a38', 's03']);
  });

  it('tagihan: penyerang membalas Tidak!, sasaran kembali ke layar pembayaran', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    tangan(k, 0, ['s03', 'a39']);
    tangan(k, 1, ['a38']);
    bank(k, 1, ['u12']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    k = jalan(k, 1, { jenis: 'tidak', kartu: 'a38' });
    expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'tidak' });
    k = jalan(k, 0, { jenis: 'tidak', kartu: 'a39' });
    expect(k.tanya).toMatchObject({ kursi: 1, jenis: 'bayar' });
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['u12'] });
    expect(k.pemain[0].bank).toEqual(['u12']);
  });

  it('tagihan tanpa harta tetapi punya Tidak!: tetap melihat layar pembayaran', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    meja(k, 1, 'cokelat', ['b01']);
    tangan(k, 0, ['s03']);
    tangan(k, 1, ['a38']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    expect(k.tanya).toMatchObject({ kursi: 1, jenis: 'bayar' });
    k = jalan(k, 1, { jenis: 'bayar', kartu: [] });
    expect(surat(k, 1, 0)).toBe(1);
  });

  it('aksi lain: sasaran tanpa kartu Tidak! tidak ditanya apa-apa', () => {
    let k = siapkan(2);
    meja(k, 1, 'merah', ['p12']);
    tangan(k, 0, ['a07']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a07' });
    k = jalan(k, 0, { jenis: 'pilih', properti: 'p12', bank: null });
    expect(k.tanya).toBeNull();
    expect(k.pemain[0].meja[0].kartu).toEqual(['p12']);
  });

  it('pemain yang tidak diserang tidak bisa memakai Tidak!', () => {
    let k = siapkan(3);
    bank(k, 1, ['u12']);
    tangan(k, 0, ['a19']);
    tangan(k, 2, ['a38']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a19', sasaran: 1 });
    expect(langkahSah(k, 2)).toEqual([]);
    expect(ditolak(k, 2, { jenis: 'tidak', kartu: 'a38' })).toBe('Belum saatnya memakai Tidak!.');
  });
});

describe('7.13 tombol pembatalan PK', () => {
  function palak3(pkKursi2 = false): Keadaan {
    let k = siapkan(3, T);
    bank(k, 2, ['u17']);
    tangan(k, 0, ['a19']);
    tangan(k, 1, ['t08']);
    if (pkKursi2) tangan(k, 2, ['t09']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a19', sasaran: 2 });
    k = jalan(k, 2, { jenis: 'bayar', kartu: ['u17'] });
    return jalan(k, 0, { jenis: 'selesai' });
  }

  it('tidak ada pemain lain yang punya PK: permainan langsung lanjut', () => {
    let k = palak3();
    k = jalan(k, 1, { jenis: 'pk', kartu: 't08', nomor: 1 });
    expect(k.tanya).toBeNull();
    expect(k.pk).toBeNull();
    expect(k.giliran).toBe(0);
  });

  it('hanya pemain yang punya PK ditanya; yang tidak punya tidak bisa menjawab', () => {
    let k = palak3();
    tangan(k, 2, ['t09']);
    k = jalan(k, 1, { jenis: 'pk', kartu: 't08', nomor: 1 });
    expect(kursiDitanya(k)).toEqual([2]);
    expect(langkahSah(k, 0)).toEqual([]);
    expect(ditolak(k, 0, { jenis: 'lewat' })).toBe('Tidak ada yang bisa dilewati.');
    expect(langkahSah(k, 2)).toEqual([{ jenis: 'balasPK', kartu: 't09' }, { jenis: 'lewat' }]);
    k = jalan(k, 2, { jenis: 'balasPK', kartu: 't09' });
    expect(k.tanya).toBeNull();
    expect(k.giliran).toBe(1);
    expect(k.buangan).toEqual(expect.arrayContaining(['t08', 't09']));
  });

  it('pemegang PK yang menolak membatalkan: PK berlaku', () => {
    let k = palak3(true);
    k = jalan(k, 1, { jenis: 'pk', kartu: 't08', nomor: 1 });
    expect(kursiDitanya(k)).toEqual([2]);
    k = jalan(k, 2, { jenis: 'lewat' });
    expect(k.giliran).toBe(0);
    expect(k.pemain[2].bank).toEqual(['u17']);
    expect(k.pemain[2].tangan).toContain('t09');
  });
});

describe('7.9 Renovasi pada dua set lengkap sewarna', () => {
  function duaSet(k: Keadaan): { pakai: number; polos: number } {
    const pakai = meja(k, 1, 'cokelat', ['p01', 'p02'], 'a28');
    const polos = meja(k, 1, 'cokelat', ['d05', 'b01']);
    return { pakai, polos };
  }

  it('Akuisisi Paksa memilih set tanpa Renovasi: Renovasi tetap di set korban', () => {
    let k = siapkan(2);
    const { polos } = duaSet(k);
    tangan(k, 0, ['a01']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a01', sasaran: 1, kelompok: polos });
    expect(k.pemain[0].meja).toEqual([expect.objectContaining({ kartu: ['d05', 'b01'], renovasi: null })]);
    expect(k.pemain[1].meja).toEqual([expect.objectContaining({ kartu: ['p01', 'p02'], renovasi: 'a28' })]);
  });

  it('Akuisisi Paksa memilih set yang ditempeli Renovasi: Renovasi ikut', () => {
    let k = siapkan(2);
    const { pakai } = duaSet(k);
    tangan(k, 0, ['a01']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a01', sasaran: 1, kelompok: pakai });
    expect(k.pemain[0].meja).toEqual([expect.objectContaining({ kartu: ['p01', 'p02'], renovasi: 'a28' })]);
    expect(k.pemain[1].meja).toEqual([expect.objectContaining({ kartu: ['d05', 'b01'], renovasi: null })]);
  });

  it('set yang ditempeli pecah: Renovasi pindah ke set lengkap lain sewarna', () => {
    let k = siapkan(2);
    duaSet(k);
    tangan(k, 0, ['a07']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a07' });
    k = jalan(k, 0, { jenis: 'pilih', properti: 'p01', bank: null });
    const cokelat = k.pemain[1].meja.filter((g) => g.warna === 'cokelat');
    expect(cokelat.find((g) => g.renovasi === 'a28')!.kartu).toEqual(['d05', 'b01']);
    expect(cokelat.find((g) => g.kartu.includes('p02'))!.renovasi).toBeNull();
  });
});

describe('7.12 hitungan 3 putaran', () => {
  const selesai = (k: Keadaan) => jalan(k, k.giliran, { jenis: 'selesai' });

  it('kartu masuk buangan: hitungan kembali ke nol', () => {
    let k = siapkan(2);
    k.dek = [];
    k.buangan = [];
    for (let i = 0; i < 5; i++) k = selesai(k);
    expect(k.giliranKosong).toEqual([3, 2]);
    k.pemain[1].tangan.push('u01', 'u02', 'u03', 'u04', 'u05', 'u06', 'u07', 'u08');
    k = selesai(k);
    expect(k.fase).toBe('buang');
    k = jalan(k, 1, { jenis: 'buang', kartu: ['u08'] });
    expect(k.fase).not.toBe('selesai');
    expect(k.giliranKosong).toEqual([0, 0]);
  });

  it('3 putaran berarti tiap kursi mendapat 3 giliran, giliran penjara ikut dihitung', () => {
    let k = siapkan(3);
    k.dek = [];
    k.buangan = [];
    k.pemain[2].penjara = 2;
    for (let i = 0; i < 5; i++) k = selesai(k);
    expect(k.giliranKosong).toEqual([3, 2, 2]);
    k = selesai(k);
    expect(k.giliranKosong).toEqual([3, 3, 2]);
    expect(k.fase).not.toBe('selesai');
    expect(k.giliran).toBe(2);
    k = selesai(k);
    expect(k.fase).toBe('selesai');
  });
});
