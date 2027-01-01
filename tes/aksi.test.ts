// Kartu aksi dasar, rantai Tidak!, pengambilan dari lawan, warna dan kelompok (7.7, 7.8, 7.10, 7.11).

import { describe, expect, it } from 'vitest';
import { bank, ditolak, jalan, meja, siapkan, surat, tangan, utang } from './bantu.js';

describe('7.10 rantai Tidak!', () => {
  it('sasaran menangkis, pelaku membalas: aksi tetap jalan, semua Tidak! dibuang', () => {
    let k = siapkan(2);
    meja(k, 1, 'merah', ['p12']);
    tangan(k, 0, ['a07', 'a39']);
    tangan(k, 1, ['a38']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a07' });
    k = jalan(k, 0, { jenis: 'pilih', properti: 'p12', bank: null });
    expect(k.tanya).toMatchObject({ kursi: 1, jenis: 'tidak' });
    k = jalan(k, 1, { jenis: 'tidak', kartu: 'a38' });
    expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'tidak' });
    k = jalan(k, 0, { jenis: 'tidak', kartu: 'a39' });
    expect(k.pemain[0].meja[0].kartu).toEqual(['p12']);
    expect(k.diletakkan).toBe(2);
    expect(k.buangan.sort()).toEqual(['a07', 'a38', 'a39']);
  });

  it('sasaran menangkis, pelaku tidak membalas: batal untuk sasaran itu', () => {
    let k = siapkan(2);
    meja(k, 1, 'merah', ['p12']);
    tangan(k, 0, ['a07', 'a39']);
    tangan(k, 1, ['a38']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a07' });
    k = jalan(k, 0, { jenis: 'pilih', properti: 'p12', bank: null });
    k = jalan(k, 1, { jenis: 'tidak', kartu: 'a38' });
    k = jalan(k, 0, { jenis: 'lewat' });
    expect(k.pemain[1].meja[0].kartu).toEqual(['p12']);
    expect(k.aksi).toBeNull();
  });

  it('Tidak! hanya membatalkan untuk sasaran yang memakainya', () => {
    let k = siapkan(3);
    bank(k, 1, ['u12']);
    bank(k, 2, ['u17']);
    tangan(k, 0, ['a12']);
    tangan(k, 1, ['a38']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a12' });
    k = jalan(k, 0, { jenis: 'pilih', properti: null, bank: 'u12' });
    k = jalan(k, 1, { jenis: 'tidak', kartu: 'a38' });
    k = jalan(k, 0, { jenis: 'pilih', properti: null, bank: 'u17' });
    expect(k.pemain[0].bank).toEqual(['u17']);
    expect(k.pemain[1].bank).toEqual(['u12']);
  });

  it('Tidak! tidak bisa dimainkan sendiri', () => {
    const k = siapkan(2);
    tangan(k, 0, ['a38']);
    expect(ditolak(k, 0, { jenis: 'main', kartu: 'a38' })).toBe('Kartu Tidak! hanya dipakai untuk menangkis kartu lawan.');
  });
});

describe('7.7 mengambil dari lawan', () => {
  it('Akuisisi Paksa mengambil set lengkap beserta Renovasinya', () => {
    let k = siapkan(2);
    const g = meja(k, 1, 'cokelat', ['p01', 'p02'], 'a28');
    tangan(k, 0, ['a01']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a01', sasaran: 1, kelompok: g });
    expect(k.pemain[0].meja[0]).toMatchObject({ warna: 'cokelat', kartu: ['p01', 'p02'], renovasi: 'a28' });
    expect(k.pemain[1].meja).toEqual([]);
  });

  it('Akuisisi Paksa hanya untuk set lengkap', () => {
    const k = siapkan(2);
    const g = meja(k, 1, 'merah', ['p12', 'p13']);
    tangan(k, 0, ['a01']);
    expect(ditolak(k, 0, { jenis: 'main', kartu: 'a01', sasaran: 1, kelompok: g })).toBe('Pilih satu set lengkap milik lawan itu.');
  });

  it('Akuisisi Warna mengambil semua kartu warna itu dari semua lawan', () => {
    let k = siapkan(3);
    meja(k, 1, 'merah', ['p12']);
    meja(k, 2, 'merah', ['p13', 'd03']);
    tangan(k, 0, ['a04']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a04', warna: 'merah' });
    const merah = k.pemain[0].meja.filter((g) => g.warna === 'merah').flatMap((g) => g.kartu);
    expect(merah.sort()).toEqual(['d03', 'p12', 'p13']);
    expect(k.pemain[1].meja).toEqual([]);
    expect(k.pemain[2].meja).toEqual([]);
  });

  it('Akuisisi Warna dengan Bebas Ganti Warna juga menarik kartu serbaguna yang bisa berwarna itu', () => {
    let k = siapkan(2, { bebasGantiWarna: true });
    meja(k, 1, 'kuning', ['d03', 'p15']);
    meja(k, 1, 'merah', ['p12']);
    tangan(k, 0, ['a04']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a04', warna: 'merah' });
    expect(k.pemain[0].meja.flatMap((g) => g.kartu).sort()).toEqual(['d03', 'p12']);
    expect(k.pemain[1].meja[0].kartu).toEqual(['p15']);
  });

  it('tanpa Bebas Ganti Warna kartu serbaguna berwarna lain tetap', () => {
    let k = siapkan(2);
    meja(k, 1, 'kuning', ['d03', 'p15']);
    meja(k, 1, 'merah', ['p12']);
    tangan(k, 0, ['a04']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a04', warna: 'merah' });
    expect(k.pemain[1].meja[0].kartu).toEqual(['d03', 'p15']);
  });

  it('lawan tanpa yang diincar dilewati, tanpa Surat Utang', () => {
    let k = siapkan(3);
    meja(k, 2, 'merah', ['p12']);
    tangan(k, 0, ['a07']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a07' });
    expect(k.aksi!.sasaran[k.aksi!.i]).toBe(2);
    expect(surat(k, 1, 0)).toBe(0);
  });

  it('Sita Aset: korban menyimpan satu, membagikan sisanya ke pemain pilihannya', () => {
    let k = siapkan(3);
    meja(k, 1, 'merah', ['p12', 'p13'], 'a28');
    meja(k, 1, 'hijau', ['p18']);
    tangan(k, 0, ['a10']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a10', sasaran: 1 });
    expect(k.tanya).toMatchObject({ kursi: 1, jenis: 'bagi' });
    expect(ditolak(k, 1, { jenis: 'bagi', simpan: 'p18', ke: { p12: 1, p13: 2 } })).toBe('Bagikan setiap kartu ke pemain lain.');
    k = jalan(k, 1, { jenis: 'bagi', simpan: 'p18', ke: { p12: 0, p13: 2 }, renovasi: { a28: 'p13' } });
    expect(k.pemain[1].meja.flatMap((g) => g.kartu)).toEqual(['p18']);
    expect(k.pemain[0].meja[0]).toMatchObject({ kartu: ['p12'], renovasi: null });
    expect(k.pemain[2].meja[0]).toMatchObject({ kartu: ['p13'], renovasi: 'a28' });
  });

  it('Kena Pajak: korban menyimpan satu kartu bank', () => {
    let k = siapkan(3);
    bank(k, 1, ['u01', 'u12', 'u17']);
    tangan(k, 0, ['a15']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a15', sasaran: 1 });
    k = jalan(k, 1, { jenis: 'bagi', simpan: 'u17', ke: { u01: 0, u12: 2 } });
    expect(k.pemain[1].bank).toEqual(['u17']);
    expect(k.pemain[0].bank).toEqual(['u01']);
    expect(k.pemain[2].bank).toEqual(['u12']);
  });

  it('Rampok mengambil satu kartu bank pilihan pelaku dari tiap lawan', () => {
    let k = siapkan(2);
    bank(k, 1, ['u01', 'u17']);
    tangan(k, 0, ['a12']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a12' });
    expect(ditolak(k, 0, { jenis: 'pilih', properti: null, bank: null })).toBe('Pilih satu kartu dari bank lawan itu.');
    k = jalan(k, 0, { jenis: 'pilih', properti: null, bank: 'u17' });
    expect(k.pemain[0].bank).toEqual(['u17']);
  });

  it('Tukar Paksa: bank sendiri tidak boleh kosong, lalu seluruh bank ditukar', () => {
    let k = siapkan(2);
    bank(k, 1, ['u17', 'u12']);
    tangan(k, 0, ['a17']);
    expect(ditolak(k, 0, { jenis: 'main', kartu: 'a17', sasaran: 1 })).toBe('Bankmu tidak boleh kosong.');
    bank(k, 0, ['u01']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a17', sasaran: 1 });
    expect(k.pemain[0].bank).toEqual(['u17', 'u12']);
    expect(k.pemain[1].bank).toEqual(['u01']);
  });

  it('Utang Paksa: lawan menyerahkan satu Surat Utang', () => {
    let k = siapkan(2);
    tangan(k, 0, ['a22', 'a23']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a22', sasaran: 1 });
    expect(surat(k, 1, 0)).toBe(1);
    utang(k, 1, 0, 2);
    expect(ditolak(k, 0, { jenis: 'main', kartu: 'a23', sasaran: 1 })).toBe('Lawan itu sudah tidak memegang Surat Utang miliknya.');
  });

  it('Palak menagih 10 Keping dari satu lawan', () => {
    let k = siapkan(3);
    bank(k, 2, ['u17']);
    tangan(k, 0, ['a19']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a19', sasaran: 2 });
    expect(k.aksi!.tagihan).toEqual({ 2: 10 });
    k = jalan(k, 2, { jenis: 'bayar', kartu: ['u17'] });
    expect(k.pemain[0].bank).toEqual(['u17']);
  });
});

describe('7.11 Razia', () => {
  it('sewa, Tidak!, dan Renovasi dihitung kartu aksi', () => {
    let k = siapkan(2);
    tangan(k, 1, ['a38', 's01', 'a28', 'u01', 'p01']);
    tangan(k, 0, ['a25']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a25', sasaran: 1, jenisTangan: 'aksi' });
    k = jalan(k, 1, { jenis: 'lewat' });
    expect(k.pemain[0].tangan.sort()).toEqual(['a28', 'a38', 's01']);
    expect(k.pemain[1].tangan.sort()).toEqual(['p01', 'u01']);
  });
});

describe('Cangkul dan Giliran Lagi', () => {
  it('Cangkul: ambil sampai 7 kartu di tangan', () => {
    let k = siapkan(2);
    tangan(k, 0, ['a31', 'u01']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a31' });
    expect(k.pemain[0].tangan.length).toBe(7);
  });

  it('Giliran Lagi: pemain yang sama mulai giliran baru dan mengambil kartu', () => {
    let k = siapkan(2);
    tangan(k, 0, ['a35', 'u01']);
    k = jalan(k, 0, { jenis: 'bank', kartu: 'u01' });
    k = jalan(k, 0, { jenis: 'main', kartu: 'a35' });
    expect(k.giliran).toBe(0);
    expect(k.diletakkan).toBe(0);
    expect(k.pemain[0].tangan.length).toBe(5);
  });

  it('Giliran Lagi dengan tangan lebih dari 7: buang dulu', () => {
    let k = siapkan(2);
    tangan(k, 0, ['a35', 'u01', 'u02', 'u03', 'u04', 'u05', 'u06', 'u07', 'u08']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a35' });
    expect(k.fase).toBe('buang');
    k = jalan(k, 0, { jenis: 'buang', kartu: ['u08'] });
    expect(k.giliran).toBe(0);
    expect(k.pemain[0].tangan.length).toBe(9);
  });
});

describe('7.8 warna dan kelompok', () => {
  it('kelompok belum lengkap sewarna digabung menjadi set', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12']);
    meja(k, 0, 'merah', ['p13']);
    tangan(k, 0, ['p14']);
    k = jalan(k, 0, { jenis: 'properti', kartu: 'p14', warna: 'merah' });
    expect(k.pemain[0].meja.length).toBe(1);
    expect(k.pemain[0].meja[0].kartu.length).toBe(3);
  });

  it('kartu tambahan untuk set yang sudah lengkap membuka kelompok baru', () => {
    let k = siapkan(2);
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    tangan(k, 0, ['d05']);
    k = jalan(k, 0, { jenis: 'properti', kartu: 'd05', warna: 'cokelat' });
    expect(k.pemain[0].meja.map((g) => g.kartu.length)).toEqual([2, 1]);
  });

  it('kelompok hanya berisi Properti Bebas bukan set lengkap', () => {
    let k = siapkan(2);
    meja(k, 0, 'cokelat', ['b01']);
    tangan(k, 0, ['b02']);
    k = jalan(k, 0, { jenis: 'properti', kartu: 'b02', warna: 'cokelat' });
    meja(k, 0, 'biru_tua', ['p21', 'p22']);
    meja(k, 0, 'layanan', ['p27', 'p28']);
    tangan(k, 0, ['u01']);
    k = jalan(k, 0, { jenis: 'bank', kartu: 'u01' });
    expect(k.pemenang).toBeNull();
  });

  it('warna terkunci tanpa Bebas Ganti Warna', () => {
    const k = siapkan(2);
    meja(k, 0, 'merah', ['d03']);
    expect(ditolak(k, 0, { jenis: 'gantiWarna', kartu: 'd03', warna: 'kuning' })).toBe('Warna kartu ini sudah terkunci.');
  });

  it('Bebas Ganti Warna: pindah warna tidak dihitung meletakkan kartu', () => {
    let k = siapkan(2, { bebasGantiWarna: true });
    meja(k, 0, 'merah', ['d03']);
    meja(k, 0, 'kuning', ['p15', 'p16']);
    k = jalan(k, 0, { jenis: 'gantiWarna', kartu: 'd03', warna: 'kuning' });
    expect(k.pemain[0].meja).toHaveLength(1);
    expect(k.pemain[0].meja[0]).toMatchObject({ warna: 'kuning' });
    expect(k.pemain[0].meja[0].kartu.sort()).toEqual(['d03', 'p15', 'p16']);
    expect(k.diletakkan).toBe(0);
  });
});
