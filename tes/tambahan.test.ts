// Kartu tambahan (7.13). t01-t02 Masuk Penjara, t03-t04 Operasi Tangkap Tangan,
// t05-t07 Ulang Tahun, t08-t09 Peninjauan Kembali, t10 Inflasi.

import { describe, expect, it } from 'vitest';
import { bank, ditolak, jalan, meja, siapkan, tangan } from './bantu.js';

const T = { kartuTambahan: true };

describe('Masuk Penjara', () => {
  it('giliran sasaran berikutnya dilewati seluruhnya', () => {
    let k = siapkan(2, T);
    tangan(k, 0, ['t01']);
    tangan(k, 1, ['u01']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't01', sasaran: 1 });
    expect(k.pemain[1].penjara).toBe(1);
    k = jalan(k, 0, { jenis: 'selesai' });
    expect(k.giliran).toBe(0);
    expect(k.pemain[1].tangan).toEqual(['u01']);
    expect(k.pemain[1].penjara).toBe(0);
  });

  it('bisa ditangkis Tidak!', () => {
    let k = siapkan(2, T);
    tangan(k, 0, ['t01']);
    tangan(k, 1, ['a38']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't01', sasaran: 1 });
    k = jalan(k, 1, { jenis: 'tidak', kartu: 'a38' });
    expect(k.pemain[1].penjara).toBe(0);
  });
});

describe('Operasi Tangkap Tangan', () => {
  it('syarat: dua set lengkap dan bank tidak kosong (bank kosong ditolak)', () => {
    const k = siapkan(2, T);
    meja(k, 1, 'cokelat', ['p01', 'p02']);
    meja(k, 1, 'biru_tua', ['p21', 'p22']);
    tangan(k, 0, ['t03']);
    expect(ditolak(k, 0, { jenis: 'main', kartu: 't03', sasaran: 1 })).toBe(
      'Lawan itu belum punya dua set lengkap dan uang di bank.',
    );
  });

  it('revisi 2 no. 26: dua set lengkap sewarna (dua set Kuning) memenuhi syarat', () => {
    let k = siapkan(2, T);
    meja(k, 1, 'kuning', ['p15', 'p16', 'p17']);
    meja(k, 1, 'kuning', ['d03', 'd04', 'b01']);
    bank(k, 1, ['u01']);
    tangan(k, 0, ['t03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't03', sasaran: 1 });
    if (k.tanya?.jenis === 'tidak') k = jalan(k, 1, { jenis: 'lewat' });
    expect(k.pemain[1].meja).toEqual([]);
    expect(k.pemain[1].bank).toEqual([]);
    expect(k.pemain[1].penjara).toBe(1);
  });

  it('revisi 2 no. 26: satu set lengkap saja tetap ditolak', () => {
    const k = siapkan(2, T);
    meja(k, 1, 'kuning', ['p15', 'p16', 'p17']);
    meja(k, 1, 'kuning', ['d03', 'd04']);
    bank(k, 1, ['u01']);
    tangan(k, 0, ['t03']);
    expect(ditolak(k, 0, { jenis: 'main', kartu: 't03', sasaran: 1 })).toBe(
      'Lawan itu belum punya dua set lengkap dan uang di bank.',
    );
  });

  it('semua kartu sasaran dibuang, Inflasi di tangan dihitung terjadi, sasaran masuk penjara', () => {
    let k = siapkan(2, T);
    meja(k, 1, 'cokelat', ['p01', 'p02']);
    meja(k, 1, 'biru_tua', ['p21', 'p22'], 'a28');
    bank(k, 1, ['u01']);
    tangan(k, 1, ['t10', 'u02']);
    tangan(k, 0, ['t03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't03', sasaran: 1 });
    const p = k.pemain[1];
    expect([p.meja, p.bank, p.tangan]).toEqual([[], [], []]);
    expect(p.penjara).toBe(1);
    expect(k.buangan).toEqual(expect.arrayContaining(['p01', 'p02', 'p21', 'p22', 'a28', 'u01', 'u02', 't03']));
    expect(k.inflasi).toBe(1);
    expect(k.dek).toContain('t10');
  });
});

describe('Ulang Tahun', () => {
  it('tagihan 3 ditambah 3 per set lengkap (maksimal 2), lalu sasaran memberi satu kartu bank', () => {
    let k = siapkan(2, T);
    meja(k, 1, 'cokelat', ['p01', 'p02']);
    bank(k, 1, ['u17', 'u01']);
    tangan(k, 0, ['t05']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't05' });
    expect(k.aksi!.tagihan['1']).toBe(6);
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['u17'] });
    expect(k.tanya).toMatchObject({ kursi: 1, jenis: 'beri' });
    k = jalan(k, 1, { jenis: 'beri', kartu: 'u01' });
    expect(k.pemain[0].bank.sort()).toEqual(['u01', 'u17']);
    expect(k.aksi).toBeNull();
  });

  it('tiga set lengkap tetap ditagih 9', () => {
    let k = siapkan(2, T);
    meja(k, 1, 'cokelat', ['p01', 'p02']);
    meja(k, 1, 'biru_tua', ['p21', 'p22']);
    meja(k, 1, 'layanan', ['p27', 'p28']);
    k.pemain[1].meja.pop();
    meja(k, 1, 'merah', ['p12', 'p13', 'p14']);
    bank(k, 1, ['u18']);
    tangan(k, 0, ['t05']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't05' });
    expect(k.aksi!.tagihan['1']).toBe(9);
  });
});

