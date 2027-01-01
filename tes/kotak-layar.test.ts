// @vitest-environment happy-dom
// Revisi 2 nomor 5: kotak pemberitahuan di layar korban (tombol OK dan hitung mundur).
// Keputusan pemilik pengganti: tidak ada lagi "Menunggu <nama>..." di layar pemain lain, beberapa
// kejadian digabung dalam satu kotak, dan saat korban ditanya teksnya tampil di jendela pertanyaan.

import { describe, expect, it, vi } from 'vitest';
import { bank, jalan, siapkan, tangan } from './bantu.js';
import { pandangan } from '../src/bot/pandangan.js';
import { langkahSah } from '../src/aturan/sah.js';
import type { Keadaan } from '../src/aturan/keadaan.js';
import type { Langkah } from '../src/aturan/langkah.js';
import type { Kiriman } from '../src/tampilan/sumber.js';

class Sumber {
  private fn: ((k: Kiriman) => void)[] = [];
  ok_: number[] = [];
  constructor(public k: Keadaan, readonly kursi: number, private tenggatKotak: number | null = null) {}
  kiriman(): Kiriman {
    return { pandangan: pandangan(this.k, this.kursi), sah: langkahSah(this.k, this.kursi), tenggatKotak: this.tenggatKotak };
  }
  dengar(f: (k: Kiriman) => void): void {
    this.fn.push(f);
    f(this.kiriman());
  }
  kirim(_l: Langkah): { ok: true } {
    return { ok: true };
  }
  ok(nomor: number): void {
    this.ok_.push(nomor);
    this.k = { ...this.k, kotak: (this.k.kotak ?? []).filter((x) => x.nomor > nomor) };
    for (const f of this.fn) f(this.kiriman());
  }
}

async function pasang(k: Keadaan, kursi: number, tenggat: number | null = null): Promise<Sumber> {
  document.body.innerHTML = '<div id="app"></div><div id="pesan"></div>';
  vi.resetModules();
  const m = await import('../src/tampilan/web/meja.js');
  const s = new Sumber(k, kursi, tenggat);
  m.pasangSumber(s);
  return s;
}

/** Jensen Uang (kursi 0) menukar bank dengan Rani (kursi 1). Kursi 2 penonton. */
function keadaanTukar(): Keadaan {
  const k = siapkan(3);
  k.pemain[0].nama = 'Jensen Uang';
  k.pemain[1].nama = 'Rani';
  k.pemain[2].nama = 'Dimas';
  tangan(k, 0, ['a17', 'u02']);
  bank(k, 0, ['u01']);
  bank(k, 1, ['u12', 'u13']);
  return jalan(k, 0, { jenis: 'main', kartu: 'a17', sasaran: 1 });
}

const kotak = () => document.getElementById('kotak')!;

describe('kotak pemberitahuan di layar', () => {
  it('korban melihat kotak dengan teks, tombol OK, dan hitung mundur', async () => {
    const s = await pasang(keadaanTukar(), 1, Date.now() + 20_000);
    expect(kotak().hidden).toBe(false);
    expect(kotak().textContent).toMatch(/Jensen Uang menukar bankmu dengan Tukar Paksa: bankmu \(\d+ Keping\) pindah ke Jensen Uang, kamu mendapat bank Jensen Uang \(1 Keping\)\./);
    expect(kotak().querySelector('[role="alertdialog"]')).not.toBeNull();
    const hitung = document.getElementById('hitungKotak')!;
    expect(hitung.getAttribute('role')).toBe('timer');
    expect(['19', '20']).toContain(hitung.textContent);
    expect(kotak().textContent).toContain('Tertutup otomatis dalam');
    // Korban tidak melihat "Menunggu" untuk dirinya sendiri.
    expect(document.getElementById('status')!.textContent).not.toContain('Menunggu');
    const ok = document.getElementById('okKotak')!;
    expect(ok.textContent).toBe('OK');
    ok.click();
    expect(s.ok_).toEqual([1]);
    expect(kotak().hidden).toBe(true);
  });

  it('hitung mundur berjalan dan kotak tertutup sendiri saat waktunya habis', async () => {
    vi.useFakeTimers();
    try {
      await pasang(keadaanTukar(), 1);
      expect(document.getElementById('hitungKotak')!.textContent).toBe('20');
      vi.advanceTimersByTime(5_000);
      expect(document.getElementById('hitungKotak')!.textContent).toBe('15');
      vi.advanceTimersByTime(15_500);
      expect(kotak().hidden).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('pemain lain dan pelaku tidak melihat kotak dan tidak melihat tulisan menunggu', async () => {
    await pasang(keadaanTukar(), 2);
    expect(kotak().hidden).toBe(true);
    const st = document.getElementById('status')!;
    expect(st.hidden).toBe(true);
    expect(document.body.textContent).not.toContain('Menunggu');
    await pasang(keadaanTukar(), 0);
    expect(kotak().hidden).toBe(true);
    expect(document.body.textContent).not.toContain('Menunggu');
  });

  it('dua kejadian untuk korban yang sama: satu kotak berurutan, satu OK', async () => {
    const k = keadaanTukar();
    k.kotak!.push({ kursi: 1, teks: '@0 memasukkanmu ke penjara dengan Masuk Penjara: giliranmu berikutnya dilewati.', nomor: 2 });
    const s = await pasang(k, 1, Date.now() + 20_000);
    const p = [...kotak().querySelectorAll('p:not(.sub)')].map((x) => x.textContent);
    expect(p).toHaveLength(2);
    expect(p[0]).toMatch(/^Jensen Uang menukar bankmu/);
    expect(p[1]).toBe('Jensen Uang memasukkanmu ke penjara dengan Masuk Penjara: giliranmu berikutnya dilewati.');
    expect(kotak().querySelectorAll('#okKotak')).toHaveLength(1);
    document.getElementById('okKotak')!.click();
    expect(s.ok_).toEqual([2]);
    expect(kotak().hidden).toBe(true);
  });

  it('korban ditanya: kotak tertutup dan teksnya tampil di atas jendela pertanyaan', async () => {
    // Jensen Uang merampok Rani, lalu memalak Rani: Rani ditanya membayar.
    let k = siapkan(2);
    k.pemain[0].nama = 'Jensen Uang';
    k.pemain[1].nama = 'Rani';
    tangan(k, 0, ['a12', 'a19']);
    bank(k, 1, ['u05', 'u12']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a12' });
    k = jalan(k, 0, { jenis: 'pilih', properti: null, bank: 'u05' });
    k = jalan(k, 0, { jenis: 'main', kartu: 'a19', sasaran: 1 });
    expect(k.tanya).toEqual(expect.objectContaining({ kursi: 1, jenis: 'bayar' }));
    // Server menandai kotaknya sebagai sudah ditanya.
    k.kotak = k.kotak!.map((x) => ({ ...x, tanya: true }));
    await pasang(k, 1);
    expect(kotak().hidden).toBe(true);
    const lembar = document.getElementById('lembar')!;
    const atas = document.getElementById('kotakTanya')!;
    expect(lembar.contains(atas)).toBe(true);
    expect(atas.textContent).toBe('Jensen Uang merampok bankmu dengan Rampok: kartu 2 Keping pindah ke bank Jensen Uang.');
    // Teksnya di atas pertanyaan, dan tombol Bayar tetap bisa ditekan.
    expect(lembar.innerHTML.indexOf('kotakTanya')).toBeLessThan(lembar.innerHTML.indexOf('<h2'));
    expect((document.getElementById('bayar') as HTMLButtonElement).disabled).toBe(false);
  });
});
