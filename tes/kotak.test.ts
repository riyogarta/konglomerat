// Revisi 2 nomor 5: kotak pemberitahuan untuk pemain yang hartanya diambil.
// Aturan mengisi keadaan.kotak; server menahan permainan sampai kotak di-OK (paling lama 20 detik).

import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Keadaan } from '../src/aturan/keadaan.js';
import { pandangan } from '../src/bot/pandangan.js';
import { bank, jalan, meja, siapkan, tangan } from './bantu.js';
import { aturJumlahKursi, buatRuang, gabung, isiBot } from '../src/server/tunggu.js';
import { botDitunggu, gantiBot, langkahBot, langkahPemain, pasangKeadaan, putus } from '../src/server/permainan.js';
import { cekTenggat } from '../src/server/tenggat.js';
import { perbaruiWaktu, sisaWaktu, tenggatBerikut } from '../src/server/waktu.js';
import { adaKotak, cekKotak, okKotak, teksMenunggu, WAKTU_KOTAK } from '../src/server/kotak.js';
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

describe('kotak hanya untuk korban', () => {
  it('Razia: kotak untuk korban saja, tanpa isi tangan', () => {
    const k = keadaanRazia();
    expect(k.kotak).toEqual([{ kursi: 1, nomor: 1, teks: '@0 merazia tanganmu! 2 kartu uang diambil.' }]);
    expect(pandangan(k, 1).kotak).toHaveLength(1);
    expect(pandangan(k, 0).kotak).toEqual([]);
    expect(pandangan(k, 2).kotak).toEqual([]);
    // Pemain lain hanya tahu siapa yang ditunggu.
    expect(pandangan(k, 2).ditungguKotak).toEqual([1]);
    expect(JSON.stringify(pandangan(k, 2))).not.toMatch(/tanganmu/);
  });

  it('Tukar Paksa: teks menyebut yang hilang dan yang didapat', () => {
    const k = keadaanTukar();
    expect(pandangan(k, 1).kotak).toHaveLength(1);
    expect(pandangan(k, 0).kotak).toEqual([]);
    expect(k.kotak![0].teks).toMatch(/^@0 menukar bankmu! \d+ Keping hilang, kamu mendapat 1 Keping\.$/);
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

  it('Masuk Penjara, Akuisisi Paksa, Rampok: masing-masing memberi kotak ke korbannya', () => {
    let k = siapkan(3, { kartuTambahan: true });
    tangan(k, 0, ['t01', 'a01', 'a12']);
    meja(k, 2, 'cokelat', ['p01', 'p02']);
    bank(k, 1, ['u05']);
    k = jalan(k, 0, { jenis: 'main', kartu: 't01', sasaran: 1 });
    k = jalan(k, 0, { jenis: 'main', kartu: 'a01', sasaran: 2, kelompok: k.pemain[2].meja[0].id });
    k = jalan(k, 0, { jenis: 'main', kartu: 'a12' });
    k = jalan(k, 0, { jenis: 'pilih', properti: null, bank: 'u05' });
    expect(k.kotak!.map((x) => [x.kursi, x.teks])).toEqual([
      [1, '@0 memasukkanmu ke penjara! Giliranmu berikutnya dilewati.'],
      [2, '@0 mengakuisisi set Cokelat milikmu! 2 properti pindah ke @0.'],
      [1, '@0 merampok bankmu! 2 Keping hilang.'],
    ]);
  });

  it('PK: giliran yang terhapus diberi tahu, kotak dari keadaan yang dibatalkan hilang', () => {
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

describe('server menunggu OK', () => {
  it('bot menunggu sampai korban menekan OK; langkah pemain lain ditolak', () => {
    const k0 = siapkan(3);
    k0.giliran = 2;
    tangan(k0, 2, ['a17', 'u02', 'u03']);
    bank(k0, 2, ['u01']);
    bank(k0, 0, ['u12']);
    const k = jalan(k0, 2, { jenis: 'main', kartu: 'a17', sasaran: 0 });
    const r = ruangMain(siapkan(3), 0, [2]);
    pasangKeadaan(r, k, 1000);
    expect(adaKotak(r)).toBe(true);
    expect(botDitunggu(r)).toBeNull();
    expect(langkahBot(r, 10 ** 6, 0).jalan).toBe(false);
    expect(langkahPemain(r, 1, { jenis: 'selesai' }, 2000)).toEqual({ ok: false, alasan: 'Menunggu A...' });
    expect(mejaTampil(r, 1, 2000)!.sah).toEqual([]);
    expect(okKotak(r, 1, 2000).ok).toBe(false);
    expect(okKotak(r, 0, 2000).ok).toBe(true);
    expect(adaKotak(r)).toBe(false);
    expect(botDitunggu(r)).toBe(2);
    expect(langkahBot(r, 2000, 0).jalan).toBe(true);
  });

  it('OK otomatis setelah 20 detik', () => {
    const r = ruangMain(siapkan(2));
    pasangKeadaan(r, keadaanTukar(), 5000);
    expect(mejaTampil(r, 1, 5000)!.sisaKotak).toBe(WAKTU_KOTAK);
    expect(mejaTampil(r, 1, 5000)!.pandangan.kotak).toHaveLength(1);
    expect(tenggatBerikut(r)).toBe(5000 + WAKTU_KOTAK);
    expect(cekKotak(r, 5000 + WAKTU_KOTAK - 1)).toBe(false);
    expect(cekKotak(r, 5000 + WAKTU_KOTAK)).toBe(true);
    expect(adaKotak(r)).toBe(false);
    expect(r.keadaan!.kotak).toEqual([]);
    expect(mejaTampil(r, 1, 5000 + WAKTU_KOTAK)!.sisaKotak).toBeNull();
  });

  it('beberapa korban (Inflasi) ditunggu bersamaan dalam 20 detik yang sama', () => {
    let k = siapkan(3, { kartuTambahan: true });
    tangan(k, 0, ['t10']);
    bank(k, 1, ['u05']);
    bank(k, 2, ['u06']);
    const r = ruangMain(k);
    r.kursi[1].nama = 'Rani';
    r.kursi[2].nama = 'Dimas';
    expect(langkahPemain(r, 0, { jenis: 'main', kartu: 't10' }, 0).ok).toBe(true);
    expect(langkahPemain(r, 0, { jenis: 'pilih', properti: null, bank: 'u05' }, 0).ok).toBe(true);
    // Korban pertama belum diberi kotak sampai Inflasi selesai.
    expect(adaKotak(r)).toBe(false);
    expect(langkahPemain(r, 0, { jenis: 'pilih', properti: null, bank: 'u06' }, 1000).ok).toBe(true);
    k = r.keadaan!;
    expect(k.kotak!.map((x) => x.kursi)).toEqual([1, 2]);
    expect(teksMenunggu(r)).toBe('Menunggu Rani dan Dimas...');
    expect(okKotak(r, 1, 5000).ok).toBe(true);
    expect(teksMenunggu(r)).toBe('Menunggu Dimas...');
    expect(r.waktu.tenggatKotak).toBe(1000 + WAKTU_KOTAK);
    expect(cekKotak(r, 1000 + WAKTU_KOTAK)).toBe(true);
    expect(adaKotak(r)).toBe(false);
  });

  it('Batas Waktu giliran tidak berkurang selama menunggu', () => {
    const MS = 180_000;
    const k = siapkan(2);
    tangan(k, 0, ['a17', 'u02']);
    bank(k, 0, ['u01']);
    bank(k, 1, ['u12']);
    const r = ruangMain(k, 180);
    expect(langkahPemain(r, 0, { jenis: 'main', kartu: 'a17', sasaran: 1 }, 10_000).ok).toBe(true);
    expect(sisaWaktu(r, 0, 20_000)).toBeNull();
    expect(cekTenggat(r, 10 * MS).jalan).toBe(false);
    expect(okKotak(r, 1, 25_000).ok).toBe(true);
    expect(sisaWaktu(r, 0, 25_000)).toBe(MS - 10_000);
    // Lewat OK otomatis juga sama.
    const r2 = ruangMain(siapkan(2), 180);
    const k2 = siapkan(2);
    tangan(k2, 0, ['a17', 'u02']);
    bank(k2, 0, ['u01']);
    bank(k2, 1, ['u12']);
    r2.keadaan = k2;
    perbaruiWaktu(r2, 0);
    langkahPemain(r2, 0, { jenis: 'main', kartu: 'a17', sasaran: 1 }, 10_000);
    expect(cekKotak(r2, 10_000 + WAKTU_KOTAK)).toBe(true);
    expect(sisaWaktu(r2, 0, 10_000 + WAKTU_KOTAK)).toBe(MS - 10_000);
  });

  it('korban bot, atau kursi yang sedang dimainkan bot, tidak ditunggu', () => {
    const r = ruangMain(siapkan(2), 0, [1]);
    pasangKeadaan(r, keadaanTukar(), 0);
    expect(r.keadaan!.kotak).toEqual([]);
    expect(adaKotak(r)).toBe(false);

    const r2 = ruangMain(siapkan(3));
    pasangKeadaan(r2, keadaanRazia(), 0);
    expect(adaKotak(r2)).toBe(true);
    expect(gantiBot(r2, 0, 1, 3000).ok).toBe(true);
    expect(adaKotak(r2)).toBe(false);

    const r3 = ruangMain(siapkan(3));
    pasangKeadaan(r3, keadaanRazia(), 0);
    putus(r3, 1, 3000);
    expect(adaKotak(r3)).toBe(false);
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
  it('pesan ok dari korban, penolakan "Menunggu Rani...", dan OK otomatis lewat detak', () => {
    const jam = { t: 1000 };
    const { l, a, b, r } = lobiDua(null, jam);
    pasangKeadaan(r, keadaanTukar(), jam.t);
    l.terima(a, { t: 'langkah', langkah: { jenis: 'selesai' } });
    expect(a.akhir('tolak').alasan).toBe('Menunggu Rani...');
    const m = a.akhir('meja');
    expect(m.sisaKotak).toBe(WAKTU_KOTAK);
    expect(m.pandangan.kotak).toEqual([]);
    expect(m.pandangan.ditungguKotak).toEqual([1]);
    l.terima(a, { t: 'ok' });
    expect(a.akhir('tolak').alasan).toBe('Tidak ada pemberitahuan untukmu.');
    l.terima(b, { t: 'ok', nomor: 1 });
    expect(adaKotak(r)).toBe(false);
    expect(b.akhir('meja').pandangan.kotak).toEqual([]);
    expect(a.akhir('meja').sah.length).toBeGreaterThan(0);

    // Gelombang baru, tanpa OK: detak menekannya setelah 20 detik.
    const k = structuredClone(r.keadaan!);
    k.kotak = [{ kursi: 1, teks: 'tes', nomor: 9 }];
    pasangKeadaan(r, k, jam.t);
    expect(l.detakBerikut()).toBe(jam.t + WAKTU_KOTAK);
    jam.t += WAKTU_KOTAK;
    l.detak();
    expect(adaKotak(r)).toBe(false);
    expect(b.akhir('meja').sisaKotak).toBeNull();
  });

  it('ruang tersimpan lama tanpa field kotak tetap termuat dan bisa dimainkan', () => {
    const data = mkdtempSync(join(tmpdir(), 'konglomerat-'));
    const jam = { t: 1000 };
    const { a, kode } = lobiDua(data, jam);
    const berkas = join(data, 'ruang', `${kode}.json`);
    const isi = JSON.parse(readFileSync(berkas, 'utf8'));
    delete isi.ruang.keadaan.kotak;
    delete isi.ruang.keadaan.nomorKotak;
    delete isi.ruang.waktu.tenggatKotak;
    delete isi.ruang.waktu.kotakSejak;
    writeFileSync(berkas, JSON.stringify(isi));

    let n = 0;
    const l2 = new Lobi({ jam: () => 5000, token: () => `x-${++n}`, benih: 1, jedaBot: 0, data });
    const r = l2.ruang.get(kode)!;
    expect(r.keadaan!.pemain.length).toBe(2);
    const a2 = new Klien();
    l2.terima(a2, { t: 'kembali', kode, token: a.akhir('masuk').token });
    expect(a2.akhir('meja').pandangan.kotak).toEqual([]);
    expect(a2.akhir('meja').sisaKotak).toBeNull();

    // Keadaan lama tanpa field kotak: efek berikutnya tetap memberi kotak bernomor 1.
    const lama = siapkan(2);
    delete lama.kotak;
    delete lama.nomorKotak;
    expect(keadaanTukar(lama).kotak).toEqual([expect.objectContaining({ kursi: 1, nomor: 1 })]);
  });
});
