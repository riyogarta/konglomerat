// @vitest-environment happy-dom
// Layar meja (tahap 3) dengan keadaan buatan: jendela keputusan, daftar pilihan, dan menang.
// Sejak tahap 4 bagian 2 layar meja ada di src/tampilan/web/meja.ts dan bentuk kiriman di
// src/tampilan/sumber.ts (meja latihan dihapus). Isi tes tidak berubah.

import { describe, expect, it, vi } from 'vitest';
import { bank, jalan, meja as taruhMeja, siapkan, tangan, utang } from './bantu.js';
import { pandangan } from '../src/bot/pandangan.js';
import { langkahSah } from '../src/aturan/sah.js';
import { terapkan } from '../src/aturan/terapkan.js';
import type { Keadaan } from '../src/aturan/keadaan.js';
import type { Langkah } from '../src/aturan/langkah.js';
import type { Kiriman } from '../src/tampilan/sumber.js';

/** Sumber meja untuk tes: kursi 0 manusia, tanpa bot. */
class Sumber {
  readonly kursi = 0;
  private fn: ((k: Kiriman) => void)[] = [];
  constructor(public k: Keadaan) {}
  kiriman(): Kiriman {
    return { pandangan: pandangan(this.k, 0), sah: langkahSah(this.k, 0) };
  }
  dengar(f: (k: Kiriman) => void): void {
    this.fn.push(f);
    f(this.kiriman());
  }
  kirim(l: Langkah): { ok: true } | { ok: false; alasan: string } {
    const h = terapkan(this.k, 0, l);
    if (!h.ok) return h;
    this.k = h.keadaan;
    for (const f of this.fn) f(this.kiriman());
    return { ok: true };
  }
}

async function pasang(k: Keadaan): Promise<Sumber> {
  document.body.innerHTML = '<div id="app"></div><div id="pesan"></div>';
  vi.resetModules();
  const m = await import('../src/tampilan/web/meja.js');
  const s = new Sumber(k);
  m.pasangSumber(s);
  return s;
}

const lembar = () => document.getElementById('lembar')!;
const terbuka = () => document.getElementById('tirai')!.classList.contains('b');
function ketuk(el: Element | null | undefined): void {
  if (!el) throw new Error('Tombol tidak ditemukan.');
  (el as HTMLElement).click();
}
const tombol = (teks: string) => [...lembar().querySelectorAll('button')].find((b) => b.textContent?.trim() === teks) ?? null;

/** Lawan (kursi 1) memainkan Akuisisi Properti kepada kursi 0 yang punya Tidak!. */
function keadaanTidak(): Keadaan {
  const k0 = siapkan(2);
  taruhMeja(k0, 0, 'merah', ['p12']);
  tangan(k0, 0, ['a38']);
  tangan(k0, 1, ['a07']);
  k0.giliran = 1;
  let k = jalan(k0, 1, { jenis: 'main', kartu: 'a07' });
  k = jalan(k, 1, { jenis: 'pilih', properti: 'p12', bank: null });
  expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'tidak' });
  return k;
}

/** Kursi 1 menebus Surat Utang kepada kursi 0 dengan Palak. */
function keadaanTerima(): Keadaan {
  const k0 = siapkan(2);
  utang(k0, 1, 0);
  tangan(k0, 1, ['a19']);
  k0.giliran = 1;
  k0.fase = 'lunasi';
  const k = jalan(k0, 1, { jenis: 'lunasi', kartu: 'a19', penerima: 0 });
  expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'terima' });
  return k;
}

