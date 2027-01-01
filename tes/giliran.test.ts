// Giliran, tempat kartu, Surat Utang, dek habis, menang (7.1, 7.2, 7.3, 7.4, 7.6, 7.12).

import { describe, expect, it } from 'vitest';
import { ditolak, jalan, meja, siapkan, surat, tangan, utang } from './bantu.js';
import { permainanBaru } from '../src/aturan/mulai.js';

describe('7.2 persiapan', () => {
  it('tiap pemain 5 kartu dan 3 Surat Utang, pemain pertama mengambil 2', () => {
    const k = permainanBaru(['A', 'B', 'C'], { kartuTambahan: false, bebasGantiWarna: false }, 7, 1);
    expect(k.pemain[0].tangan.length).toBe(5);
    expect(k.pemain[1].tangan.length).toBe(7);
    expect(k.surat.length).toBe(9);
    expect(k.giliran).toBe(1);
  });
});

describe('7.3 urutan giliran', () => {
  it('ambil 2 kartu, atau 5 kalau tangan kosong', () => {
    let k = siapkan(3);
    tangan(k, 2, ['a01']);
    k = jalan(k, 0, { jenis: 'selesai' });
    expect(k.giliran).toBe(1);
    expect(k.pemain[1].tangan.length).toBe(5);
    k = jalan(k, 1, { jenis: 'selesai' });
    expect(k.pemain[2].tangan.length).toBe(3);
  });

  it('maksimal 3 kartu diletakkan', () => {
    let k = siapkan(2);
    tangan(k, 0, ['u01', 'u02', 'u03', 'u04']);
    for (const id of ['u01', 'u02', 'u03']) k = jalan(k, 0, { jenis: 'bank', kartu: id });
    expect(ditolak(k, 0, { jenis: 'bank', kartu: 'u04' })).toBe('Kamu sudah meletakkan 3 kartu.');
  });

  it('tangan lebih dari 7 harus dibuang sampai 7, pilihan sendiri', () => {
    let k = siapkan(2);
    tangan(k, 0, ['u01', 'u02', 'u03', 'u04', 'u05', 'u06', 'u07', 'u08', 'u09']);
    k = jalan(k, 0, { jenis: 'selesai' });
    expect(k.fase).toBe('buang');
    expect(ditolak(k, 0, { jenis: 'buang', kartu: ['u01'] })).toBe('Buang tepat 2 kartu.');
    k = jalan(k, 0, { jenis: 'buang', kartu: ['u01', 'u09'] });
    expect(k.pemain[0].tangan.length).toBe(7);
    expect(k.buangan).toEqual(['u01', 'u09']);
    expect(k.giliran).toBe(1);
  });

  it('bukan giliranmu: ditolak', () => {
    const k = siapkan(2);
    tangan(k, 1, ['u01']);
    expect(ditolak(k, 1, { jenis: 'bank', kartu: 'u01' })).toBe('Tunggu giliranmu.');
  });
});

describe('7.4 tempat kartu', () => {
  it('properti tidak pernah masuk bank', () => {
    const k = siapkan(2);
    tangan(k, 0, ['p01']);
    expect(ditolak(k, 0, { jenis: 'bank', kartu: 'p01' })).toBe('Properti tidak pernah masuk bank.');
  });

  it('aksi dan sewa boleh masuk bank sebagai uang', () => {
    let k = siapkan(2);
    tangan(k, 0, ['a19', 's01']);
    k = jalan(k, 0, { jenis: 'bank', kartu: 'a19' });
    k = jalan(k, 0, { jenis: 'bank', kartu: 's01' });
    expect(k.pemain[0].bank).toEqual(['a19', 's01']);
  });

  it('warna properti harus salah satu warna kartunya', () => {
    const k = siapkan(2);
    tangan(k, 0, ['d01']);
    expect(ditolak(k, 0, { jenis: 'properti', kartu: 'd01', warna: 'hijau' })).toBe('Warna itu tidak bisa dipilih untuk kartu ini.');
  });
});

