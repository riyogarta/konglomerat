// Tahap 4 bagian 2: Klien tampilan tersambung ke server sungguhan (port 0) lewat pustaka ws.
// Alurnya seperti di peramban: buat ruang, teman gabung, isi bot, Siap, Mulai, main sampai selesai
// dengan langkah dari pilihLangkah, Ronde Baru, putus lalu sambung ulang otomatis dengan token.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import { jalankanServer, type ServerJalan } from '../src/server/server.js';
import { Klien } from '../src/tampilan/klien.js';
import { SumberServer } from '../src/tampilan/sumber-server.js';
import { ambilToken, gudangMemori } from '../src/tampilan/token.js';
import { pilihLangkah, type IngatanBot } from '../src/bot/otak.js';

let srv: ServerJalan;

beforeAll(async () => {
  srv = await jalankanServer({
    port: 0,
    web: mkdtempSync(join(tmpdir(), 'konglomerat-web-')),
    data: null,
    jedaBot: 0,
    selangPing: 1000,
    benih: 77,
  });
});

afterAll(async () => {
  await srv?.tutup();
});

interface Pemain {
  k: Klien;
  s: SumberServer;
  soket: WebSocket[];
  gudang: ReturnType<typeof gudangMemori>;
  tolak: string[];
}

/** Klien dengan WebSocket sungguhan. Sambung ulang memakai jeda 1/50 dari aslinya supaya tes cepat. */
function pemain(acak: number): Pemain {
  const soket: WebSocket[] = [];
  const gudang = gudangMemori();
  const k = new Klien({
    sambung(h) {
      const ws = new WebSocket(`ws://127.0.0.1:${srv.port}/ws`);
      soket.push(ws);
      ws.on('open', () => h.buka());
      ws.on('message', (d) => h.pesan(d.toString()));
      ws.on('close', () => h.tutup());
      ws.on('error', () => {});
      return { kirim: (t) => ws.send(t), tutup: () => ws.close() };
    },
    gudang,
    sesi: gudangMemori(),
    jam: () => Date.now(),
    tunda(fn, ms) {
      const t = setTimeout(fn, ms / 50);
      return () => clearTimeout(t);
    },
  });
  const s = new SumberServer(k);
  const p: Pemain = { k, s, soket, gudang, tolak: [] };
  // Pemain tiruan: menjawab setiap meja yang punya langkah sah, seperti manusia yang mengetuk tombol.
  let b = acak >>> 0;
  const ingat: IngatanBot = {};
  let dijawab = -1;
  let okKotak = 0;
  k.saatMeja = (m) => {
    // Kotak pemberitahuan (harta diambil): tekan OK.
    const kotak = (m.pandangan.kotak ?? []).filter((x) => x.kursi === k.kursi && x.nomor > okKotak);
    if (kotak.length) {
      okKotak = kotak[kotak.length - 1].nomor;
      s.ok(okKotak);
    }
    if (!m.sah.length || k.versi <= dijawab) return;
    dijawab = k.versi;
    const [l, b2] = pilihLangkah(m.pandangan, m.sah, b, ingat);
    b = b2;
    s.kirim(l);
  };
  k.saatTolak = (a) => {
    if (a !== 'Meja sudah berubah.') p.tolak.push(a);
  };
  k.mulai();
  return p;
}

function sampai(cek: () => boolean, batas = 60_000): Promise<void> {
  return new Promise((jadi, gagal) => {
    const mulai = Date.now();
    const t = setInterval(() => {
      if (cek()) {
        clearInterval(t);
        jadi();
      } else if (Date.now() - mulai > batas) {
        clearInterval(t);
        gagal(new Error('Waktu tunggu habis.'));
      }
    }, 5);
  });
}

describe('klien tampilan dan server sungguhan', () => {
  it('buat, gabung, bot, siap, mulai, main sampai selesai, putus dan kembali, lalu Ronde Baru', async () => {
    const riyo = pemain(1);
    const rani = pemain(2);
    await sampai(() => riyo.k.terhubung && rani.k.terhubung);

    riyo.k.buat('Riyo');
    await sampai(() => riyo.k.layar === 'tunggu');
    const kode = riyo.k.kode!;
    expect(ambilToken(riyo.gudang, kode)).toBeTruthy();

    rani.k.gabung('ZZZZ', 'Rani');
    await sampai(() => rani.k.salah !== '');
    expect(rani.k.salah).toBe('Ruang tidak ditemukan.');
    rani.k.gabung(kode, 'Rani');
    await sampai(() => rani.k.layar === 'tunggu' && riyo.k.ruang!.kursi[1].jenis === 'manusia');

    riyo.k.kirim({ t: 'jumlahKursi', jumlah: 3 });
    await sampai(() => riyo.k.ruang!.kursi.length === 3);
    riyo.k.kirim({ t: 'isiBot', kursi: 2 });
    riyo.k.kirim({ t: 'opsi', nama: 'kartuTambahan', nilai: true });
    await sampai(() => riyo.k.ruang!.kursi[2].jenis === 'bot' && riyo.k.ruang!.opsi.kartuTambahan);
    rani.k.kirim({ t: 'siap', siap: true });
    await sampai(() => riyo.k.ruang!.kursi[1].siap);
    riyo.k.kirim({ t: 'mulai' });
    await sampai(() => riyo.k.layar === 'main' && rani.k.layar === 'main');

    // Rani putus di tengah permainan; kliennya menyambung ulang sendiri dan kembali dengan token.
    await sampai(() => (rani.k.meja?.pandangan.log.length ?? 0) > 15);
    rani.soket.at(-1)!.terminate();
    await sampai(() => rani.k.putus);
    await sampai(() => !rani.k.putus && rani.soket.length === 2 && rani.k.ruang !== null && rani.k.ruang.kursi[1].terhubung);
    expect(rani.k.kursi).toBe(1);

    await sampai(() => riyo.k.layar === 'selesai' && rani.k.layar === 'selesai', 120_000);
    expect(riyo.tolak).toEqual([]);
    expect(rani.tolak).toEqual([]);
    expect(riyo.k.meja!.pandangan.fase).toBe('selesai');

    // Ronde Baru: semua manusia menekan tombolnya (kursi yang dimainkan bot dianggap siap).
    riyo.k.kirim({ t: 'rondeBaru' });
    rani.k.kirim({ t: 'rondeBaru' });
    await sampai(() => riyo.k.ruang!.ronde === 2 && riyo.k.layar === 'main');

    // Keluar: token dihapus dan kembali ke layar depan.
    riyo.k.kirim({ t: 'keluar' });
    await sampai(() => riyo.k.layar === 'depan');
    expect(ambilToken(riyo.gudang, kode)).toBeNull();

    riyo.k.tutup();
    rani.k.tutup();
  }, 180_000);
});
