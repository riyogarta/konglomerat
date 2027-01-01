// Membayar, sewa, dan Renovasi (7.5, 7.9).
// Kartu sewa memilih warna; server menagih dari kelompok dengan sewa tertinggi (7.9).

import { describe, expect, it } from 'vitest';
import { bank, ditolak, jalan, meja, siapkan, surat, tangan, utang } from './bantu.js';
import { pilihanOtomatis } from '../src/aturan/bayar.js';

describe('7.5 membayar', () => {
  it('sewa ditagih, pembayar memilih kartunya, tidak ada kembalian', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    tangan(k, 0, ['s03']);
    bank(k, 1, ['u12', 'u01']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    expect(k.tanya).toMatchObject({ kursi: 1, jenis: 'bayar' });
    expect(k.aksi!.tagihan['1']).toBe(3);
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['u12'] });
    expect(k.pemain[0].bank).toEqual(['u12']);
    expect(k.pemain[1].bank).toEqual(['u01']);
    expect(k.aksi).toBeNull();
    expect(k.buangan).toEqual(['s03']);
  });

  it('kurang bayar ditolak selama masih punya kartu, lalu menerbitkan satu Surat Utang', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    tangan(k, 0, ['s03']);
    bank(k, 1, ['u01']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    expect(ditolak(k, 1, { jenis: 'bayar', kartu: [] })).toBe('Pembayaranmu kurang. Tagihannya 3 Keping.');
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['u01'] });
    expect(surat(k, 1, 0)).toBe(1);
  });

  it('properti dibayarkan masuk meja penerima, tidak ke bank', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    meja(k, 1, 'hijau', ['p18']);
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['p18'] });
    expect(k.pemain[0].meja.find((m) => m.warna === 'hijau')!.kartu).toEqual(['p18']);
    expect(k.pemain[0].bank).toEqual([]);
  });

  it('Properti Bebas tidak bisa dipakai membayar', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    meja(k, 1, 'cokelat', ['p01', 'b01']);
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    expect(ditolak(k, 1, { jenis: 'bayar', kartu: ['b01'] })).toBe('Properti Bebas tidak bisa dipakai membayar.');
  });

  it('hanya punya Properti Bebas: langsung menerbitkan Surat Utang, Properti Bebas tetap', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    meja(k, 1, 'cokelat', ['b01']);
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    expect(k.tanya).toBeNull();
    expect(surat(k, 1, 0)).toBe(1);
    expect(k.pemain[1].meja[0].kartu).toEqual(['b01']);
  });

  it('ketiga Surat Utang sudah dipegang lawan: sisa tagihan hangus', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    utang(k, 1, 0, 3);
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    expect(surat(k, 1, 0)).toBe(3);
    expect(k.aksi).toBeNull();
  });

  it('pilihan server: bank dulu dengan kelebihan sekecil mungkin', () => {
    const k = siapkan(2);
    bank(k, 1, ['u12', 'u01', 'u05']);
    meja(k, 1, 'merah', ['p12']);
    expect(pilihanOtomatis(k, 1, 3).sort()).toEqual(['u01', 'u05']);
  });
});

describe('7.9 sewa dan Renovasi', () => {
  it('sewa ganda: tambah 5 dulu, baru dikali dua', () => {
    let k = siapkan(2);
    meja(k, 0, 'hijau', ['p18', 'p19', 'p20'], 'a28');
    tangan(k, 0, ['s09']);
    bank(k, 1, ['u18']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's09', warna: 'hijau' });
    expect(k.aksi!.tagihan['1']).toBe(24);
  });

  it('warna yang ditagih harus ada di kartu sewa', () => {
    const k = siapkan(2);
    meja(k, 0, 'hijau', ['p18']);
    tangan(k, 0, ['s03']);
    expect(ditolak(k, 0, { jenis: 'main', kartu: 's03', warna: 'hijau' })).toBe('Warna itu tidak ada di kartu ini.');
  });

  it('harus punya minimal satu kartu warna itu', () => {
    const k = siapkan(2);
    tangan(k, 0, ['s11']);
    expect(ditolak(k, 0, { jenis: 'main', kartu: 's11', warna: 'merah' })).toBe('Kamu belum punya properti warna itu.');
  });

  it('Properti Bebas yang berdiri sendiri tidak bisa ditagih', () => {
    const k = siapkan(2);
    meja(k, 0, 'merah', ['b01']);
    tangan(k, 0, ['s03']);
    expect(ditolak(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' })).toBe('Kelompok ini belum bisa ditagih sewanya.');
  });

  it('satu Renovasi per warna, juga kalau warna itu punya dua kelompok', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13', 'p14'], 'a28');
    const g2 = meja(k, 0, 'merah', ['d03']);
    tangan(k, 0, ['a29', 'a30']);
    expect(ditolak(k, 0, { jenis: 'renovasi', kartu: 'a29', kelompok: g2 })).toBe('Kamu sudah punya Renovasi di warna ini.');
    const g3 = meja(k, 0, 'bandara', ['p23']);
    k = jalan(k, 0, { jenis: 'renovasi', kartu: 'a30', kelompok: g3 });
    expect(k.pemain[0].meja.find((m) => m.id === g3)!.renovasi).toBe('a30');
  });

  it('Renovasi ikut pindah kalau satu-satunya kartu kelompok dibayarkan, dihitung 3 Keping', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12']);
    meja(k, 1, 'kuning', ['p15'], 'a28');
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['p15'] });
    expect(k.pemain[0].meja.find((m) => m.warna === 'kuning')).toMatchObject({ kartu: ['p15'], renovasi: 'a28' });
    expect(surat(k, 1, 0)).toBe(0);
  });

  it('Renovasi tetap di kelompok semula kalau hanya sebagian kartu dibayarkan', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12']);
    meja(k, 1, 'kuning', ['p15', 'p16'], 'a28');
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['p15'] });
    expect(k.pemain[1].meja[0]).toMatchObject({ kartu: ['p16'], renovasi: 'a28' });
  });

  it('penerima sudah punya Renovasi di warna itu: Renovasi baru masuk banknya', () => {
    let k = siapkan(2);
    meja(k, 0, 'kuning', ['p17'], 'a29');
    meja(k, 1, 'kuning', ['p15'], 'a28');
    bank(k, 1, ['u01']);
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'kuning' });
    expect(k.aksi!.tagihan['1']).toBe(7);
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['p15', 'u01'] });
    expect(k.pemain[0].bank.sort()).toEqual(['a28', 'u01']);
    expect(k.pemain[0].meja.filter((m) => m.renovasi).length).toBe(1);
  });

  it('Renovasi terpasang boleh dipakai membayar, lalu masuk bank penerima', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12']);
    meja(k, 1, 'kuning', ['p15', 'p16'], 'a28');
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['a28'] });
    expect(k.pemain[0].bank).toEqual(['a28']);
    expect(k.pemain[1].meja[0].renovasi).toBeNull();
  });
});
