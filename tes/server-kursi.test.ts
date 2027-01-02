// Tahap 4: putus koneksi, bot sementara, ambil kembali kursi, dan Ronde Baru (kartu-dan-aturan.md 7.2, 8).

import { describe, expect, it } from 'vitest';
import { semuaKartu, type Keadaan } from '../src/aturan/keadaan.js';
import { idDek } from '../src/aturan/kartu.js';
import { siapkan, tangan } from './bantu.js';
import { aturSiap, buatRuang, gabung, isiBot, aturJumlahKursi, keluar, mulai, aturOpsi } from '../src/server/tunggu.js';
import {
  ambilKembali, berhenti, botDitunggu, cekPutus, gantiBot, langkahBot, langkahPemain, pasangKeadaan, putus, rondeBaru, sambung,
  TENGGANG_PUTUS,
} from '../src/server/permainan.js';
import { NAMA_BOT, type Ruang } from '../src/server/ruang.js';
import { perbaruiWaktu } from '../src/server/waktu.js';

function ruangMain(k: Keadaan): Ruang {
  const r = buatRuang('ABCD', 3, 'A', 't0');
  aturJumlahKursi(r, 0, k.pemain.length);
  for (let i = 1; i < k.pemain.length; i++) gabung(r, k.pemain[i].nama, `t${i}`);
  r.tahap = 'main';
  r.keadaan = k;
  perbaruiWaktu(r, 0);
  return r;
}

/** Jalankan bot sampai tidak ada bot yang ditunggu. */
function botSampaiDiam(r: Ruang, maks = 200): number {
  let n = 0;
  while (n < maks && langkahBot(r, 0, 0).jalan) n++;
  return n;
}

describe('bot sementara dan ambil kembali kursi', () => {
  it('putus koneksi: kursi dimainkan bot, kendali kembali setelah giliran bot selesai', () => {
    const k = siapkan(2);
    tangan(k, 0, ['u01', 'u02', 'u03', 'p01']);
    tangan(k, 1, ['u04']);
    const r = ruangMain(k);
    expect(putus(r, 0, 0)).toEqual([]);
    expect(r.kursi[0].diganti).toBe(false);
    expect(cekPutus(r, TENGGANG_PUTUS - 1)).toEqual([]);
    expect(botDitunggu(r)).toBeNull();
    const kabar = cekPutus(r, TENGGANG_PUTUS);
    expect(kabar.map((x) => x.teks)).toContain('A terputus, sekarang dimainkan bot.');
    expect(r.kursi[0].diganti).toBe(true);
    expect(botDitunggu(r)).toBe(0);
    expect(langkahBot(r, 0, 0).jalan).toBe(true);
    // Pemain kembali di tengah giliran yang sedang dimainkan bot.
    sambung(r, 0, 0);
    expect(r.kursi[0].mintaKembali).toBe(true);
    expect(r.kursi[0].diganti).toBe(true);
    expect(langkahPemain(r, 0, { jenis: 'selesai' }, 0)).toEqual({ ok: false, alasan: 'Kursimu sedang dimainkan bot.' });
    // Bot menyelesaikan giliran itu, lalu kendali kembali.
    const giliranAwal = r.keadaan!.nomorGiliran;
    while (r.keadaan!.nomorGiliran === giliranAwal && r.kursi[0].diganti) expect(langkahBot(r, 0, 0).jalan).toBe(true);
    expect(r.kursi[0].diganti).toBe(false);
    expect(r.kursi[0].mintaKembali).toBe(false);
    expect(r.keadaan!.giliran).toBe(1);
  });

  it('kembali sebelum bot melangkah di gilirannya: kendali langsung kembali', () => {
    const k = siapkan(2);
    tangan(k, 1, ['u01']);
    k.giliran = 1;
    const r = ruangMain(k);
    putus(r, 0, 0);
    cekPutus(r, TENGGANG_PUTUS);
    sambung(r, 0, 0);
    expect(r.kursi[0].diganti).toBe(false);
  });

  it('tersambung lagi dalam 20 detik: kursi tidak pernah dimainkan bot, tanpa pengumuman', () => {
    const k = siapkan(2);
    tangan(k, 0, ['u01']);
    const r = ruangMain(k);
    putus(r, 0, 0);
    expect(sambung(r, 0, TENGGANG_PUTUS - 1).map((x) => x.teks)).toEqual([]);
    expect(cekPutus(r, TENGGANG_PUTUS * 2)).toEqual([]);
    expect(r.kursi[0].diganti).toBe(false);
    expect(botDitunggu(r)).toBeNull();
  });

  it('pembuat ruang mengganti pemain diam; pemain itu mengambil kursinya lagi', () => {
    const k = siapkan(3);
    tangan(k, 0, ['u01']);
    tangan(k, 1, ['u02', 'u03']);
    k.giliran = 1;
    const r = ruangMain(k);
    expect(gantiBot(r, 1, 2).ok).toBe(false);
    expect(gantiBot(r, 0, 0).ok).toBe(false);
    expect(gantiBot(r, 0, 1)).toEqual({ ok: true, kabar: [{ untuk: null, teks: 'B sekarang dimainkan bot.' }] });
    expect(langkahBot(r, 0, 0).jalan).toBe(true);
    const h = ambilKembali(r, 1);
    expect(h.ok && h.kabar.map((x) => x.teks)).toEqual(['Kursimu diambil lagi setelah giliran bot selesai.']);
    botSampaiDiam(r);
    expect(r.kursi[1].diganti).toBe(false);
    expect(r.keadaan!.giliran).toBe(2);
  });

  it('kursi bot sejak awal tetap bot', () => {
    const r = buatRuang('ABCD', 1, 'A', 't0');
    aturJumlahKursi(r, 0, 2);
    isiBot(r, 0, 1);
    mulai(r, 0, 0);
    expect(r.kursi[1]).toMatchObject({ jenis: 'bot', token: null });
    expect(ambilKembali(r, 1).ok).toBe(false);
    expect(gantiBot(r, 0, 1).ok).toBe(false);
  });

  it('tidak ada manusia tersambung: permainan berhenti sementara, dilanjutkan saat pemain kembali', () => {
    const r = buatRuang('ABCD', 1, 'A', 't0');
    aturJumlahKursi(r, 0, 3);
    gabung(r, 'B', 't1');
    isiBot(r, 0, 2);
    aturSiap(r, 1, true);
    mulai(r, 0, 0);
    putus(r, 0, 5);
    putus(r, 1, 5);
    expect(berhenti(r)).toBe(true);
    expect(langkahBot(r, 10, 0).jalan).toBe(false);
    const kabar = sambung(r, 1, 50);
    expect(kabar.map((x) => x.teks)).toContain('Permainan dilanjutkan.');
    expect(berhenti(r)).toBe(false);
    expect(r.pembuat).toBe(1);
  });
});

