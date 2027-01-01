// @vitest-environment happy-dom
// Revisi 2 nomor 1-4: tanda kartu yang dibuang, posisi gulir saat memilih, tempat tetap untuk
// peringatan di layar bayar, dan dasar sewa yang dicatat saat kartu sewa dimainkan.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { bank, jalan, meja as taruhMeja, siapkan, tangan } from './bantu.js';
import { pandangan } from '../src/bot/pandangan.js';
import { langkahSah } from '../src/aturan/sah.js';
import { terapkan } from '../src/aturan/terapkan.js';
import type { Keadaan } from '../src/aturan/keadaan.js';
import type { Langkah } from '../src/aturan/langkah.js';
import type { Kiriman } from '../src/tampilan/sumber.js';

/** Sumber meja untuk tes: satu kursi manusia, tanpa bot. */
class Sumber {
  private fn: ((k: Kiriman) => void)[] = [];
  constructor(public k: Keadaan, readonly kursi = 0) {}
  kiriman(): Kiriman {
    return { pandangan: pandangan(this.k, this.kursi), sah: langkahSah(this.k, this.kursi) };
  }
  dengar(f: (k: Kiriman) => void): void {
    this.fn.push(f);
    f(this.kiriman());
  }
  kirim(l: Langkah): { ok: true } | { ok: false; alasan: string } {
    const h = terapkan(this.k, this.kursi, l);
    if (!h.ok) return h;
    this.k = h.keadaan;
    for (const f of this.fn) f(this.kiriman());
    return { ok: true };
  }
}

async function pasang(k: Keadaan, kursi = 0): Promise<Sumber> {
  document.body.innerHTML = '<div id="app"></div><div id="pesan"></div>';
  vi.resetModules();
  const m = await import('../src/tampilan/web/meja.js');
  const s = new Sumber(k, kursi);
  m.pasangSumber(s);
  return s;
}

const lembar = () => document.getElementById('lembar')!;
function ketuk(el: Element | null | undefined): void {
  if (!el) throw new Error('Tombol tidak ditemukan.');
  (el as HTMLElement).click();
}
const bacaCss = () => readFileSync(join(__dirname, '../src/tampilan/web/gaya.css'), 'utf8');
const teksDasar = () => [...lembar().querySelectorAll('p')].find((p) => p.textContent?.startsWith('Dasar sewa'))?.textContent ?? '';

/** Kursi 0 harus membuang 2 kartu (tangan 9). */
function keadaanBuang(): Keadaan {
  const k = siapkan(2);
  tangan(k, 0, ['u01', 'u02', 'u03', 'u04', 'u05', 'u06', 'u07', 'u08', 'u09']);
  const h = jalan(k, 0, { jenis: 'selesai' });
  expect(h.fase).toBe('buang');
  return h;
}

/** Kursi 1 ditagih sewa Merah 3 Keping oleh kursi 0, bank 2 + 1 Keping (pas, keduanya terpilih di awal). */
function keadaanBayar(): Keadaan {
  let k = siapkan(2);
  taruhMeja(k, 0, 'merah', ['p12', 'p13']);
  tangan(k, 0, ['s03']);
  bank(k, 1, ['u05', 'u01']);
  k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
  expect(k.tanya).toMatchObject({ kursi: 1, jenis: 'bayar' });
  return k;
}

/**
 * Kursi 1 (Merah 2 kartu) memainkan Tagih Sewa Ganda Merah: kursi 2 ditagih dulu, lalu kursi 0.
 * Kursi 2 membayar dengan properti Merah, jadi kelompok Merah penagih menjadi 3 kartu.
 */
function keadaanDuaLawan(): Keadaan {
  let k = siapkan(3);
  taruhMeja(k, 1, 'merah', ['p12', 'p13']);
  taruhMeja(k, 2, 'merah', ['p14']);
  tangan(k, 1, ['s08']);
  bank(k, 0, ['u12', 'u13']);
  k.giliran = 1;
  k = jalan(k, 1, { jenis: 'main', kartu: 's08', warna: 'merah' });
  expect(k.tanya).toMatchObject({ kursi: 2, jenis: 'bayar' });
  k = jalan(k, 2, { jenis: 'bayar', kartu: ['p14'] });
  expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'bayar' });
  expect(k.pemain[1].meja.find((g) => g.warna === 'merah')!.kartu).toHaveLength(3);
  return k;
}

