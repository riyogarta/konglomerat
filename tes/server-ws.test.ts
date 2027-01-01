// Tahap 4: permainan penuh lewat WebSocket sungguhan (port 0), campuran klien manusia tiruan dan bot.
// Setiap pesan ke satu pemain diperiksa: tidak boleh memuat tangan lawan, isi dek, atau token orang lain.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { jalankanServer, type ServerJalan } from '../src/server/server.js';
import type { PesanServer } from '../src/server/pesan.js';
import type { Lobi } from '../src/server/lobi.js';
import { periksaJumlahKartu } from '../src/bot/main.js';
import { KlienTiruan } from './klien-tiruan.js';

const ID_KARTU = /"([updbsat]\d\d)"/g;
const bocor: string[] = [];
let diperiksa = 0;

/** Pemeriksaan kebocoran untuk satu pesan ke satu kursi, terhadap keadaan server saat dikirim. */
function pantau(duduk: { kode: string; kursi: number } | null, p: PesanServer, lobi: Lobi): void {
  if (!duduk) return;
  const r = lobi.ruang.get(duduk.kode);
  if (!r) return;
  diperiksa++;
  const teks = JSON.stringify(p);
  for (const [i, k] of r.kursi.entries())
    if (k.token && i !== duduk.kursi && teks.includes(k.token)) bocor.push(`Token kursi ${i} terkirim ke kursi ${duduk.kursi}.`);
  if (/"(dek|acak|keadaan)":/.test(teks)) bocor.push(`Pesan ${p.t} memuat dek, pengacak, atau simpanan keadaan.`);
  if (p.t !== 'masuk' && teks.includes('"token"')) bocor.push(`Pesan ${p.t} memuat token.`);
  const k = r.keadaan;
  if (!k || p.t !== 'meja') return;
  // Riwayat hanya memuat kartu aksi yang pernah dimainkan terbuka; kartu itu boleh sudah kembali ke dek.
  const tanpaRiwayat = JSON.stringify({ ...p, pandangan: { ...p.pandangan, riwayat: [] } });
  const rahasia = new Set<string>(k.dek);
  k.pemain.forEach((q, i) => {
    if (i !== duduk.kursi) for (const id of q.tangan) rahasia.add(id);
  });
  for (const m of tanpaRiwayat.matchAll(ID_KARTU))
    if (rahasia.has(m[1])) bocor.push(`Kartu rahasia ${m[1]} terkirim ke kursi ${duduk.kursi}.`);
  if (p.pandangan.pemain.some((q, i) => i !== duduk.kursi && q.tangan.length)) bocor.push('Tangan lawan terkirim.');
}

let srv: ServerJalan;

beforeAll(async () => {
  srv = await jalankanServer({
    port: 0,
    web: mkdtempSync(join(tmpdir(), 'konglomerat-web-')),
    data: mkdtempSync(join(tmpdir(), 'konglomerat-data-')),
    jedaBot: 0,
    selangPing: 1000,
    benih: 2027,
    pantau,
  });
});

afterAll(async () => {
  await srv?.tutup();
});

interface Rancangan {
  benih: number;
  manusia: number;
  bot: number;
  tambahan: boolean;
  warna?: boolean;
  /** Klien manusia ke-i putus lalu kembali setelah sekian langkah. */
  putus?: number[];
}

async function mainkan(g: Rancangan) {
  const url = `ws://127.0.0.1:${srv.port}/ws`;
  const klien: KlienTiruan[] = [];
  for (let i = 0; i < g.manusia; i++) {
    const c = new KlienTiruan(url, { benih: g.benih * 31 + i, putusSetelah: g.putus?.[i] });
    await c.buka();
    klien.push(c);
  }
  const [a, ...teman] = klien;
  a.kirim({ t: 'buat', nama: 'Riyo' });
  await a.sampai(() => !!a.ruang);
  a.kirim({ t: 'jumlahKursi', jumlah: g.manusia + g.bot });
  if (g.tambahan) a.kirim({ t: 'opsi', nama: 'kartuTambahan', nilai: true });
  if (g.warna) a.kirim({ t: 'opsi', nama: 'bebasGantiWarna', nilai: true });
  for (const [i, c] of teman.entries()) {
    c.kirim({ t: 'gabung', kode: a.kode, nama: `Teman ${i + 1}` });
    await c.sampai(() => c.kursi >= 0);
  }
  for (let i = 0; i < g.bot; i++) a.kirim({ t: 'isiBot', kursi: g.manusia + i });
  for (const c of teman) c.kirim({ t: 'siap', siap: true });
  await a.sampai(() => !!a.ruang && a.ruang.kursi.every((k) => k.jenis !== 'kosong' && (k.siap || k.pembuat)));
  a.kirim({ t: 'mulai' });
  await Promise.all(klien.map((c) => c.sampai(() => c.ruang?.tahap === 'selesai', 120_000)));
  const r = srv.lobi.ruang.get(a.kode)!;
  for (const c of klien) c.tutup();
  return { r, klien };
}

const RANCANGAN: Rancangan[] = [];
for (let i = 0; i < 20; i++) {
  const jumlah = 2 + (i % 4);
  const manusia = 1 + (i % jumlah);
  RANCANGAN.push({
    benih: 900 + i,
    manusia,
    bot: jumlah - manusia,
    tambahan: i % 2 === 0,
    warna: i % 5 === 0,
    putus: i % 3 === 0 ? [5] : i % 3 === 1 && manusia > 1 ? [undefined as unknown as number, 8] : undefined,
  });
}

describe('permainan penuh lewat WebSocket', () => {
  for (let b = 0; b < RANCANGAN.length; b += 5) {
    const kelompok = RANCANGAN.slice(b, b + 5);
    it(`permainan ${b + 1} sampai ${b + kelompok.length}: ${kelompok.map((g) => `${g.manusia}+${g.bot}${g.tambahan ? 'T' : ''}`).join(', ')}`, async () => {
      const hasil = await Promise.all(kelompok.map(mainkan));
      for (const [j, { r, klien }] of hasil.entries()) {
        const g = kelompok[j];
        expect(r.tahap).toBe('selesai');
        expect(r.keadaan!.fase).toBe('selesai');
        expect(r.keadaan!.pemain.length).toBe(g.manusia + g.bot);
        expect(r.keadaan!.opsi.kartuTambahan).toBe(g.tambahan);
        expect(periksaJumlahKartu(r.keadaan!)).toBeNull();
        for (const c of klien) {
          expect(c.salah).toEqual([]);
          expect(c.tolak).toEqual([]);
        }
        expect(klien.reduce((t, c) => t + c.langkah, 0)).toBeGreaterThan(0);
        const akhir = klien[0].pesan.filter((p) => p.t === 'meja').pop() as Extract<PesanServer, { t: 'meja' }>;
        expect(akhir.pandangan.fase).toBe('selesai');
        expect(akhir.sah).toEqual([]);
      }
      expect(bocor).toEqual([]);
    }, 240_000);
  }

  it('semua pesan sudah diperiksa kebocorannya', () => {
    expect(diperiksa).toBeGreaterThan(1000);
    expect(bocor).toEqual([]);
  });
});