describe('Peninjauan Kembali', () => {
  function palak() {
    let k = siapkan(2, T);
    bank(k, 1, ['u17']);
    tangan(k, 0, ['a19']);
    tangan(k, 1, ['t08']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a19', sasaran: 1 });
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['u17'] });
    return jalan(k, 0, { jenis: 'selesai' });
  }

  it('permainan mundur ke sebelum aksi lawan, pelaku lanjut tanpa mengambil kartu', () => {
    let k = palak();
    expect(k.giliran).toBe(1);
    k = jalan(k, 1, { jenis: 'pk', kartu: 't08', nomor: 1 });
    expect(k.tanya).toBeNull();
    expect(k.giliran).toBe(0);
    expect(k.diletakkan).toBe(1);
    expect(k.pemain[1].bank).toEqual(['u17']);
    expect(k.pemain[0].bank).toEqual([]);
    expect(k.pemain[0].tangan).toEqual([]);
    expect(k.buangan.sort()).toEqual(['a19', 't08']);
  });

  it('dibalas PK lagi: jumlah genap, tidak terjadi apa-apa', () => {
    let k = palak();
    tangan(k, 0, ['t09']);
    k = jalan(k, 1, { jenis: 'pk', kartu: 't08', nomor: 1 });
    expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'balasPK' });
    k = jalan(k, 0, { jenis: 'balasPK', kartu: 't09' });
    expect(k.tanya).toBeNull();
    expect(k.giliran).toBe(1);
    expect(k.pemain[0].bank).toEqual(['u17']);
    expect(k.buangan).toEqual(expect.arrayContaining(['t08', 't09']));
    expect(k.diletakkan).toBe(1);
  });

  it('hanya sebagai kartu pertama yang diletakkan', () => {
    let k = palak();
    const u = k.pemain[1].tangan.find((id) => id !== 't08' && !id.startsWith('p'))!;
    k = jalan(k, 1, { jenis: 'bank', kartu: u });
    expect(ditolak(k, 1, { jenis: 'pk', kartu: 't08', nomor: 1 })).toBe(
      'Peninjauan Kembali hanya bisa dimainkan sebagai kartu pertama yang kamu letakkan.',
    );
  });

  it('tidak bisa memilih aksi sebelum Inflasi terakhir', () => {
    let k = siapkan(2, T);
    bank(k, 1, ['u17']);
    tangan(k, 0, ['a19', 't10']);
    tangan(k, 1, ['t08']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a19', sasaran: 1 });
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['u17'] });
    k = jalan(k, 0, { jenis: 'main', kartu: 't10' });
    k = jalan(k, 0, { jenis: 'selesai' });
    expect(ditolak(k, 1, { jenis: 'pk', kartu: 't08', nomor: 1 })).toBe(
      'Peninjauan Kembali hanya bisa dimainkan sebagai kartu pertama yang kamu letakkan.',
    );
  });
});

describe('Inflasi', () => {
  it('menarik satu properti dan satu kartu bank dari tiap lawan kembali ke dek, tidak bisa ditangkis', () => {
    let k = siapkan(2, T);
    meja(k, 1, 'merah', ['p12']);
    bank(k, 1, ['u01']);
    tangan(k, 1, ['a38']);
    tangan(k, 0, ['t10']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't10' });
    k = jalan(k, 0, { jenis: 'pilih', properti: 'p12', bank: 'u01' });
    expect(k.tanya).toBeNull();
    expect(k.pemain[1].meja).toEqual([]);
    expect(k.pemain[1].bank).toEqual([]);
    expect(k.pemain[1].tangan).toEqual(['a38']);
    expect(k.dek).toEqual(expect.arrayContaining(['p12', 'u01', 't10']));
    expect(k.inflasi).toBe(1);
  });

  it('tidak bisa masuk bank', () => {
    const k = siapkan(2, T);
    tangan(k, 0, ['t10']);
    expect(ditolak(k, 0, { jenis: 'bank', kartu: 't10' })).toBe('Inflasi tidak bisa disimpan di bank.');
  });

  it('setelah terjadi ketiga kalinya, kartu keluar dari permainan', () => {
    let k = siapkan(2, T);
    k.inflasi = 2;
    tangan(k, 0, ['t10']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't10' });
    expect(k.inflasi).toBe(3);
    expect(k.keluar).toEqual(['t10']);
    expect(k.dek).not.toContain('t10');
  });

  it('dibuang karena tangan lebih dari 7 tetap dihitung terjadi', () => {
    let k = siapkan(2, T);
    tangan(k, 0, ['t10', 'u01', 'u02', 'u03', 'u04', 'u05', 'u06', 'u07']);
    k = jalan(k, 0, { jenis: 'selesai' });
    k = jalan(k, 0, { jenis: 'buang', kartu: ['t10'] });
    expect(k.inflasi).toBe(1);
    expect(k.buangan).not.toContain('t10');
    expect(k.dek).toContain('t10');
  });
});
