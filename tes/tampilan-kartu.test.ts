// Tahap 3: muka kartu. Semua 125 kartu punya gambar dari mockup-kartu.html,
// dan nama serta teksnya diambil dari data kartu.

import { describe, expect, it } from 'vitest';
import { idDek, kartu } from '../src/aturan/kartu.js';
import { gambarKartu, htmlKartu, htmlPunggung, esc, namaDiKartu } from '../src/tampilan/kartu.js';
import { GAMBAR } from '../src/tampilan/gambar.js';

describe('muka kartu', () => {
  const semua = idDek(true);

  it('semua 125 kartu punya gambar', () => {
    expect(semua.length).toBe(125);
    for (const id of semua) expect(() => gambarKartu(id), id).not.toThrow();
  });

  it('setiap gambar di mockup dipakai minimal satu kartu', () => {
    const dipakai = new Set(semua.map((id) => gambarKartu(id)));
    const tidak = Object.entries(GAMBAR).filter(([k, g]) => k !== 'punggung' && !dipakai.has(g)).map(([k]) => k);
    expect(tidak).toEqual([]);
  });

  it('nama dan teks kartu diambil dari data kartu', () => {
    for (const id of semua) {
      const c = kartu(id);
      const h = htmlKartu(id);
      expect(h, id).toContain(esc(c.nama));
      if ('teks' in c) expect(h.replace(/\u00a0/g, ' '), id).toContain(esc(c.teks));
    }
  });

  it('properti Bandara ditulis tanpa kata "Bandara" di muka kartu, seperti mockup', () => {
    const bandara = semua.map(kartu).filter((c) => c.jenis === 'properti' && c.warna === 'bandara');
    expect(bandara.length).toBe(4);
    for (const c of bandara) {
      const pendek = namaDiKartu(c);
      expect(pendek).not.toMatch(/^Bandara /);
      const h = htmlKartu(c.id);
      // Pita nama memakai nama pendek, keterangan (aria-label) tetap nama lengkap.
      // Nama lebih dari 14 huruf diberi kelas m (huruf lebih kecil), seperti mockup.
      expect(h).toMatch(new RegExp(`<span class="n( m)?">${esc(pendek)}<small>`));
      expect(h).toContain(`aria-label="${esc(c.nama)}"`);
    }
    const lain = semua.map(kartu).find((c) => c.jenis === 'properti' && c.warna !== 'bandara')!;
    expect(namaDiKartu(lain)).toBe(lain.nama);
  });

  it('tulisan kartu Renovasi yang baru dipakai', () => {
    const id = semua.find((x) => kartu(x).nama === 'Renovasi')!;
    expect(htmlKartu(id)).toContain('Satu warna hanya boleh satu Renovasi.');
  });

  it('Inflasi tidak punya lingkaran nilai', () => {
    const id = semua.find((x) => kartu(x).nama === 'Inflasi')!;
    expect(htmlKartu(id)).not.toContain('class="v"');
  });

  it('punggung kartu ada', () => {
    expect(htmlPunggung()).toContain('<svg');
  });
});
