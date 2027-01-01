// Aturan tambahan yang disetujui setelah tahap 1 (1 Januari 2027): 7.8, 7.9, 7.11, 7.12, 7.13.

import { describe, expect, it } from 'vitest';
import { bank, ditolak, jalan, meja, siapkan, tangan } from './bantu.js';
import { kartu } from '../src/aturan/kartu.js';
import { pilihanPK } from '../src/aturan/pk.js';
import { langkahSah } from '../src/aturan/sah.js';
import type { Keadaan } from '../src/aturan/keadaan.js';

describe('tulisan kartu Renovasi', () => {
  it('memakai kalimat "Satu warna hanya boleh satu Renovasi."', () => {
    expect((kartu('a28') as { teks: string }).teks).toBe(
      'Pasang di salah satu kelompok propertimu. Sewanya naik 5 Keping. Satu warna hanya boleh satu Renovasi.',
    );
  });
});

describe('7.8 kartu sewarna disusun otomatis', () => {
  it('set yang pecah karena membayar langsung dilengkapi dari kelompok lain, Renovasi ikut ke set', () => {
    let k = siapkan(2);
    meja(k, 0, 'kuning', ['p15']);
    meja(k, 1, 'merah', ['p12', 'p13', 'p14'], 'a28');
    meja(k, 1, 'merah', ['d03']);
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'kuning' });
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['p12'] });
    const merah = k.pemain[1].meja.filter((g) => g.warna === 'merah');
    expect(merah).toHaveLength(1);
    expect(merah[0].kartu.sort()).toEqual(['d03', 'p13', 'p14']);
    expect(merah[0].renovasi).toBe('a28');
  });

  it('kartu yang diterima mengisi set lebih dulu', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    meja(k, 1, 'kuning', ['p15']);
    meja(k, 1, 'merah', ['p14']);
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['p14'] });
    const merah = k.pemain[0].meja.filter((g) => g.warna === 'merah');
    expect(merah).toHaveLength(1);
    expect(merah[0].kartu.sort()).toEqual(['p12', 'p13', 'p14']);
  });
});

describe('7.9 sewa dari kelompok dengan sewa tertinggi', () => {
  it('pemain hanya memilih warna, server memakai kelompok termahal', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['d03']);
    meja(k, 0, 'merah', ['p12', 'p13', 'p14']);
    bank(k, 1, ['u18']);
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    expect(k.aksi!.tagihan['1']).toBe(6);
  });

  it('langkah sah untuk kartu sewa berupa warna, bukan kelompok', () => {
    const k = siapkan(2);
    meja(k, 0, 'merah', ['d03']);
    meja(k, 0, 'merah', ['p12', 'p13', 'p14']);
    tangan(k, 0, ['s03']);
    const sewa = langkahSah(k, 0).filter((l) => l.jenis === 'main' && l.kartu === 's03');
    expect(sewa).toEqual([{ jenis: 'main', kartu: 's03', warna: 'merah' }]);
  });
});

describe('7.9 Renovasi menempel pada set lengkap', () => {
  it('dipasang pada kelompok yang belum lengkap: pindah ke set lengkap warna itu', () => {
    let k = siapkan(2);
    const set = meja(k, 0, 'merah', ['p12', 'p13', 'p14']);
    const kecil = meja(k, 0, 'merah', ['d03']);
    tangan(k, 0, ['a28']);
    k = jalan(k, 0, { jenis: 'renovasi', kartu: 'a28', kelompok: kecil });
    const g = k.pemain[0].meja.find((m) => m.renovasi === 'a28')!;
    expect(g.kartu.sort()).toEqual(['p12', 'p13', 'p14']);
    expect(g.id).toBe(set);
  });

  it('belum ada set lengkap: menempel pada kelompok yang ada, lalu pindah ke set begitu set terbentuk', () => {
    let k = siapkan(2);
    const g = meja(k, 0, 'merah', ['p12', 'p13']);
    tangan(k, 0, ['a28', 'p14']);
    k = jalan(k, 0, { jenis: 'renovasi', kartu: 'a28', kelompok: g });
    expect(k.pemain[0].meja[0]).toMatchObject({ kartu: ['p12', 'p13'], renovasi: 'a28' });
    k = jalan(k, 0, { jenis: 'properti', kartu: 'p14', warna: 'merah' });
    expect(k.pemain[0].meja).toHaveLength(1);
    expect(k.pemain[0].meja[0]).toMatchObject({ kartu: ['p12', 'p13', 'p14'], renovasi: 'a28' });
  });
});

