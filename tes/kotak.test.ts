// Revisi 2 nomor 5 (keputusan pemilik pengganti rancangan lama): kotak pemberitahuan untuk pemain
// yang hartanya diambil. Kotak muncul saat efeknya terjadi; permainan tidak menunggu OK, hanya
// giliran korban sendiri yang tertahan sampai OK (atau 20 detik), tanpa mengurangi Batas Waktunya.

import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Keadaan } from '../src/aturan/keadaan.js';
import { langkahSah } from '../src/aturan/sah.js';
import { pandangan } from '../src/bot/pandangan.js';
import { bank, jalan, meja, siapkan, tangan } from './bantu.js';
import { aturJumlahKursi, buatRuang, gabung, isiBot } from '../src/server/tunggu.js';
import { botDitunggu, cekPutus, gantiBot, langkahBot, langkahPemain, pasangKeadaan, putus, TENGGANG_PUTUS } from '../src/server/permainan.js';
import { cekTenggat } from '../src/server/tenggat.js';
import { perbaruiWaktu, sisaWaktu, tenggatBerikut } from '../src/server/waktu.js';
import { cekKotak, kotakTerbuka, okKotak, TEKS_TAHAN, WAKTU_KOTAK } from '../src/server/kotak.js';
import { mejaTampil } from '../src/server/tampil.js';
import { Lobi, type Sambungan } from '../src/server/lobi.js';
import type { PesanServer } from '../src/server/pesan.js';
import type { Ruang } from '../src/server/ruang.js';

/** Ruang dengan manusia di semua kursi kecuali `bot`, berisi keadaan k. */
function ruangMain(k: Keadaan, batas = 0, bot: number[] = []): Ruang {
  const r = buatRuang('ABCD', 3, k.pemain[0].nama, 't0');
  aturJumlahKursi(r, 0, k.pemain.length);
  for (let i = 1; i < k.pemain.length; i++) {
    if (bot.includes(i)) isiBot(r, 0, i);
    else gabung(r, k.pemain[i].nama, `t${i}`);
  }
  r.opsi.batasWaktu = batas;
  r.tahap = 'main';
  r.keadaan = k;
  perbaruiWaktu(r, 0);
  return r;
}

/** Kursi 0 merazia kartu uang di tangan kursi 1. */
function keadaanRazia(n = 3): Keadaan {
  const k = siapkan(n);
  tangan(k, 0, ['a25']);
  tangan(k, 1, ['u05', 'u01', 'p01']);
  return jalan(k, 0, { jenis: 'main', kartu: 'a25', sasaran: 1, jenisTangan: 'uang' });
}

/** Kursi 0 menukar bank dengan kursi 1. */
function keadaanTukar(k = siapkan(2)): Keadaan {
  tangan(k, 0, ['a17', 'u02']);
  bank(k, 0, ['u01']);
  bank(k, 1, ['u12', 'u13']);
  return jalan(k, 0, { jenis: 'main', kartu: 'a17', sasaran: 1 });
}

