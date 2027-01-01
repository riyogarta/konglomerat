// Tahap 4: Batas Waktu dengan jam tiruan (kartu-dan-aturan.md 8, Opsi permainan) dan 15 detik PK (7.13).

import { describe, expect, it } from 'vitest';
import type { Keadaan } from '../src/aturan/keadaan.js';
import { bank, jalan, meja, siapkan, tangan } from './bantu.js';
import { buatRuang, gabung } from '../src/server/tunggu.js';
import { langkahPemain, putus, sambung } from '../src/server/permainan.js';
import { cekTenggat } from '../src/server/tenggat.js';
import { perbaruiWaktu, sisaWaktu, WAKTU_PK } from '../src/server/waktu.js';
import type { Ruang } from '../src/server/ruang.js';

/** Ruang berisi n manusia tersambung dengan keadaan permainan yang sudah disusun. */
function ruangMain(k: Keadaan, batas: number): Ruang {
  const r = buatRuang('ABCD', 3, 'A', 't0');
  r.kursi.length = 1;
  for (let i = 1; i < k.pemain.length; i++) {
    r.kursi.push({ ...r.kursi[0], jenis: 'kosong' });
    gabung(r, k.pemain[i].nama, `t${i}`);
  }
  r.opsi.batasWaktu = batas;
  r.tahap = 'main';
  r.keadaan = k;
  perbaruiWaktu(r, 0);
  return r;
}

const B = 180;
const MS = B * 1000;