describe('jendela keputusan tidak boleh hilang (bug 1)', () => {
  it('Pakai Tidak!: ketuk kartu lalu Tutup, jendela keputusan kembali', async () => {
    await pasang(keadaanTidak());
    expect(tombol('Pakai Tidak!')).not.toBeNull();
    ketuk(lembar().querySelector('[data-kartu]'));
    expect(tombol('Pakai Tidak!')).toBeNull();
    ketuk(lembar().querySelector('[data-tutup]'));
    expect(terbuka()).toBe(true);
    expect(tombol('Pakai Tidak!')).not.toBeNull();
    expect(tombol('Terima saja')).not.toBeNull();
  });

  it('kartu pelunasan Surat Utang: ketuk kartu lalu Tutup, pilihan kembali', async () => {
    await pasang(keadaanTerima());
    expect(tombol('Simpan ke bank')).not.toBeNull();
    ketuk(lembar().querySelector('[data-kartu]'));
    ketuk(lembar().querySelector('[data-tutup]'));
    expect(terbuka()).toBe(true);
    expect(tombol('Simpan ke bank')).not.toBeNull();
  });

  it('keterangan kartu ditutup lewat latar atau Escape: jendela keputusan kembali', async () => {
    await pasang(keadaanTidak());
    ketuk(lembar().querySelector('[data-kartu]'));
    ketuk(document.getElementById('tirai'));
    expect(tombol('Pakai Tidak!')).not.toBeNull();
    ketuk(lembar().querySelector('[data-kartu]'));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(terbuka()).toBe(true);
    expect(tombol('Pakai Tidak!')).not.toBeNull();
  });

  it('memilih kartu lawan: kartu aksi diketuk lalu ditutup, pilihan tetap tersimpan', async () => {
    const k0 = siapkan(2);
    taruhMeja(k0, 1, 'merah', ['p12', 'p13']);
    tangan(k0, 0, ['a07']);
    const k = jalan(k0, 0, { jenis: 'main', kartu: 'a07' });
    await pasang(k);
    ketuk(lembar().querySelector('[data-prop="p13"]'));
    ketuk(lembar().querySelector('[data-kartu]'));
    ketuk(lembar().querySelector('[data-tutup]'));
    expect(terbuka()).toBe(true);
    expect(lembar().querySelector('[data-prop="p13"]')!.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('Akuisisi Properti hanya menampilkan properti (bug 3)', () => {
  function akuisisi(kartuAksi: string) {
    const k0 = siapkan(2, { kartuTambahan: true });
    taruhMeja(k0, 1, 'merah', ['p12']);
    bank(k0, 1, ['u17']);
    tangan(k0, 0, [kartuAksi]);
    return jalan(k0, 0, { jenis: 'main', kartu: kartuAksi });
  }

  it('langkah sah Akuisisi Properti tidak memuat kartu bank', () => {
    const sah = langkahSah(akuisisi('a07'), 0).filter((l) => l.jenis === 'pilih');
    expect(sah.length).toBeGreaterThan(0);
    for (const l of sah) if (l.jenis === 'pilih') expect(l.bank).toBeNull();
  });

  it('langkah sah Rampok tidak memuat properti', () => {
    const sah = langkahSah(akuisisi('a12'), 0).filter((l) => l.jenis === 'pilih');
    expect(sah.length).toBeGreaterThan(0);
    for (const l of sah) if (l.jenis === 'pilih') expect(l.properti).toBeNull();
  });

  it('Inflasi tetap memuat properti dan bank', () => {
    const sah = langkahSah(akuisisi('t10'), 0).filter((l) => l.jenis === 'pilih');
    expect(sah.some((l) => l.jenis === 'pilih' && l.properti && l.bank)).toBe(true);
  });

  it('jendela Akuisisi Properti hanya berisi properti', async () => {
    await pasang(akuisisi('a07'));
    expect(lembar().querySelector('[data-prop="p12"]')).not.toBeNull();
    expect(lembar().querySelector('[data-bank]')).toBeNull();
    expect(lembar().textContent).not.toContain('Bank');
  });

  it('jendela Rampok hanya berisi kartu bank', async () => {
    await pasang(akuisisi('a12'));
    expect(lembar().querySelector('[data-bank="u17"]')).not.toBeNull();
    expect(lembar().querySelector('[data-prop]')).toBeNull();
  });
});

describe('pemain manusia menang', () => {
  it('meletakkan properti yang melengkapi set ketiga: layar menampilkan Kamu menang!', async () => {
    const k = siapkan(3);
    taruhMeja(k, 0, 'cokelat', ['p01', 'p02']);
    taruhMeja(k, 0, 'biru_tua', ['p21', 'p22']);
    taruhMeja(k, 0, 'merah', ['p12', 'p13']);
    tangan(k, 0, ['p14']);
    const s = await pasang(k);
    ketuk(document.querySelector('#kartu [data-kartu="p14"]'));
    ketuk(tombol('Letakkan di meja'));
    expect(s.k.fase).toBe('selesai');
    expect(s.k.pemenang).toBe(0);
    expect(lembar().querySelector('h2')!.textContent).toBe('Kamu menang!');
  });
});
