// @vitest-environment happy-dom
// Revisi 2 nomor 5: kotak pemberitahuan di layar korban (tombol OK dan hitung mundur),
// dan "Menunggu <nama>..." di layar pemain lain.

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
    expect(kotak().textContent).toMatch(/Jensen Uang menukar bankmu! \d+ Keping hilang, kamu mendapat 1 Keping\./);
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

  it('pemain lain tidak melihat kotak, hanya "Menunggu Rani..."', async () => {
    await pasang(keadaanTukar(), 2);
    expect(kotak().hidden).toBe(true);
    const st = document.getElementById('status')!;
    expect(st.hidden).toBe(false);
    expect(st.textContent).toBe('Menunggu Rani...');
    // Pelaku juga hanya melihat tulisan menunggu.
    await pasang(keadaanTukar(), 0);
    expect(kotak().hidden).toBe(true);
    expect(document.getElementById('status')!.textContent).toBe('Menunggu Rani...');
  });

  it('beberapa korban: semua nama disebut', async () => {
    const k = keadaanTukar();
    k.kotak!.push({ kursi: 2, teks: 'tes', nomor: 2 });
    await pasang(k, 0);
    expect(document.getElementById('status')!.textContent).toBe('Menunggu Rani dan Dimas...');
  });
});
