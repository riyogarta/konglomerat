// Peninjauan Kembali atas kartu aksi yang dimainkan penerima pelunasan Surat Utang (7.6, 7.13).

import { describe, expect, it } from 'vitest';
import { bank, jalan, siapkan, surat, tangan, utang } from './bantu.js';
import { pilihanPK } from '../src/aturan/pk.js';

function palakLunasan() {
  let k = siapkan(3, { kartuTambahan: true });
  bank(k, 2, ['u17']);
  tangan(k, 1, ['a19']);
  tangan(k, 2, ['t08']);
  utang(k, 1, 0);
  k = jalan(k, 0, { jenis: 'selesai' });
  k = jalan(k, 1, { jenis: 'lunasi', kartu: 'a19', penerima: 0 });
  k = jalan(k, 0, { jenis: 'terima', cara: 'main', sasaran: 2 });
  k = jalan(k, 2, { jenis: 'bayar', kartu: ['u17'] });
  return jalan(k, 1, { jenis: 'selesai' });
}

describe('PK atas aksi dari pelunasan', () => {
  it('bisa dipilih', () => {
    const k = palakLunasan();
    expect(k.giliran).toBe(2);
    expect(pilihanPK(k, 2).map((r) => r.nomor)).toEqual([1]);
  });

  it('mundur ke giliran pemain yang melunasi, Surat Utang tetap lunas, tanpa peletakan tambahan', () => {
    let k = palakLunasan();
    k = jalan(k, 2, { jenis: 'pk', kartu: 't08', nomor: 1 });
    expect(k.tanya).toBeNull();
    expect(k.giliran).toBe(1);
    expect(k.fase).toBe('main');
    expect(k.diletakkan).toBe(1);
    expect(surat(k, 1, null)).toBe(3);
    expect(k.pemain[2].bank).toEqual(['u17']);
    expect(k.pemain[0].bank).toEqual([]);
    expect(k.pemain[1].tangan).toEqual(['u01', 'u02']);
    expect(k.pemain[2].tangan).toEqual([]);
    expect(k.dek[0]).toBe('u03');
    expect(k.buangan.sort()).toEqual(['a19', 't08']);
    expect(k.transit).toEqual([]);
  });
});
