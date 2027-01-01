// @vitest-environment happy-dom
// Revisi 2 nomor 8 sampai 23: jendela bagi tanpa penerima bawaan, incaran di pertanyaan Tidak!,
// tanda penjara, pilihan yang sia-sia, pemilik warna, klik ganda, alasan per kartu, catatan
// permainan (bayar dengan properti, pelunasan, batas giliran), layar pemenang, dan tombol bayar.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bank, jalan, meja as taruhMeja, siapkan, tangan, utang } from './bantu.js';
import { pandangan } from '../src/bot/pandangan.js';
import { langkahSah } from '../src/aturan/sah.js';
import { terapkan } from '../src/aturan/terapkan.js';
import { judulTanya, pilihanKartu } from '../src/tampilan/pilihan.js';
import type { Keadaan } from '../src/aturan/keadaan.js';
import type { Langkah } from '../src/aturan/langkah.js';
import type { Kiriman } from '../src/tampilan/sumber.js';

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
const terbuka = () => document.getElementById('tirai')!.classList.contains('b');
function ketuk(el: Element | null | undefined): void {
  if (!el) throw new Error('Tombol tidak ditemukan.');
  (el as HTMLElement).click();
}
const tombol = (teks: string) => [...lembar().querySelectorAll('button')].find((b) => b.textContent?.trim() === teks) ?? null;
function pilihPenerima(id: string, kursi: number): void {
  const s = lembar().querySelector(`select[data-ke="${id}"]`) as HTMLSelectElement;
  s.value = String(kursi);
  s.dispatchEvent(new Event('change', { bubbles: true }));
}
const bacaCss = (f: string) => readFileSync(join(__dirname, '../src/tampilan/web', f), 'utf8');

afterEach(() => {
  vi.useRealTimers();
});

describe('8. Sita Aset: penerima dipilih sendiri', () => {
  /** Kursi 1 memainkan Sita Aset kepada kursi 0 yang punya 3 properti; 3 pemain. */
  function keadaanSita(): Keadaan {
    const k0 = siapkan(3);
    taruhMeja(k0, 0, 'merah', ['p12', 'p13']);
    taruhMeja(k0, 0, 'jingga', ['p09']);
    tangan(k0, 1, ['a10']);
    k0.giliran = 1;
    const k = jalan(k0, 1, { jenis: 'main', kartu: 'a10', sasaran: 0 });
    expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'bagi' });
    return k;
  }

  it('tanpa simpanan dan penerima bawaan; Bagikan aktif setelah semuanya dipilih; pilihan tetap saat digambar ulang', async () => {
    const s = await pasang(keadaanSita());
    const bagikan = () => lembar().querySelector('#bagikan') as HTMLButtonElement;
    expect(lembar().querySelectorAll('[data-simpan][aria-pressed="true"]')).toHaveLength(0);
    for (const sel of lembar().querySelectorAll<HTMLSelectElement>('select[data-ke]')) expect(sel.value).toBe('');
    expect(bagikan().disabled).toBe(true);
    pilihPenerima('p13', 2);
    pilihPenerima('p09', 1);
    expect(bagikan().disabled).toBe(true);
    ketuk(lembar().querySelector('[data-simpan="p12"]'));
    // Lembar digambar ulang: penerima yang sudah dipilih tetap ada.
    expect((lembar().querySelector('select[data-ke="p13"]') as HTMLSelectElement).value).toBe('2');
    expect((lembar().querySelector('select[data-ke="p09"]') as HTMLSelectElement).value).toBe('1');
    expect(lembar().querySelector('select[data-ke="p12"]')).toBeNull();
    expect(bagikan().disabled).toBe(false);
    ketuk(bagikan());
    expect(s.k.pemain[0].meja.flatMap((g) => g.kartu)).toEqual(['p12']);
    expect(s.k.pemain[2].meja.flatMap((g) => g.kartu)).toContain('p13');
    expect(s.k.pemain[1].meja.flatMap((g) => g.kartu)).toContain('p09');
  });

  it('memilih ulang "Pilih penerima" mematikan Bagikan lagi', async () => {
    await pasang(keadaanSita());
    ketuk(lembar().querySelector('[data-simpan="p12"]'));
    pilihPenerima('p13', 2);
    pilihPenerima('p09', 2);
    expect((lembar().querySelector('#bagikan') as HTMLButtonElement).disabled).toBe(false);
    const s = lembar().querySelector('select[data-ke="p09"]') as HTMLSelectElement;
    s.value = '';
    s.dispatchEvent(new Event('change', { bubbles: true }));
    expect((lembar().querySelector('#bagikan') as HTMLButtonElement).disabled).toBe(true);
  });

  it('dua pemain: penerimanya langsung lawan satu-satunya, tanpa pilihan', async () => {
    const k0 = siapkan(2);
    bank(k0, 0, ['u05', 'u12']);
    tangan(k0, 1, ['a15']);
    k0.giliran = 1;
    const s = await pasang(jalan(k0, 1, { jenis: 'main', kartu: 'a15', sasaran: 0 }));
    expect(lembar().querySelector('select')).toBeNull();
    expect((lembar().querySelector('#bagikan') as HTMLButtonElement).disabled).toBe(true);
    ketuk(lembar().querySelector('[data-simpan="u12"]'));
    expect(lembar().textContent).toContain('ke B');
    ketuk(lembar().querySelector('#bagikan'));
    expect(s.k.pemain[0].bank).toEqual(['u12']);
    expect(s.k.pemain[1].bank).toContain('u05');
  });
});