describe('Batas Waktu', () => {
  it('tanpa batas waktu: tidak ada yang dipilihkan', () => {
    const r = ruangMain(siapkan(2), 0);
    expect(cekTenggat(r, 10 ** 9).jalan).toBe(false);
    expect(sisaWaktu(r, 0, 0)).toBeNull();
  });

  it('waktu habis: giliran selesai otomatis', () => {
    const k = siapkan(2);
    tangan(k, 0, ['u01', 'u02']);
    const r = ruangMain(k, B);
    expect(sisaWaktu(r, 0, 1000)).toBe(MS - 1000);
    expect(sisaWaktu(r, 1, 1000)).toBeNull();
    expect(cekTenggat(r, MS - 1).jalan).toBe(false);
    const h = cekTenggat(r, MS);
    expect(h.jalan).toBe(true);
    expect(r.keadaan!.giliran).toBe(1);
    expect(r.keadaan!.pemain[0].tangan).toEqual(['u01', 'u02']);
    expect(h.kabar.map((x) => x.teks)).toContain('Waktu A habis, giliran selesai.');
    // Giliran baru mendapat waktu penuh lagi.
    expect(sisaWaktu(r, 1, MS)).toBe(MS);
  });

  it('waktu habis dengan lebih dari 7 kartu: server juga membuang', () => {
    const k = siapkan(2);
    tangan(k, 0, ['u01', 'u02', 'u03', 'u04', 'u05', 'u06', 'u07', 'u08', 'u09']);
    const r = ruangMain(k, B);
    expect(cekTenggat(r, MS).jalan).toBe(true);
    expect(r.keadaan!.fase).toBe('buang');
    expect(cekTenggat(r, MS).jalan).toBe(true);
    expect(r.keadaan!.giliran).toBe(1);
    expect(r.keadaan!.pemain[0].tangan.length).toBe(7);
  });

  it('waktu habis saat masih harus melunasi: sisa Surat Utang terbawa', () => {
    const k = siapkan(2);
    tangan(k, 0, ['u01']);
    k.surat.find((u) => u.pemilik === 0)!.pemegang = 1;
    k.fase = 'lunasi';
    const r = ruangMain(k, B);
    expect(cekTenggat(r, MS).jalan).toBe(true);
    expect(r.keadaan!.giliran).toBe(1);
    expect(r.keadaan!.surat.filter((u) => u.pemilik === 0 && u.pemegang === 1).length).toBe(1);
  });

  it('pembayaran otomatis: bank dulu dengan kelebihan sekecil mungkin, tanpa Tidak!', () => {
    const k = siapkan(2);
    tangan(k, 0, ['a19']);
    bank(k, 1, ['u15', 'u13', 'u09', 'u01']);
    meja(k, 1, 'merah', ['p12']);
    tangan(k, 1, ['a38']);
    const r = ruangMain(k, B);
    expect(langkahPemain(r, 0, { jenis: 'main', kartu: 'a19', sasaran: 1 }, 50_000).ok).toBe(true);
    expect(r.keadaan!.tanya).toMatchObject({ kursi: 1, jenis: 'bayar' });
    // Jam giliran berhenti selama lawan menjawab; lawan mendapat waktunya sendiri.
    expect(sisaWaktu(r, 0, 60_000)).toBeNull();
    expect(sisaWaktu(r, 1, 60_000)).toBe(MS - 10_000);
    expect(cekTenggat(r, 50_000 + MS - 1).jalan).toBe(false);
    expect(cekTenggat(r, 50_000 + MS).jalan).toBe(true);
    const p1 = r.keadaan!.pemain[1];
    expect(p1.bank).toEqual(['u09']);
    expect(p1.tangan).toEqual(['a38']);
    expect(p1.meja[0].kartu).toEqual(['p12']);
    expect([...r.keadaan!.pemain[0].bank].sort()).toEqual(['u01', 'u13', 'u15']);
    // Jam giliran jalan lagi dengan sisanya.
    expect(sisaWaktu(r, 0, 50_000 + MS)).toBe(MS - 50_000);
  });

  it('pembayaran otomatis: properti di luar set lengkap sebelum set lengkap', () => {
    const k = siapkan(2);
    tangan(k, 0, ['a19']);
    // Tagihan 10: bank 5, lalu merah (belum lengkap) 3 + 3. Set cokelat tetap utuh.
    bank(k, 1, ['u15']);
    meja(k, 1, 'cokelat', ['p01', 'p02']);
    meja(k, 1, 'merah', ['p12', 'p13']);
    const r = ruangMain(k, B);
    langkahPemain(r, 0, { jenis: 'main', kartu: 'a19', sasaran: 1 }, 0);
    expect(cekTenggat(r, MS).jalan).toBe(true);
    const p1 = r.keadaan!.pemain[1];
    expect(p1.bank).toEqual([]);
    expect(p1.meja.find((g) => g.warna === 'cokelat')!.kartu.length).toBe(2);
    expect(p1.meja.some((g) => g.warna === 'merah')).toBe(false);
  });

  it('Tidak! tidak dipakai saat waktu habis', () => {
    const k = siapkan(2);
    meja(k, 1, 'merah', ['p12']);
    tangan(k, 0, ['a07']);
    tangan(k, 1, ['a38']);
    const r = ruangMain(k, B);
    langkahPemain(r, 0, { jenis: 'main', kartu: 'a07' }, 0);
    langkahPemain(r, 0, { jenis: 'pilih', properti: 'p12', bank: null }, 0);
    expect(r.keadaan!.tanya).toMatchObject({ kursi: 1, jenis: 'tidak' });
    expect(cekTenggat(r, MS).jalan).toBe(true);
    expect(r.keadaan!.pemain[1].tangan).toEqual(['a38']);
    expect(r.keadaan!.pemain[0].meja.flatMap((g) => g.kartu)).toEqual(['p12']);
  });

  it('pembatalan PK: 15 detik, juga tanpa Batas Waktu', () => {
    let k = siapkan(3, { kartuTambahan: true });
    bank(k, 2, ['u17']);
    tangan(k, 0, ['a19']);
    tangan(k, 1, ['t08']);
    tangan(k, 2, ['t09']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a19', sasaran: 2 });
    k = jalan(k, 2, { jenis: 'bayar', kartu: ['u17'] });
    k = jalan(k, 0, { jenis: 'selesai' });
    const r = ruangMain(k, 0);
    langkahPemain(r, 1, { jenis: 'pk', kartu: 't08', nomor: 1 }, 1000);
    expect(r.keadaan!.tanya).toMatchObject({ jenis: 'balasPK' });
    expect(sisaWaktu(r, 2, 1000)).toBe(WAKTU_PK);
    expect(cekTenggat(r, 1000 + WAKTU_PK - 1).jalan).toBe(false);
    expect(cekTenggat(r, 1000 + WAKTU_PK).jalan).toBe(true);
    expect(r.keadaan!.pk).toBeNull();
    expect(r.keadaan!.pemain[2].tangan).toEqual(['t09']);
  });

  it('permainan berhenti sementara: waktu tidak berjalan, lalu digeser', () => {
    const k = siapkan(2);
    tangan(k, 0, ['u01']);
    const r = ruangMain(k, B);
    putus(r, 0, 10_000);
    putus(r, 1, 10_000);
    expect(cekTenggat(r, 10 * MS).jalan).toBe(false);
    sambung(r, 0, 10 * MS);
    expect(sisaWaktu(r, 0, 10 * MS)).toBe(MS - 10_000);
  });
});