describe('Ronde Baru', () => {
  function selesaiDenganPemenang(r: Ruang, pemenang: number) {
    const k = structuredClone(r.keadaan!);
    k.fase = 'selesai';
    k.pemenang = pemenang;
    pasangKeadaan(r, k, 0);
  }

  it('semua manusia yang masih di ruang siap, yang keluar diganti bot, dek dikocok ulang, pemenang jalan pertama', () => {
    const r = buatRuang('ABCD', 9, 'Riyo', 't0');
    aturJumlahKursi(r, 0, 4);
    gabung(r, 'Rani', 't1');
    gabung(r, 'Dimas', 't2');
    isiBot(r, 0, 3);
    aturOpsi(r, 0, 'kartuTambahan', true);
    aturSiap(r, 1, true);
    aturSiap(r, 2, true);
    mulai(r, 0, 0);
    selesaiDenganPemenang(r, 1);
    expect(r.tahap).toBe('selesai');

    const h0 = rondeBaru(r, 0, 0);
    expect(h0.ok && h0.kabar.map((x) => x.teks)).toEqual(['Riyo siap main ronde lagi.']);
    expect(r.tahap).toBe('selesai');
    // Dimas keluar: tidak ditunggu, kursinya diisi bot.
    keluar(r, 2);
    const h1 = rondeBaru(r, 1, 0);
    expect(h1.ok && h1.kabar.map((x) => x.teks)).toEqual(['Rani siap main ronde lagi.', 'Semua siap, ronde baru dimulai.']);
    expect(r.tahap).toBe('main');
    expect(r.ronde).toBe(2);
    expect(r.kursi[2].jenis).toBe('bot');
    expect(NAMA_BOT).toContain(r.kursi[2].nama);
    const k = r.keadaan!;
    expect(k.giliran).toBe(1);
    expect(k.pemain.map((p) => p.nama)).toEqual(r.kursi.map((c) => c.nama));
    expect(semuaKartu(k).length).toBe(idDek(true).length);
    expect(k.surat.every((u) => u.pemegang === null)).toBe(true);
    expect(k.pemain.every((p) => p.bank.length === 0 && p.meja.length === 0)).toBe(true);
    expect(k.buangan).toEqual([]);
  });

  it('pemenang yang sudah keluar: pemain pertama diacak', () => {
    const r = buatRuang('ABCD', 4, 'Riyo', 't0');
    aturJumlahKursi(r, 0, 2);
    gabung(r, 'Rani', 't1');
    aturSiap(r, 1, true);
    mulai(r, 0, 0);
    selesaiDenganPemenang(r, 1);
    keluar(r, 1);
    expect(r.pemenangLalu).not.toBeNull();
    expect(r.kursi.some((c) => c.urutan === r.pemenangLalu)).toBe(false);
    expect(rondeBaru(r, 0, 0).ok).toBe(true);
    expect(r.tahap).toBe('main');
  });

  it('bot dianggap siap; pemain yang terputus tidak diwakili bot, kembali dalam tenggang tetap ditunggu', () => {
    const r = buatRuang('ABCD', 4, 'Riyo', 't0');
    aturJumlahKursi(r, 0, 3);
    gabung(r, 'Rani', 't1');
    isiBot(r, 0, 2);
    aturSiap(r, 1, true);
    mulai(r, 0, 0);
    expect(rondeBaru(r, 0, 0).ok).toBe(false);
    putus(r, 1, 0);
    cekPutus(r, TENGGANG_PUTUS);
    expect(r.kursi[1].diganti).toBe(true);
    selesaiDenganPemenang(r, 2);
    // Bot sementara berhenti begitu permainan selesai (keputusan pemilik gim 2 Januari 2027).
    expect(r.kursi[1].diganti).toBe(false);
    expect(cekPutus(r, TENGGANG_PUTUS - 1)).toEqual([]);
    expect(rondeBaru(r, 0, 0).ok).toBe(true);
    expect(r.tahap).toBe('selesai');
    expect(gantiBot(r, 0, 1).ok).toBe(false);
    sambung(r, 1, TENGGANG_PUTUS - 1);
    expect(cekPutus(r, TENGGANG_PUTUS * 3)).toEqual([]);
    expect(r.kursi[1].jenis).toBe('manusia');
    expect(rondeBaru(r, 1, 0).ok).toBe(true);
    expect(r.tahap).toBe('main');
    expect(r.keadaan!.giliran).toBe(2);
  });

  it('layar pemenang: pemain terputus lebih dari 90 detik dianggap keluar, ronde baru langsung mulai kalau sisanya siap', () => {
    const r = buatRuang('ABCD', 4, 'Riyo', 't0');
    aturJumlahKursi(r, 0, 3);
    gabung(r, 'Rani', 't1');
    isiBot(r, 0, 2);
    aturSiap(r, 1, true);
    mulai(r, 0, 0);
    selesaiDenganPemenang(r, 2);
    expect(rondeBaru(r, 0, 0).ok).toBe(true);
    putus(r, 1, 1000);
    expect(cekPutus(r, 1000 + TENGGANG_PUTUS - 1)).toEqual([]);
    const kabar = cekPutus(r, 1000 + TENGGANG_PUTUS).map((x) => x.teks);
    expect(kabar).toEqual(['Rani terputus terlalu lama dan dianggap keluar.', 'Semua siap, ronde baru dimulai.']);
    expect(r.kursi[1].jenis).toBe('bot');
    expect(r.tahap).toBe('main');
  });

  it('layar pemenang tanpa pemain tersambung: tidak ada yang dianggap keluar', () => {
    const r = buatRuang('ABCD', 4, 'Riyo', 't0');
    aturJumlahKursi(r, 0, 2);
    gabung(r, 'Rani', 't1');
    aturSiap(r, 1, true);
    mulai(r, 0, 0);
    selesaiDenganPemenang(r, 1);
    putus(r, 0, 0);
    putus(r, 1, 0);
    expect(cekPutus(r, TENGGANG_PUTUS * 5)).toEqual([]);
    expect(r.kursi.every((c) => c.jenis === 'manusia')).toBe(true);
  });
});