describe('1. kartu yang dibuang diberi tanda jelas', () => {
  it('kartu terpilih: aria-pressed, kelas pilih, dan label Dibuang', async () => {
    await pasang(keadaanBuang());
    expect(lembar().querySelector('h2')!.textContent).toBe('Buang 2 kartu');
    const k = () => lembar().querySelector('[data-buang="u03"]')!;
    expect(k().getAttribute('aria-pressed')).toBe('false');
    expect(k().querySelector('.tanda')).toBeNull();
    ketuk(k());
    expect(k().getAttribute('aria-pressed')).toBe('true');
    expect(k().classList.contains('pilih')).toBe(true);
    expect(k().querySelector('.tanda')!.textContent).toBe('Dibuang');
    expect(lembar().querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
    ketuk(k());
    expect(k().getAttribute('aria-pressed')).toBe('false');
    expect(k().querySelector('.tanda')).toBeNull();
  });

  it('CSS: kartu terpilih memakai bingkai tebal (box-shadow), label punya gaya', () => {
    const css = bacaCss();
    expect(css).toMatch(/\.k\.pilih\{[^}]*box-shadow:/);
    expect(css).toMatch(/\.k \.tanda\{/);
  });
});

describe('2. posisi gulir tetap saat memilih', () => {
  it('Buang kartu: memilih kartu tidak melompat ke atas', async () => {
    await pasang(keadaanBuang());
    lembar().scrollTop = 150;
    ketuk(lembar().querySelector('[data-buang="u08"]'));
    expect(lembar().scrollTop).toBe(150);
    expect(lembar().querySelector('[data-buang="u08"]')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('layar bayar: memilih dan membatalkan kartu tidak melompat ke atas', async () => {
    await pasang(keadaanBayar(), 1);
    lembar().scrollTop = 90;
    ketuk(lembar().querySelector('[data-aset="u01"]'));
    expect(lembar().scrollTop).toBe(90);
    ketuk(lembar().querySelector('[data-aset="u01"]'));
    expect(lembar().scrollTop).toBe(90);
  });

  it('memilih properti atau bank lawan tidak melompat ke atas', async () => {
    const k0 = siapkan(2, { kartuTambahan: true });
    taruhMeja(k0, 1, 'merah', ['p12', 'p13']);
    bank(k0, 1, ['u17']);
    tangan(k0, 0, ['t10']);
    await pasang(jalan(k0, 0, { jenis: 'main', kartu: 't10' }));
    lembar().scrollTop = 200;
    ketuk(lembar().querySelector('[data-prop="p13"]'));
    expect(lembar().scrollTop).toBe(200);
    ketuk(lembar().querySelector('[data-bank="u17"]'));
    expect(lembar().scrollTop).toBe(200);
    expect(lembar().querySelector('[data-bank="u17"]')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('jendela baru tetap mulai dari atas', async () => {
    const k0 = siapkan(2);
    taruhMeja(k0, 1, 'merah', ['p12', 'p13']);
    tangan(k0, 0, ['a07']);
    await pasang(jalan(k0, 0, { jenis: 'main', kartu: 'a07' }));
    lembar().scrollTop = 200;
    ketuk(lembar().querySelector('[data-kartu]'));
    expect(lembar().scrollTop).toBe(0);
  });
});

describe('3. layar bayar tidak bergeser saat pilihan berubah', () => {
  it('peringatan kurang bayar selalu ada, hanya disembunyikan', async () => {
    await pasang(keadaanBayar(), 1);
    const ingat = () => lembar().querySelector('#kurang')!;
    const urutan = () => [...lembar().children].map((e) => e.id || e.getAttribute('data-aset') || e.tagName).join(',');
    // Pilihan awal cukup: peringatan ada tetapi tersembunyi.
    expect(ingat()).not.toBeNull();
    expect(ingat().classList.contains('sembunyi')).toBe(true);
    const awal = urutan();
    // Batalkan satu pilihan: total kurang dari tagihan, peringatan tampil di tempat yang sama.
    expect(lembar().querySelectorAll('[aria-pressed="true"][data-aset]')).toHaveLength(2);
    ketuk(lembar().querySelector('[data-aset="u01"]'));
    expect(lembar().querySelector('.jumlah')!.textContent).toBe('Dipilih 2 dari 3 Keping');
    expect(ingat().classList.contains('sembunyi')).toBe(false);
    expect(urutan()).toBe(awal);
  });

  it('CSS: peringatan bertinggi tetap dan disembunyikan dengan visibility', () => {
    const css = bacaCss();
    expect(css).toMatch(/\.ingat\{[^}]*min-height:/);
    expect(css).toMatch(/\.ingat\.sembunyi\{visibility:hidden\}/);
  });
});

describe('4. dasar sewa dicatat saat kartu sewa dimainkan', () => {
  it('aksi sewa menyimpan dasar, dan pandangan membawanya', () => {
    const k = keadaanDuaLawan();
    expect(k.aksi!.dasar).toEqual({ warna: 'merah', jumlah: 2, ukuran: 3, renovasi: false });
    expect(pandangan(k, 0).aksi!.dasar).toEqual({ warna: 'merah', jumlah: 2, ukuran: 3, renovasi: false });
  });

  it('lawan kedua melihat 2 dari 3 walau kelompok penagih sudah bertambah', async () => {
    await pasang(keadaanDuaLawan(), 0);
    expect(teksDasar()).toBe('Dasar sewa: Merah milik B, 2 dari 3 kartu, sewa ganda.');
  });

  it('ruang tersimpan lama tanpa dasar: tetap termuat, keterangan dihitung dari meja penagih', async () => {
    const k: Keadaan = JSON.parse(JSON.stringify(keadaanDuaLawan()));
    delete k.aksi!.dasar;
    await pasang(k, 0);
    expect(teksDasar()).toBe('Dasar sewa: Merah milik B, 3 dari 3 kartu, sewa ganda.');
  });
});
