// Tahap 3: tanda tangan coretan di Surat Utang (kartu-dan-aturan.md bagian 9).

import { describe, expect, it } from 'vitest';
import { benihNama, suratSvg, ttdSvg } from '../src/tampilan/ttd.js';

const NAMA = ['Rani', 'Dimas', 'Kamu', 'Stip Balsem', 'Jeff Besok', 'Mark Sugihberg', 'Amancio Warteg', 'A', 'rani'];

describe('tanda tangan coretan', () => {
  it('nama yang sama selalu menghasilkan coretan yang sama', () => {
    for (const n of NAMA) expect(ttdSvg(n)).toBe(ttdSvg(n));
  });

  it('nama berbeda menghasilkan coretan berbeda', () => {
    const hasil = new Set(NAMA.map((n) => ttdSvg(n)));
    expect(hasil.size).toBe(NAMA.length);
  });

  it('huruf depan terbaca besar, lalu coretan dan garis bawah', () => {
    const s = ttdSvg('dimas');
    expect(s).toMatch(/<text[^>]*>D<\/text>/);
    expect(s.match(/<path /g)?.length).toBe(2);
  });

  it('nama panjang ditulis lebih kecil', () => {
    const besar = (s: string) => Number(s.match(/font-size="([\d.]+)"/)![1]);
    expect(besar(ttdSvg('Mark Sugihberg'))).toBeLessThan(besar(ttdSvg('Rani')));
  });

  it('coretan tetap di dalam surat', () => {
    for (const n of NAMA) {
      const angka = [...ttdSvg(n).matchAll(/d="([^"]+)"/g)].flatMap((m) => m[1].match(/-?[\d.]+/g)!.map(Number));
      expect(angka.length).toBeGreaterThan(10);
    }
  });

  it('nama di surat di-escape', () => {
    expect(suratSvg('<b>', '#ffb45e')).not.toContain('<b>');
    expect(benihNama('Rani')).not.toBe(benihNama('Rani 2'));
  });
});
