// Tahap 4: simpan dan muat ruang dari folder data (kartu-dan-aturan.md 10), dan penghapusan ruang lewat Lobi.

import { describe, expect, it } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Lobi, type Sambungan } from '../src/server/lobi.js';
import type { PesanServer } from '../src/server/pesan.js';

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

function lobi(data: string | null, jam = { t: 1000 }) {
  let n = 0;
  return new Lobi({ jam: () => jam.t, token: () => `token-${++n}`, benih: 42, jedaBot: 0, data });
}

describe('simpan dan muat', () => {
  it('permainan berjalan tersimpan atomik dan bisa dilanjutkan setelah server mulai ulang', () => {
    const data = mkdtempSync(join(tmpdir(), 'konglomerat-'));
    const l1 = lobi(data);
    const a = new Klien();
    const b = new Klien();
    l1.terima(a, { t: 'buat', nama: 'Riyo' });
    const kode = a.akhir('masuk').kode;
    l1.terima(a, { t: 'jumlahKursi', jumlah: 3 });
    l1.terima(b, { t: 'gabung', kode: kode.toLowerCase(), nama: 'Rani' });
    l1.terima(a, { t: 'isiBot', kursi: 2 });
    l1.terima(b, { t: 'siap', siap: true });
    l1.terima(a, { t: 'mulai' });
    l1.detak();
    const sebelum = l1.ruang.get(kode)!;
    expect(sebelum.tahap).toBe('main');
    const berkas = readdirSync(join(data, 'ruang'));
    expect(berkas).toEqual([`${kode}.json`]);
    const isi = JSON.parse(readFileSync(join(data, 'ruang', `${kode}.json`), 'utf8'));
    expect(isi.ruang.keadaan.pemain.length).toBe(3);

    // Server baru dari folder yang sama.
    const l2 = lobi(data, { t: 5000 });
    const r = l2.ruang.get(kode)!;
    // Kotak pemberitahuan sengaja dibuang saat dimuat (semua kursi manusia dimainkan bot dulu).
    expect(r.keadaan).toEqual({ ...sebelum.keadaan, kotak: [] });
    expect(r.kursi.every((k) => k.jenis !== 'manusia' || (!k.terhubung && k.diganti))).toBe(true);
    expect(r.waktu.berhentiSejak).not.toBeNull();
    // Pemain semula kembali dengan tokennya.
    const a2 = new Klien();
    l2.terima(a2, { t: 'kembali', kode, token: a.akhir('masuk').token });
    expect(a2.akhir('masuk').kursi).toBe(0);
    expect(l2.ruang.get(kode)!.waktu.berhentiSejak).toBeNull();
    const meja = a2.akhir('meja');
    expect(meja.pandangan.kursi).toBe(0);
  });

  it('berkas rusak dilewati', () => {
    const data = mkdtempSync(join(tmpdir(), 'konglomerat-'));
    const l1 = lobi(data);
    const a = new Klien();
    l1.terima(a, { t: 'buat', nama: 'Riyo' });
    writeFileSync(join(data, 'ruang', 'ZZZZ.json'), '{rusak');
    const l2 = lobi(data);
    expect([...l2.ruang.keys()]).toEqual([a.akhir('masuk').kode]);
  });

  it('ruang dan berkasnya dihapus saat pemain manusia terakhir keluar', () => {
    const data = mkdtempSync(join(tmpdir(), 'konglomerat-'));
    const l = lobi(data);
    const a = new Klien();
    l.terima(a, { t: 'buat', nama: 'Riyo' });
    const kode = a.akhir('masuk').kode;
    // Putus koneksi saja: ruang tetap ada.
    l.lepas(a);
    expect(l.ruang.has(kode)).toBe(true);
    const a2 = new Klien();
    l.terima(a2, { t: 'kembali', kode, token: a.akhir('masuk').token });
    l.terima(a2, { t: 'keluar' });
    expect(a2.akhir('sudahKeluar')).toBeTruthy();
    expect(l.ruang.has(kode)).toBe(false);
    expect(readdirSync(join(data, 'ruang'))).toEqual([]);
    const c = new Klien();
    l.terima(c, { t: 'gabung', kode, nama: 'Rani' });
    expect(c.akhir('tolak').alasan).toBe('Ruang tidak ditemukan.');
  });

  it('token salah tidak bisa mengambil kursi; kode kurang lengkap ditolak', () => {
    const l = lobi(null);
    const a = new Klien();
    l.terima(a, { t: 'buat', nama: 'Riyo' });
    const kode = a.akhir('masuk').kode;
    l.lepas(a);
    const x = new Klien();
    l.terima(x, { t: 'kembali', kode, token: 'bukan-token' });
    expect(x.akhir('tolak').alasan).toBe('Kursimu di ruang ini tidak ditemukan.');
    l.terima(x, { t: 'periksa', kode, token: 'bukan-token' });
    expect(x.akhir('kursi').ada).toBe(false);
    l.terima(x, { t: 'periksa', kode, token: a.akhir('masuk').token });
    expect(x.akhir('kursi').ada).toBe(true);
    l.terima(x, { t: 'gabung', kode: 'AB', nama: 'Rani' });
    expect(x.akhir('tolak').alasan).toBe('Kode kurang lengkap.');
    l.terima(x, { t: 'buat', nama: '  ' });
    expect(x.akhir('tolak').alasan).toBe('Nama belum diisi.');
  });
});