describe('9. incaran disebut saat ditanya soal Tidak!', () => {
  it('Akuisisi Warna: "Jeff Besok mengincar properti Merah milikmu"', () => {
    const k0 = siapkan(2);
    k0.pemain[1].nama = 'Jeff Besok';
    taruhMeja(k0, 0, 'merah', ['p12', 'p13']);
    tangan(k0, 0, ['a38']);
    tangan(k0, 1, ['a04']);
    k0.giliran = 1;
    const k = jalan(k0, 1, { jenis: 'main', kartu: 'a04', warna: 'merah' });
    expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'tidak' });
    expect(judulTanya(pandangan(k, 0))).toBe('Jeff Besok memainkan Akuisisi Warna kepadamu. Jeff Besok mengincar properti Merah milikmu (2 kartu).');
  });

  it('Razia: menyebut jenis kartu, bukan isi tangan', () => {
    const k0 = siapkan(2);
    tangan(k0, 0, ['a38', 'u17']);
    tangan(k0, 1, ['a25']);
    k0.giliran = 1;
    const k = jalan(k0, 1, { jenis: 'main', kartu: 'a25', sasaran: 0, jenisTangan: 'uang' });
    const j = judulTanya(pandangan(k, 0));
    expect(j).toContain('B mengincar semua kartu uang di tanganmu.');
    expect(j).not.toContain('10 Keping');
  });

  /** Kursi 1 memainkan kartuAksi kepada kursi 0 yang punya Tidak!; judul pertanyaan untuk kursi 0. */
  function tanya(kartuAksi: string, susun: (k: Keadaan) => Record<string, unknown>): string {
    const k0 = siapkan(2, { kartuTambahan: true });
    tangan(k0, 0, ['a38']);
    tangan(k0, 1, [kartuAksi]);
    const p = susun(k0);
    k0.giliran = 1;
    const k = jalan(k0, 1, { jenis: 'main', kartu: kartuAksi, sasaran: 0, ...p } as Langkah);
    expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'tidak' });
    return judulTanya(pandangan(k, 0));
  }

  it('Akuisisi Paksa menyebut set dan jumlah kartunya', () => {
    expect(tanya('a01', (k) => ({ kelompok: taruhMeja(k, 0, 'cokelat', ['p01', 'p02'], 'a28') })))
      .toBe('B memainkan Akuisisi Paksa kepadamu. B mengincar set Cokelat milikmu, 2 kartu beserta Renovasinya.');
  });

  it('Tukar Paksa menyebut isi kedua bank', () => {
    expect(tanya('a17', (k) => {
      bank(k, 0, ['u17']);
      bank(k, 1, ['u01']);
      return {};
    })).toBe('B memainkan Tukar Paksa kepadamu. B ingin menukar bankmu (10 Keping) dengan bank B (1 Keping).');
  });

  it('Masuk Penjara, Operasi Tangkap Tangan, Utang Paksa, Sita Aset, Kena Pajak', () => {
    expect(tanya('t01', () => ({}))).toContain('B ingin memasukkan kamu ke penjara');
    expect(tanya('t03', (k) => {
      taruhMeja(k, 0, 'cokelat', ['p01', 'p02']);
      taruhMeja(k, 0, 'biru_tua', ['p21', 'p22']);
      bank(k, 0, ['u01']);
      return {};
    })).toContain('B mengincar semua hartamu');
    expect(tanya('a22', () => ({}))).toContain('B mengincar satu Surat Utang milikmu.');
    expect(tanya('a10', (k) => (taruhMeja(k, 0, 'merah', ['p12', 'p13']), {}))).toContain('B menyita propertimu');
    expect(tanya('a15', (k) => (bank(k, 0, ['u01', 'u05']), {}))).toContain('B memajaki bankmu');
  });

  it('tagihan: warna sewa disebut di layar bayar', () => {
    const k0 = siapkan(2);
    taruhMeja(k0, 1, 'merah', ['p12', 'p13']);
    bank(k0, 0, ['u05']);
    tangan(k0, 1, ['s03']);
    k0.giliran = 1;
    const k = jalan(k0, 1, { jenis: 'main', kartu: 's03', warna: 'merah' });
    expect(judulTanya(pandangan(k, 0))).toBe('B menagihmu 3 Keping, sewa Merah, lewat Tagih Sewa.');
  });

  it('pelaku yang ditanya membalas Tidak! melihat incarannya sendiri', () => {
    const k0 = siapkan(2);
    taruhMeja(k0, 1, 'merah', ['p12']);
    tangan(k0, 0, ['a04', 'a38']);
    tangan(k0, 1, ['a39']);
    let k = jalan(k0, 0, { jenis: 'main', kartu: 'a04', warna: 'merah' });
    k = jalan(k, 1, { jenis: 'tidak', kartu: 'a39' });
    expect(k.tanya).toMatchObject({ kursi: 0, jenis: 'tidak' });
    expect(judulTanya(pandangan(k, 0))).toBe('B memakai Tidak! untuk menangkis Akuisisi Warna. Kamu mengincar properti Merah milik B (1 kartu).');
  });
});