describe('7.6 melunasi Surat Utang', () => {
  it('wajib dilunasi dulu, dihitung meletakkan kartu, penerima memainkannya', () => {
    let k = siapkan(2);
    utang(k, 1, 0);
    tangan(k, 1, ['u18', 'u01']);
    k = jalan(k, 0, { jenis: 'selesai' });
    expect(k.fase).toBe('lunasi');
    expect(ditolak(k, 1, { jenis: 'bank', kartu: 'u01' })).toBe('Lunasi dulu Surat Utangmu.');
    k = jalan(k, 1, { jenis: 'lunasi', kartu: 'u01', penerima: 0 });
    expect(k.diletakkan).toBe(1);
    expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'terima', kartu: 'u01' });
    k = jalan(k, 0, { jenis: 'terima', cara: 'bank' });
    expect(k.pemain[0].bank).toEqual(['u01']);
    expect(surat(k, 1, null)).toBe(3);
    expect(k.fase).toBe('main');
  });

  it('Giliran Lagi, Renovasi, Tidak!, dan PK dari pelunasan wajib masuk bank', () => {
    let k = siapkan(2, { kartuTambahan: true });
    utang(k, 1, 0, 2);
    tangan(k, 1, ['a38', 't08']);
    k = jalan(k, 0, { jenis: 'selesai' });
    k = jalan(k, 1, { jenis: 'lunasi', kartu: 'a38', penerima: 0 });
    expect(ditolak(k, 0, { jenis: 'terima', cara: 'main' })).toBe('Kartu ini wajib masuk bank.');
    k = jalan(k, 0, { jenis: 'terima', cara: 'bank' });
    expect(k.pemain[0].bank).toContain('a38');
  });

  it('Inflasi tidak bisa dipakai melunasi', () => {
    let k = siapkan(2, { kartuTambahan: true });
    utang(k, 1, 0);
    tangan(k, 1, ['t10', 'u01']);
    k = jalan(k, 0, { jenis: 'selesai' });
    expect(ditolak(k, 1, { jenis: 'lunasi', kartu: 't10', penerima: 0 })).toBe('Inflasi tidak bisa dipakai melunasi Surat Utang.');
  });

  it('properti serbaguna dari pelunasan: penerima memilih warnanya', () => {
    let k = siapkan(2);
    utang(k, 1, 0);
    tangan(k, 1, ['d03']);
    k = jalan(k, 0, { jenis: 'selesai' });
    k = jalan(k, 1, { jenis: 'lunasi', kartu: 'd03', penerima: 0 });
    k = jalan(k, 0, { jenis: 'terima', cara: 'properti', warna: 'kuning' });
    expect(k.pemain[0].meja[0]).toMatchObject({ warna: 'kuning', kartu: ['d03'] });
  });
});

describe('7.12 dek habis', () => {
  it('buangan dikocok menjadi dek baru', () => {
    let k = siapkan(2);
    tangan(k, 1, ['u01']);
    k.buangan = k.dek.splice(0, 10);
    k.dek = [];
    k = jalan(k, 0, { jenis: 'selesai' });
    expect(k.pemain[1].tangan.length).toBe(3);
    expect(k.dek.length).toBe(8);
    expect(k.buangan.length).toBe(0);
  });

  it('dek dan buangan kosong: ambil yang ada saja', () => {
    let k = siapkan(2);
    tangan(k, 1, ['u01']);
    k.dek = ['u02'];
    k = jalan(k, 0, { jenis: 'selesai' });
    expect(k.pemain[1].tangan).toEqual(['u01', 'u02']);
  });
});

describe('7.1 menang', () => {
  it('tiga set lengkap berbeda warna langsung menang', () => {
    let k = siapkan(2);
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    meja(k, 0, 'biru_tua', ['p21', 'p22']);
    meja(k, 0, 'layanan', ['p27']);
    tangan(k, 0, ['p28']);
    k = jalan(k, 0, { jenis: 'properti', kartu: 'p28', warna: 'layanan' });
    expect(k.pemenang).toBe(0);
    expect(k.fase).toBe('selesai');
  });

  it('dua set sewarna dihitung satu', () => {
    let k = siapkan(2);
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    meja(k, 0, 'cokelat', ['d05', 'b01']);
    meja(k, 0, 'layanan', ['p27']);
    tangan(k, 0, ['p28']);
    k = jalan(k, 0, { jenis: 'properti', kartu: 'p28', warna: 'layanan' });
    expect(k.pemenang).toBeNull();
  });

  it('Surat Utang yang belum lunas tidak menghalangi', () => {
    let k = siapkan(2);
    utang(k, 0, 1, 3);
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    meja(k, 0, 'biru_tua', ['p21', 'p22']);
    meja(k, 0, 'layanan', ['p27']);
    tangan(k, 0, ['p28']);
    k = jalan(k, 0, { jenis: 'properti', kartu: 'p28', warna: 'layanan' });
    expect(k.pemenang).toBe(0);
  });
});