describe('7.9 dan 7.11 Sita Aset', () => {
  it('kelompok yang tidak melepas apa pun: Renovasinya tetap', () => {
    let k = siapkan(3);
    meja(k, 1, 'merah', ['p12'], 'a28');
    meja(k, 1, 'hijau', ['p18', 'p19']);
    tangan(k, 0, ['a10']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a10', sasaran: 1 });
    expect(ditolak(k, 1, { jenis: 'bagi', simpan: 'p12', ke: { p18: 0, p19: 2 }, renovasi: { a28: 'p18' } })).toBe(
      'Renovasi ini tetap di kelompoknya karena tidak ada properti yang dilepas.',
    );
    k = jalan(k, 1, { jenis: 'bagi', simpan: 'p12', ke: { p18: 0, p19: 2 } });
    expect(k.pemain[1].meja).toEqual([expect.objectContaining({ kartu: ['p12'], renovasi: 'a28' })]);
  });

  it('penyerang termasuk penerima, dan semua kartu boleh diberikan ke satu pemain', () => {
    let k = siapkan(3);
    meja(k, 1, 'merah', ['p12']);
    meja(k, 1, 'hijau', ['p18', 'p19']);
    tangan(k, 0, ['a10']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a10', sasaran: 1 });
    k = jalan(k, 1, { jenis: 'bagi', simpan: 'p12', ke: { p18: 0, p19: 0 } });
    expect(k.pemain[0].meja.flatMap((g) => g.kartu).sort()).toEqual(['p18', 'p19']);
    expect(k.pemain[2].meja).toEqual([]);
  });
});

describe('7.11 Razia dengan jenis yang tidak ada', () => {
  it('boleh dipilih, hasilnya kosong, kartunya tetap dihitung diletakkan', () => {
    let k = siapkan(2);
    tangan(k, 1, ['p01']);
    tangan(k, 0, ['a25']);
    expect(langkahSah(k, 0)).toContainEqual({ jenis: 'main', kartu: 'a25', sasaran: 1, jenisTangan: 'uang' });
    k = jalan(k, 0, { jenis: 'main', kartu: 'a25', sasaran: 1, jenisTangan: 'uang' });
    expect(k.aksi).toBeNull();
    expect(k.pemain[0].tangan).toEqual([]);
    expect(k.pemain[1].tangan).toEqual(['p01']);
    expect(k.diletakkan).toBe(1);
    expect(k.buangan).toEqual(['a25']);
  });
});

describe('7.12 dek dan buangan habis', () => {
  function habis(n: number): Keadaan {
    const k = siapkan(n);
    return k;
  }
  function kosongkan(k: Keadaan): void {
    k.dek = [];
    k.buangan = [];
  }
  const selesai = (k: Keadaan) => jalan(k, k.giliran, { jenis: 'selesai' });

  it('3 putaran penuh tanpa peletakan: permainan selesai, set lengkap terbanyak menang', () => {
    let k = habis(2);
    meja(k, 1, 'cokelat', ['p01', 'p02']);
    bank(k, 0, ['u18']);
    kosongkan(k);
    for (let i = 0; i < 5; i++) k = selesai(k);
    expect(k.fase).not.toBe('selesai');
    k = selesai(k);
    expect(k.fase).toBe('selesai');
    expect(k.pemenang).toBe(1);
  });

  it('ada yang meletakkan kartu: hitungan kembali ke nol', () => {
    let k = habis(2);
    kosongkan(k);
    for (let i = 0; i < 5; i++) k = selesai(k);
    k.pemain[k.giliran].tangan.push('u01');
    k = jalan(k, k.giliran, { jenis: 'bank', kartu: 'u01' });
    k = selesai(k);
    expect(k.fase).not.toBe('selesai');
    for (let i = 0; i < 5; i++) k = selesai(k);
    expect(k.fase).not.toBe('selesai');
    k = selesai(k);
    expect(k.fase).toBe('selesai');
  });

  it('selama dek masih ada kartu, giliran kosong tidak dihitung', () => {
    let k = habis(2);
    for (let i = 0; i < 12; i++) {
      k = selesai(k);
      if (k.fase === 'buang') k = jalan(k, k.giliran, { jenis: 'buang', kartu: k.pemain[k.giliran].tangan.slice(7) });
    }
    expect(k.fase).not.toBe('selesai');
  });

  it('giliran yang dilewati karena penjara ikut dihitung', () => {
    let k = habis(2);
    kosongkan(k);
    k.pemain[1].penjara = 1;
    for (let i = 0; i < 5; i++) k = selesai(k);
    expect(k.fase).toBe('selesai');
  });

  it('set sama: total bank menentukan', () => {
    let k = habis(2);
    bank(k, 0, ['u01']);
    bank(k, 1, ['u12']);
    kosongkan(k);
    for (let i = 0; i < 6; i++) k = selesai(k);
    expect(k.pemenang).toBe(1);
  });

  it('set dan bank sama: total nilai properti di meja menentukan', () => {
    let k = habis(2);
    meja(k, 0, 'hijau', ['p18']);
    meja(k, 1, 'cokelat', ['p01']);
    kosongkan(k);
    for (let i = 0; i < 6; i++) k = selesai(k);
    expect(k.pemenang).toBe(0);
  });

  it('dua set sewarna dihitung satu', () => {
    let k = habis(2);
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    meja(k, 0, 'cokelat', ['d05', 'b01']);
    meja(k, 1, 'biru_tua', ['p21', 'p22']);
    bank(k, 1, ['u01']);
    kosongkan(k);
    for (let i = 0; i < 6; i++) k = selesai(k);
    expect(k.pemenang).toBe(1);
  });

  it('semua sama: diundi dengan pengacak permainan, hasilnya tetap untuk benih yang sama', () => {
    const main = () => {
      let k = habis(3);
      kosongkan(k);
      for (let i = 0; i < 9; i++) k = selesai(k);
      return k;
    };
    const a = main();
    expect(a.fase).toBe('selesai');
    expect([0, 1, 2]).toContain(a.pemenang);
    expect(main().pemenang).toBe(a.pemenang);
  });
});

describe('7.13 Peninjauan Kembali', () => {
  it('aksi yang sudah ditangkis Tidak! tetap bisa dipilih', () => {
    let k = siapkan(2, { kartuTambahan: true });
    bank(k, 1, ['u17']);
    tangan(k, 0, ['a19']);
    tangan(k, 1, ['a38', 't08']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a19', sasaran: 1 });
    k = jalan(k, 1, { jenis: 'tidak', kartu: 'a38' });
    expect(k.aksi).toBeNull();
    k = jalan(k, 0, { jenis: 'selesai' });
    expect(pilihanPK(k, 1).map((r) => r.nomor)).toEqual([1]);
    k = jalan(k, 1, { jenis: 'pk', kartu: 't08', nomor: 1 });
    expect(k.giliran).toBe(0);
    expect(k.pemain[1].tangan).toEqual(['a38']);
    expect(k.buangan.sort()).toEqual(['a19', 't08']);
  });
});