describe('10. tanda penjara untuk kursi sendiri', () => {
  it('tampil dengan sisa giliran, hilang kalau tidak di penjara', async () => {
    const k = siapkan(2);
    k.pemain[0].penjara = 2;
    k.giliran = 1;
    await pasang(k);
    const st = document.getElementById('status')!;
    expect(st.hidden).toBe(false);
    expect(st.textContent).toContain('Kamu di penjara. 2 giliranmu berikutnya dilewati.');
    k.pemain[0].penjara = 0;
    await pasang(k);
    expect(document.getElementById('penjaraku')).toBeNull();
  });
});

describe('11. pilihan yang pasti sia-sia tidak ditawarkan', () => {
  it('Razia ke lawan bertangan kosong tidak ditawarkan; jenis yang mungkin tidak ada tetap ditawarkan', () => {
    const k = siapkan(3);
    tangan(k, 0, ['a25']);
    tangan(k, 2, ['u01']);
    const sah = langkahSah(k, 0);
    expect(sah.some((l) => l.jenis === 'main' && l.sasaran === 1)).toBe(true);
    const p = pilihanKartu(pandangan(k, 0), sah, 'a25');
    const sasaran = p.flatMap((x) => (x.langkah.jenis === 'main' ? [x.langkah.sasaran] : []));
    expect(sasaran).not.toContain(1);
    expect(p.filter((x) => x.langkah.jenis === 'main' && x.langkah.sasaran === 2)).toHaveLength(3);
  });

  it('Kena Pajak ke bank berisi satu kartu dan Tukar Paksa ke bank kosong tidak ditawarkan', () => {
    const k = siapkan(3);
    tangan(k, 0, ['a15', 'a17']);
    bank(k, 0, ['u01']);
    bank(k, 1, ['u05']);
    bank(k, 2, ['u12', 'u13']);
    const v = pandangan(k, 0);
    const sah = langkahSah(k, 0);
    const ke = (id: string) => pilihanKartu(v, sah, id).flatMap((x) => (x.langkah.jenis === 'main' ? [x.langkah.sasaran] : []));
    expect(ke('a15')).toEqual([2]);
    expect(ke('a17')).toEqual([1, 2]);
    k.pemain[1].bank = [];
    expect(pilihanKartu(pandangan(k, 0), langkahSah(k, 0), 'a17').flatMap((x) => (x.langkah.jenis === 'main' ? [x.langkah.sasaran] : []))).toEqual([2]);
  });
});

describe('12. pilihan warna menyebut jumlah dan pemiliknya', () => {
  it('Akuisisi Warna: "Merah: C 2, B 1"; warna tanpa pemilik tidak ditawarkan', () => {
    const k = siapkan(3);
    k.pemain[1].nama = 'Rani';
    k.pemain[2].nama = 'Dimas';
    taruhMeja(k, 1, 'merah', ['p12', 'p13']);
    taruhMeja(k, 2, 'merah', ['p14']);
    taruhMeja(k, 2, 'hijau', ['p18']);
    tangan(k, 0, ['a04']);
    const label = pilihanKartu(pandangan(k, 0), langkahSah(k, 0), 'a04').map((x) => x.label);
    expect(label).toContain('Ambil semua Merah: Rani 2, Dimas 1');
    expect(label).toContain('Ambil semua Hijau: Dimas 1');
    expect(label.some((x) => x.includes('Kuning'))).toBe(false);
  });

  it('meletakkan Properti Dwiwarna menyebut jumlah yang sudah dimiliki', () => {
    const k = siapkan(2);
    taruhMeja(k, 0, 'merah', ['p12', 'p13']);
    tangan(k, 0, ['d03']);
    const label = pilihanKartu(pandangan(k, 0), langkahSah(k, 0), 'd03').map((x) => x.label);
    expect(label).toContain('Letakkan sebagai Merah (punyamu 2 dari 3)');
    expect(label).toContain('Letakkan sebagai Kuning');
  });
});