describe('kotak hanya untuk korban, dengan teks yang menyebut persis apa yang hilang', () => {
  it('Razia: kotak untuk korban saja, tanpa isi tangan', () => {
    const k = keadaanRazia();
    expect(k.kotak).toEqual([{ kursi: 1, nomor: 1, teks: '@0 merazia tanganmu dengan Razia: 2 kartu uang di tanganmu pindah ke tangan @0.' }]);
    expect(pandangan(k, 1).kotak).toHaveLength(1);
    expect(pandangan(k, 0).kotak).toEqual([]);
    expect(pandangan(k, 2).kotak).toEqual([]);
    // Pemain lain tidak tahu siapa yang punya kotak, dan isi tangan tidak pernah disebut.
    expect(JSON.stringify(pandangan(k, 2))).not.toMatch(/tanganmu|ditungguKotak/);
    expect(k.kotak![0].teks).not.toMatch(/u05|u01|Keping/);
  });

  it('Tukar Paksa: teks menyebut isi bank yang hilang dan yang didapat', () => {
    const k = keadaanTukar();
    expect(pandangan(k, 1).kotak).toHaveLength(1);
    expect(pandangan(k, 0).kotak).toEqual([]);
    expect(k.kotak![0].teks).toMatch(/^@0 menukar bankmu dengan Tukar Paksa: bankmu \(\d+ Keping\) pindah ke @0, kamu mendapat bank @0 \(1 Keping\)\.$/);
  });

  it('ditangkis dengan Tidak!: tidak ada kotak', () => {
    let k = siapkan(2);
    meja(k, 1, 'merah', ['p12']);
    tangan(k, 0, ['a07']);
    tangan(k, 1, ['a38']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a07' });
    k = jalan(k, 0, { jenis: 'pilih', properti: 'p12', bank: null });
    k = jalan(k, 1, { jenis: 'tidak', kartu: 'a38' });
    expect(k.aksi).toBeNull();
    expect(k.pemain[1].meja[0].kartu).toEqual(['p12']);
    expect(k.kotak).toEqual([]);
  });

  it('tidak ada yang hilang: Razia jenis yang tidak ada, tidak ada kotak', () => {
    let k = siapkan(2);
    tangan(k, 0, ['a25']);
    tangan(k, 1, ['p01']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a25', sasaran: 1, jenisTangan: 'uang' });
    expect(k.kotak).toEqual([]);
  });

  it('Masuk Penjara, Akuisisi Paksa, Rampok: nama properti, warna, dan jumlah Keping disebut', () => {
    let k = siapkan(3, { kartuTambahan: true });
    tangan(k, 0, ['t01', 'a01', 'a12']);
    meja(k, 2, 'cokelat', ['p01', 'p02']);
    bank(k, 1, ['u05']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't01', sasaran: 1 });
    k = jalan(k, 0, { jenis: 'main', kartu: 'a01', sasaran: 2, kelompok: k.pemain[2].meja[0].id });
    k = jalan(k, 0, { jenis: 'main', kartu: 'a12' });
    k = jalan(k, 0, { jenis: 'pilih', properti: null, bank: 'u05' });
    const p1 = k.pemain[0].meja[0].kartu.map((id) => id);
    expect(p1).toEqual(['p01', 'p02']);
    expect(k.kotak!.map((x) => [x.kursi, x.teks])).toEqual([
      [1, '@0 memasukkanmu ke penjara dengan Masuk Penjara: giliranmu berikutnya dilewati.'],
      [2, expect.stringMatching(/^@0 mengakuisisi set lengkap Cokelat milikmu dengan Akuisisi Paksa: .+ dan .+ pindah ke @0\.$/)],
      [1, '@0 merampok bankmu dengan Rampok: kartu 2 Keping pindah ke bank @0.'],
    ]);
  });

  it('Akuisisi Properti, Akuisisi Warna, Utang Paksa, Inflasi, OTT, tagihan tanpa harta', () => {
    let k = siapkan(2, { kartuTambahan: true });
    tangan(k, 0, ['a07', 'a04', 'a22', 't10', 'a19']);
    meja(k, 1, 'merah', ['p12']);
    meja(k, 1, 'cokelat', ['p01']);
    meja(k, 1, 'kuning', ['p15']);
    bank(k, 1, ['u05']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a07' });
    k = jalan(k, 0, { jenis: 'pilih', properti: 'p12', bank: null });
    k = jalan(k, 0, { jenis: 'main', kartu: 'a04', warna: 'cokelat' });
    k = jalan(k, 0, { jenis: 'selesai' });
    const teks = k.kotak!.map((x) => x.teks);
    expect(teks[0]).toMatch(/^@0 mengakuisisi .+ \(Merah\) milikmu dengan Akuisisi Properti\.$/);
    expect(teks[1]).toMatch(/^@0 mengakuisisi semua properti Cokelat milikmu dengan Akuisisi Warna: .+ pindah ke @0\.$/);

    // Giliran berikutnya kursi 0 lagi (dua pemain): Utang Paksa, Inflasi, lalu Palak tanpa harta.
    k.giliran = 0;
    k.fase = 'main';
    k.diletakkan = 0;
    k.kotak = [];
    k = jalan(k, 0, { jenis: 'main', kartu: 'a22', sasaran: 1 });
    k = jalan(k, 0, { jenis: 'main', kartu: 't10' });
    k = jalan(k, 0, { jenis: 'pilih', properti: 'p15', bank: 'u05' });
    expect(k.kotak!.map((x) => x.teks)).toEqual([
      '@0 mengambil satu Surat Utangmu dengan Utang Paksa: Surat Utang itu sekarang dipegang @0.',
      expect.stringMatching(/^@0 memainkan Inflasi: .+ \(Kuning\) milikmu dan kartu 2 Keping dari bankmu kembali ke dek\.$/),
    ]);
    k.diletakkan = 0;
    k.kotak = [];
    k = jalan(k, 0, { jenis: 'main', kartu: 'a19', sasaran: 1 });
    expect(k.kotak!.map((x) => x.teks)).toEqual([
      '@0 menagihmu 10 Keping dengan Palak. Kamu tidak punya harta untuk membayar, jadi satu Surat Utangmu sekarang dipegang @0.',
    ]);
  });

  it('Operasi Tangkap Tangan: jumlah yang dibuang disebut', () => {
    let k = siapkan(2, { kartuTambahan: true });
    tangan(k, 0, ['t03']);
    meja(k, 1, 'cokelat', ['p01', 'p02']);
    meja(k, 1, 'biru_tua', ['p21', 'p22']);
    bank(k, 1, ['u05']);
    tangan(k, 1, ['u01']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't03', sasaran: 1 });
    expect(k.kotak!.map((x) => x.teks)).toEqual([
      '@0 memainkan Operasi Tangkap Tangan kepadamu: semua kartumu dibuang (4 properti di meja, 2 Keping di bank, dan 1 kartu di tangan) dan kamu masuk penjara.',
    ]);
  });

  it('PK: giliran yang terhapus diberi tahu, kotak dari kejadian yang dibatalkan hilang', () => {
    let k = siapkan(3, { kartuTambahan: true });
    tangan(k, 0, ['a12']);
    bank(k, 1, ['u05']);
    bank(k, 2, ['u06']);
    tangan(k, 2, ['t08']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a12' });
    k = jalan(k, 0, { jenis: 'pilih', properti: null, bank: 'u05' });
    k = jalan(k, 0, { jenis: 'pilih', properti: null, bank: 'u06' });
    expect(k.kotak!.map((x) => x.kursi)).toEqual([1, 2]);
    k = jalan(k, 0, { jenis: 'selesai' });
    k = jalan(k, 1, { jenis: 'selesai' });
    k = jalan(k, 2, { jenis: 'pk', kartu: 't08', nomor: 1 });
    expect(k.giliran).toBe(0);
    expect(k.pemain[1].bank).toEqual(['u05']);
    expect(k.kotak!.map((x) => x.kursi)).toEqual([1]);
    expect(k.kotak![0].teks).toMatch(/^@2 memainkan Peninjauan Kembali! .*giliranmu terhapus\.$/);
    // Nomor kotak tetap naik, supaya layar tidak mengira kotak baru sudah di-OK.
    expect(k.kotak![0].nomor).toBe(3);
  });
});

describe('kotak langsung muncul, permainan tidak menunggu', () => {
  it('Rampok: korban pertama melihat kotaknya sebelum korban berikutnya diproses', () => {
    const k = siapkan(3);
    tangan(k, 0, ['a12']);
    bank(k, 1, ['u05']);
    bank(k, 2, ['u06']);
    const r = ruangMain(k);
    expect(langkahPemain(r, 0, { jenis: 'main', kartu: 'a12' }, 0).ok).toBe(true);
    expect(langkahPemain(r, 0, { jenis: 'pilih', properti: null, bank: 'u05' }, 1000).ok).toBe(true);
    // Aksi masih berjalan (pelaku memilih untuk korban kedua), kotak korban pertama sudah ada.
    expect(r.keadaan!.aksi).not.toBeNull();
    const m1 = mejaTampil(r, 1, 1000)!;
    expect(m1.pandangan.kotak!.map((x) => x.teks)).toEqual(['@0 merampok bankmu dengan Rampok: kartu 2 Keping pindah ke bank @0.']);
    expect(m1.sisaKotak).toBe(WAKTU_KOTAK);
    expect(mejaTampil(r, 2, 1000)!.pandangan.kotak).toEqual([]);
    // Pelaku tidak tertahan kotak korban.
    expect(mejaTampil(r, 0, 1000)!.sah.length).toBeGreaterThan(0);
    expect(langkahPemain(r, 0, { jenis: 'pilih', properti: null, bank: 'u06' }, 2000).ok).toBe(true);
    expect(r.keadaan!.kotak!.map((x) => x.kursi)).toEqual([1, 2]);
  });

  it('bot tetap melangkah, pemain lain tidak ditolak, tidak ada "Menunggu"', () => {
    const k0 = siapkan(3);
    k0.giliran = 2;
    tangan(k0, 2, ['a17', 'u02', 'u03']);
    bank(k0, 2, ['u01']);
    bank(k0, 0, ['u12']);
    const k = jalan(k0, 2, { jenis: 'main', kartu: 'a17', sasaran: 0 });
    const r = ruangMain(siapkan(3), 0, [2]);
    pasangKeadaan(r, k, 1000);
    expect(kotakTerbuka(r, 0)).toBe(true);
    expect(botDitunggu(r)).toBe(2);
    expect(langkahBot(r, 1000, 0).jalan).toBe(true);
    // Pemain lain yang bukan korban tidak ditolak karena kotak kursi 0.
    expect(langkahPemain(r, 1, { jenis: 'selesai' }, 2000)).not.toEqual({ ok: false, alasan: TEKS_TAHAN });
    expect(JSON.stringify(mejaTampil(r, 1, 2000))).not.toMatch(/Menunggu|ditungguKotak/);
    expect(mejaTampil(r, 1, 2000)!.sisaKotak).toBeNull();
    expect(okKotak(r, 1, 2000).ok).toBe(false);
    expect(okKotak(r, 0, 2000).ok).toBe(true);
    expect(kotakTerbuka(r, 0)).toBe(false);
  });

  it('Batas Waktu pemain lain tetap berjalan dan habis seperti biasa selama kotak terbuka', () => {
    const MS = 180_000;
    const k = siapkan(3);
    tangan(k, 0, ['a12']);
    bank(k, 1, ['u05']);
    const r = ruangMain(k, 180);
    expect(langkahPemain(r, 0, { jenis: 'main', kartu: 'a12' }, 0).ok).toBe(true);
    expect(langkahPemain(r, 0, { jenis: 'pilih', properti: null, bank: 'u05' }, 0).ok).toBe(true);
    expect(kotakTerbuka(r, 1)).toBe(true);
    expect(sisaWaktu(r, 0, 10_000)).toBe(MS - 10_000);
    expect(tenggatBerikut(r)).toBe(WAKTU_KOTAK);
    // Waktu kursi 0 habis: server mengakhiri gilirannya walaupun kotak kursi 1 belum di-OK.
    while (cekTenggat(r, MS).jalan);
    expect(r.keadaan!.giliran).toBe(1);
  });

  it('OK otomatis setelah 20 detik: kotak hilang dari keadaan', () => {
    const r = ruangMain(siapkan(2));
    pasangKeadaan(r, keadaanTukar(), 5000);
    expect(mejaTampil(r, 1, 5000)!.sisaKotak).toBe(WAKTU_KOTAK);
    expect(mejaTampil(r, 1, 5000)!.pandangan.kotak).toHaveLength(1);
    expect(tenggatBerikut(r)).toBe(5000 + WAKTU_KOTAK);
    expect(cekKotak(r, 5000 + WAKTU_KOTAK - 1)).toBe(false);
    expect(cekKotak(r, 5000 + WAKTU_KOTAK)).toBe(true);
    expect(r.keadaan!.kotak).toEqual([]);
    expect(tenggatBerikut(r)).toBeNull();
    expect(mejaTampil(r, 1, 5000 + WAKTU_KOTAK)!.sisaKotak).toBeNull();
  });

  it('dua kejadian untuk korban yang sama: satu kotak, satu OK, hitung mundur dari kejadian terakhir', () => {
    const k = siapkan(3, { kartuTambahan: true });
    tangan(k, 0, ['t01', 'a12']);
    bank(k, 1, ['u05']);
    const r = ruangMain(k);
    expect(langkahPemain(r, 0, { jenis: 'main', kartu: 't01', sasaran: 1 }, 1000).ok).toBe(true);
    expect(mejaTampil(r, 1, 1000)!.sisaKotak).toBe(WAKTU_KOTAK);
    expect(langkahPemain(r, 0, { jenis: 'main', kartu: 'a12' }, 5000).ok).toBe(true);
    expect(langkahPemain(r, 0, { jenis: 'pilih', properti: null, bank: 'u05' }, 6000).ok).toBe(true);
    const m = mejaTampil(r, 1, 6000)!;
    expect(m.pandangan.kotak!.map((x) => x.teks)).toEqual([
      '@0 memasukkanmu ke penjara dengan Masuk Penjara: giliranmu berikutnya dilewati.',
      '@0 merampok bankmu dengan Rampok: kartu 2 Keping pindah ke bank @0.',
    ]);
    expect(m.sisaKotak).toBe(WAKTU_KOTAK);
    // Tenggat kejadian pertama sudah lewat, tetapi kotaknya tetap terbuka sampai 20 detik dari yang terakhir.
    expect(cekKotak(r, 1000 + WAKTU_KOTAK)).toBe(false);
    expect(kotakTerbuka(r, 1)).toBe(true);
    // Satu OK menutup semuanya.
    expect(okKotak(r, 1, 7000, m.pandangan.kotak!.at(-1)!.nomor).ok).toBe(true);
    expect(r.keadaan!.kotak).toEqual([]);
  });

  it('pertanyaan ke korban menutup kotaknya; teksnya ikut di pandangan sampai pertanyaan selesai', () => {
    const k = siapkan(2);
    tangan(k, 0, ['a12', 'a19']);
    bank(k, 1, ['u05', 'u12']);
    const r = ruangMain(k);
    langkahPemain(r, 0, { jenis: 'main', kartu: 'a12' }, 0);
    expect(langkahPemain(r, 0, { jenis: 'pilih', properti: null, bank: 'u05' }, 0).ok).toBe(true);
    expect(kotakTerbuka(r, 1)).toBe(true);
    expect(langkahPemain(r, 0, { jenis: 'main', kartu: 'a19', sasaran: 1 }, 1000).ok).toBe(true);
    // Kursi 1 ditanya membayar Palak: kotaknya dianggap OK, tidak menghalangi menjawab.
    expect(kotakTerbuka(r, 1)).toBe(false);
    const m = mejaTampil(r, 1, 1000)!;
    expect(m.pandangan.tanya?.jenis).toBe('bayar');
    expect(m.pandangan.kotak).toEqual([expect.objectContaining({ tanya: true, teks: '@0 merampok bankmu dengan Rampok: kartu 2 Keping pindah ke bank @0.' })]);
    expect(m.sisaKotak).toBeNull();
    expect(m.sah.length).toBeGreaterThan(0);
    expect(tenggatBerikut(r)).toBeNull();
    const bayar = m.sah.find((l) => l.jenis === 'bayar')!;
    expect(langkahPemain(r, 1, bayar, 2000).ok).toBe(true);
    // Sesudah menjawab, kotak itu hilang dan tidak muncul lagi.
    expect(r.keadaan!.kotak).toEqual([]);
  });

  it('korban bot, atau kursi yang sedang dimainkan bot, tidak mendapat kotak', () => {
    const r = ruangMain(siapkan(2), 0, [1]);
    pasangKeadaan(r, keadaanTukar(), 0);
    expect(r.keadaan!.kotak).toEqual([]);
    expect(tenggatBerikut(r)).toBeNull();

    const r2 = ruangMain(siapkan(3));
    pasangKeadaan(r2, keadaanRazia(), 0);
    expect(kotakTerbuka(r2, 1)).toBe(true);
    expect(gantiBot(r2, 0, 1, 3000).ok).toBe(true);
    expect(r2.keadaan!.kotak).toEqual([]);

    const r3 = ruangMain(siapkan(3));
    pasangKeadaan(r3, keadaanRazia(), 0);
    putus(r3, 1, 3000);
    cekPutus(r3, 3000 + TENGGANG_PUTUS);
    expect(r3.keadaan!.kotak).toEqual([]);
  });
});

describe('giliran korban tertahan sampai OK', () => {
  /** Kursi 0 menukar bank dengan kursi 1 lalu mengakhiri giliran: giliran kursi 1 dengan kotak terbuka. */
  function giliranKorban(batas: number, jam: number): Ruang {
    const k = siapkan(2);
    tangan(k, 0, ['a17', 'u02']);
    bank(k, 0, ['u01']);
    bank(k, 1, ['u12']);
    const r = ruangMain(k, batas);
    expect(langkahPemain(r, 0, { jenis: 'main', kartu: 'a17', sasaran: 1 }, jam).ok).toBe(true);
    expect(langkahPemain(r, 0, { jenis: 'selesai' }, jam).ok).toBe(true);
    expect(r.keadaan!.giliran).toBe(1);
    return r;
  }

  it('langkah ditolak sampai OK, dan Batas Waktu giliran tidak berkurang', () => {
    const MS = 180_000;
    const r = giliranKorban(180, 10_000);
    const sah = langkahSah(r.keadaan!, 1);
    expect(sah.length).toBeGreaterThan(0);
    expect(langkahPemain(r, 1, sah[0], 12_000)).toEqual({ ok: false, alasan: TEKS_TAHAN });
    expect(mejaTampil(r, 1, 12_000)!.sah).toEqual([]);
    // Jam giliran belum berjalan selama kotak terbuka, dan server tidak mengakhiri gilirannya.
    expect(sisaWaktu(r, 1, 25_000)).toBeNull();
    expect(cekTenggat(r, 10 * MS).jalan).toBe(false);
    expect(okKotak(r, 1, 25_000).ok).toBe(true);
    expect(sisaWaktu(r, 1, 25_000)).toBe(MS);
    expect(mejaTampil(r, 1, 25_000)!.sah.length).toBeGreaterThan(0);
    expect(langkahPemain(r, 1, sah[0], 26_000).ok).toBe(true);
  });

  it('tanpa OK: kotak tertutup sendiri setelah 20 detik, lalu jam giliran mulai penuh', () => {
    const MS = 180_000;
    const r = giliranKorban(180, 10_000);
    expect(tenggatBerikut(r)).toBe(10_000 + WAKTU_KOTAK);
    expect(cekKotak(r, 10_000 + WAKTU_KOTAK)).toBe(true);
    expect(kotakTerbuka(r, 1)).toBe(false);
    expect(sisaWaktu(r, 1, 10_000 + WAKTU_KOTAK)).toBe(MS);
  });

  it('kotak datang di tengah giliran korban (pelunasan lawan): jam berhenti lalu lanjut dengan sisanya', () => {
    const MS = 180_000;
    const r = ruangMain(siapkan(2), 180);
    perbaruiWaktu(r, 0);
    expect(sisaWaktu(r, 0, 30_000)).toBe(MS - 30_000);
    const k = structuredClone(r.keadaan!);
    k.kotak = [{ kursi: 0, teks: 'tes', nomor: 1 }];
    k.nomorKotak = 1;
    pasangKeadaan(r, k, 30_000);
    expect(sisaWaktu(r, 0, 40_000)).toBeNull();
    expect(okKotak(r, 0, 45_000).ok).toBe(true);
    expect(sisaWaktu(r, 0, 45_000)).toBe(MS - 30_000);
  });
});

class Klien implements Sambungan {
  terima: PesanServer[] = [];
  kirim(p: PesanServer) {
    this.terima.push(p);
  }
  akhir<T extends PesanServer['t']>(t: T): Extract<PesanServer, { t: T }> {
    const a = this.terima.filter((p) => p.t === t);
    return a[a.length - 1] as Extract<PesanServer, { t: T }>;
  }
}

function lobiDua(data: string | null, jam: { t: number }) {
  let n = 0;
  const l = new Lobi({ jam: () => jam.t, token: () => `token-${++n}`, benih: 42, jedaBot: 0, data });
  const a = new Klien();
  const b = new Klien();
  l.terima(a, { t: 'buat', nama: 'Riyo' });
  const kode = a.akhir('masuk').kode;
  l.terima(a, { t: 'jumlahKursi', jumlah: 2 });
  l.terima(b, { t: 'gabung', kode, nama: 'Rani' });
  l.terima(b, { t: 'siap', siap: true });
  l.terima(a, { t: 'mulai' });
  return { l, a, b, kode, r: l.ruang.get(kode)! };
}

describe('lewat Lobi', () => {
  it('pesan ok dari korban, pemain lain tidak ditahan, dan OK otomatis lewat detak', () => {
    const jam = { t: 1000 };
    const { l, a, b, r } = lobiDua(null, jam);
    const k0 = structuredClone(r.keadaan!);
    const korban = (k0.giliran + 1) % 2;
    k0.kotak = [{ kursi: korban, teks: 'tes', nomor: 1 }];
    k0.nomorKotak = 1;
    pasangKeadaan(r, k0, jam.t);
    const [main, lawan] = k0.giliran === 0 ? [a, b] : [b, a];
    const m = mejaTampil(r, k0.giliran, jam.t)!;
    expect(m.sisaKotak).toBeNull();
    expect(m.pandangan.kotak).toEqual([]);
    expect(m.sah.length).toBeGreaterThan(0);
    expect(mejaTampil(r, korban, jam.t)!.sisaKotak).toBe(WAKTU_KOTAK);
    l.terima(main, { t: 'ok' });
    expect(main.akhir('tolak').alasan).toBe('Tidak ada pemberitahuan untukmu.');
    l.terima(lawan, { t: 'ok', nomor: 1 });
    expect(kotakTerbuka(r, korban)).toBe(false);
    // OK yang terlambat untuk kotak yang sudah tertutup diabaikan tanpa penolakan.
    const n = lawan.terima.length;
    l.terima(lawan, { t: 'ok', nomor: 1 });
    expect(lawan.terima.length).toBe(n);
    expect(lawan.akhir('meja').pandangan.kotak).toEqual([]);

    // Tanpa OK: detak menutupnya setelah 20 detik.
    const k = structuredClone(r.keadaan!);
    k.kotak = [{ kursi: korban, teks: 'tes', nomor: 9 }];
    k.nomorKotak = 9;
    pasangKeadaan(r, k, jam.t);
    expect(l.detakBerikut()).toBe(jam.t + WAKTU_KOTAK);
    jam.t += WAKTU_KOTAK;
    l.detak();
    expect(kotakTerbuka(r, korban)).toBe(false);
    expect(lawan.akhir('meja').sisaKotak).toBeNull();
    expect(lawan.akhir('meja').pandangan.kotak).toEqual([]);
  });

  it('ruang tersimpan lama (tanpa field kotak, atau dengan field rancangan lama) tetap termuat', () => {
    const data = mkdtempSync(join(tmpdir(), 'konglomerat-'));
    const jam = { t: 1000 };
    const { a, kode } = lobiDua(data, jam);
    const berkas = join(data, 'ruang', `${kode}.json`);
    const isi = JSON.parse(readFileSync(berkas, 'utf8'));
    delete isi.ruang.keadaan.kotak;
    delete isi.ruang.keadaan.nomorKotak;
    delete isi.ruang.waktu.jamKotak;
    writeFileSync(berkas, JSON.stringify(isi));

    let n = 0;
    const l2 = new Lobi({ jam: () => 5000, token: () => `x-${++n}`, benih: 1, jedaBot: 0, data });
    const r = l2.ruang.get(kode)!;
    expect(r.keadaan!.pemain.length).toBe(2);
    const a2 = new Klien();
    l2.terima(a2, { t: 'kembali', kode, token: a.akhir('masuk').token });
    expect(a2.akhir('meja').pandangan.kotak).toEqual([]);
    expect(a2.akhir('meja').sisaKotak).toBeNull();

    // Data dari rancangan lama: gelombang kotak yang ditunggu dan aksi.kotak.
    isi.ruang.keadaan.kotak = [{ kursi: 1, teks: 'lama', nomor: 1 }];
    isi.ruang.keadaan.nomorKotak = 1;
    isi.ruang.waktu.tenggatKotak = 900 + WAKTU_KOTAK;
    isi.ruang.waktu.kotakSejak = 900;
    writeFileSync(berkas, JSON.stringify(isi));
    const l3 = new Lobi({ jam: () => 5000, token: () => `y-${++n}`, benih: 1, jedaBot: 0, data });
    const r3 = l3.ruang.get(kode)!;
    expect(r3.keadaan!.kotak).toEqual([]);
    expect('tenggatKotak' in r3.waktu).toBe(false);
    expect(tenggatBerikut(r3)).toBe(r3.waktu.tenggatGiliran);

    // Keadaan lama tanpa field kotak: efek berikutnya tetap memberi kotak bernomor 1.
    const lama = siapkan(2);
    delete lama.kotak;
    delete lama.nomorKotak;
    expect(keadaanTukar(lama).kotak).toEqual([expect.objectContaining({ kursi: 1, nomor: 1 })]);
  });
});