describe('13. tombol utama menempel di bawah lembar', () => {
  it('CSS sticky dan tombol Bayar di dalam .tetap', async () => {
    expect(bacaCss('gaya.css')).toMatch(/#lembar \.tetap\{position:sticky;bottom:0/);
    const k0 = siapkan(2);
    taruhMeja(k0, 1, 'merah', ['p12']);
    bank(k0, 0, ['u05']);
    tangan(k0, 1, ['s03']);
    k0.giliran = 1;
    await pasang(jalan(k0, 1, { jenis: 'main', kartu: 's03', warna: 'merah' }));
    expect(lembar().querySelector('.tetap #bayar')).not.toBeNull();
  });
});

describe('14. ketukan sesaat setelah jendela ditutup diabaikan', () => {
  it('klik ganda pada Letakkan di meja tidak membuka kartu di belakangnya', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const k = siapkan(2);
    tangan(k, 0, ['p12', 'p13']);
    await pasang(k);
    ketuk(document.querySelector('#kartu [data-kartu="p12"]'));
    ketuk(tombol('Letakkan di meja'));
    expect(terbuka()).toBe(false);
    ketuk(document.querySelector('#kartu [data-kartu="p13"]'));
    expect(terbuka()).toBe(false);
    vi.advanceTimersByTime(400);
    ketuk(document.querySelector('#kartu [data-kartu="p13"]'));
    expect(terbuka()).toBe(true);
  });

  it('setelah Tutup: ketukan di luar jendela diabaikan sebentar', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const k = siapkan(2);
    tangan(k, 0, ['p12', 'p13']);
    await pasang(k);
    ketuk(document.querySelector('#kartu [data-kartu="p12"]'));
    ketuk(lembar().querySelector('[data-tutup]'));
    ketuk(document.querySelector('#kartu [data-kartu="p13"]'));
    expect(terbuka()).toBe(false);
    vi.advanceTimersByTime(400);
    ketuk(document.querySelector('#kartu [data-kartu="p13"]'));
    expect(terbuka()).toBe(true);
  });
});

describe('15. alasan kartu yang tidak bisa dipakai', () => {
  async function alasan(susun: (k: Keadaan) => void, id: string): Promise<string> {
    const k = siapkan(2, { kartuTambahan: true });
    susun(k);
    await pasang(k);
    ketuk(document.querySelector(`#kartu [data-kartu="${id}"]`));
    return lembar().querySelector('#alasan')?.textContent ?? lembar().querySelector('.sub')?.textContent ?? '';
  }

  it('Operasi Tangkap Tangan tanpa lawan yang memenuhi syarat', async () => {
    expect(await alasan((k) => tangan(k, 0, ['t03']), 't03')).toBe('Belum ada lawan dengan dua set lengkap dan uang di bank.');
  });

  it('Akuisisi Paksa, Tukar Paksa, Renovasi, sewa, Utang Paksa', async () => {
    expect(await alasan((k) => tangan(k, 0, ['a01']), 'a01')).toBe('Belum ada lawan dengan set lengkap.');
    expect(await alasan((k) => tangan(k, 0, ['a17']), 'a17')).toBe('Bankmu masih kosong. Tukar Paksa hanya bisa dimainkan kalau bankmu berisi.');
    expect(await alasan((k) => tangan(k, 0, ['a28']), 'a28')).toBe('Belum ada kelompok properti di mejamu untuk dipasangi Renovasi.');
    expect(await alasan((k) => tangan(k, 0, ['s03']), 's03')).toBe('Kamu belum punya properti Merah atau Kuning yang bisa ditagih sewanya.');
    expect(await alasan((k) => {
      tangan(k, 0, ['a22']);
      utang(k, 1, 0, 3);
    }, 'a22')).toBe('Semua Surat Utang lawan sudah dipegang pemain lain.');
  });
});

describe('16. kabar tidak menutupi catatan permainan', () => {
  it('kabar diletakkan di bagian tengah, bukan di #jalan', async () => {
    const k = siapkan(2);
    await pasang(k);
    const m = await import('../src/tampilan/web/meja-keadaan.js');
    m.pesan('Permainan dimulai.');
    const top = document.getElementById('pesan')!.style.top;
    const tengah = document.getElementById('tengah')!.getBoundingClientRect().top;
    expect(top).toBe(`${Math.max(8, tengah + 8)}px`);
  });
});
