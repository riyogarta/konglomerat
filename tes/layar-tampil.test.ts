// @vitest-environment happy-dom
// Layar meja (tahap 3), nomor 4 sampai 9 dari hasil uji: warna di daftar pilihan, papan lawan,
// Kabar Ekonomi, catatan langkah, dan Aturan Main.
// Sejak revisi tampilan 1 Januari 2027 (mockup-meja.html baru): papan lawan memakai kotak .cip .c,
// catatan langkah ada di #jalan tepat di atas kartu tangan, dan sorotan memakai kelas .sor.
// Sejak tahap 4 bagian 2 layar meja ada di src/tampilan/web/meja.ts dan bentuk kiriman di
// src/tampilan/sumber.ts (meja latihan dihapus). Isi tes tidak berubah.

import { describe, expect, it, vi } from 'vitest';
import { bank, jalan, meja as taruhMeja, siapkan, tangan } from './bantu.js';
import { pandangan } from '../src/bot/pandangan.js';
import { langkahSah } from '../src/aturan/sah.js';
import { terapkan } from '../src/aturan/terapkan.js';
import { ATURAN_MAIN } from '../src/tampilan/teks-aturan.js';
import type { Keadaan } from '../src/aturan/keadaan.js';
import type { Langkah } from '../src/aturan/langkah.js';
import type { Kiriman } from '../src/tampilan/sumber.js';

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

describe('4 warna properti di daftar pilihan', () => {
  it('membayar: warna kelompok, jumlah, dan tanda set lengkap', async () => {
    const k0 = siapkan(2);
    taruhMeja(k0, 0, 'cokelat', ['p01', 'p02']);
    taruhMeja(k0, 0, 'merah', ['d03', 'p12']);
    tangan(k0, 1, ['a19']);
    k0.giliran = 1;
    await pasang(jalan(k0, 1, { jenis: 'main', kartu: 'a19', sasaran: 0 }));
    const teks = lembar().textContent!;
    expect(teks).toContain('Properti Dwiwarna');
    expect(teks).toContain('Merah, 2 dari 3');
    expect(teks).toContain('Cokelat, 2 dari 2');
    const cokelat = lembar().querySelector('[data-aset="p01"]')!;
    expect(cokelat.textContent).toContain('Set lengkap');
    expect(lembar().querySelector('[data-aset="p12"]')!.textContent).not.toContain('Set lengkap');
  });

  it('mengambil dari lawan: warna dan jumlah kelompok milik lawan', async () => {
    const k0 = siapkan(2);
    taruhMeja(k0, 1, 'hijau', ['p18', 'p19']);
    tangan(k0, 0, ['a07']);
    await pasang(jalan(k0, 0, { jenis: 'main', kartu: 'a07' }));
    expect(lembar().querySelector('[data-prop="p18"]')!.textContent).toContain('Hijau, 2 dari 3');
  });

  it('Sita Aset: warna dan jumlah di daftar yang dibagikan', async () => {
    const k0 = siapkan(2);
    taruhMeja(k0, 0, 'jingga', ['p09', 'p10']);
    tangan(k0, 1, ['a10']);
    k0.giliran = 1;
    await pasang(jalan(k0, 1, { jenis: 'main', kartu: 'a10', sasaran: 0 }));
    expect(lembar().querySelector('[data-simpan="p10"]')!.textContent).toContain('Jingga, 2 dari 3');
  });
});

describe('6 properti lawan di papan nama', () => {
  it('satu kotak per warna dengan jumlahnya, tanda set lengkap dan Renovasi, paling lengkap di depan', async () => {
    const k = siapkan(5);
    taruhMeja(k, 1, 'merah', ['p12', 'p13']);
    taruhMeja(k, 1, 'cokelat', ['p01', 'p02'], 'a28');
    await pasang(k);
    const papan = document.querySelector('#lawan [data-l="1"]')!;
    const kotak = [...papan.querySelectorAll('.cip .c')];
    expect(kotak.map((u) => u.textContent)).toEqual(['2/2', '2/3']);
    expect(kotak[0].classList.contains('ok')).toBe(true);
    expect(kotak[0].classList.contains('rn')).toBe(true);
    expect(kotak[1].classList.contains('ok')).toBe(false);
    expect(kotak[1].classList.contains('rn')).toBe(false);
    expect(kotak[0].getAttribute('aria-label')).toContain('set lengkap');
    expect(kotak[0].getAttribute('aria-label')).toContain('Renovasi');
    expect(document.querySelectorAll('#lawan [data-l]')).toHaveLength(4);
  });
});

describe('7 Kabar Ekonomi', () => {
  it('tampil walaupun Kartu Tambahan mati, dengan kalimat pertama', async () => {
    await pasang(siapkan(3));
    expect(document.getElementById('ekonom')!.textContent).toContain('Ekonom: inflasi terkendali, tetapi berpotensi terjadi hingga 3 kali.');
  });

  it('berubah setelah Inflasi', async () => {
    const k = siapkan(3, { kartuTambahan: true });
    k.inflasi = 2;
    await pasang(k);
    expect(document.getElementById('ekonom')!.textContent).toContain('waspadai satu gelombang inflasi lagi');
  });
});

describe('8 catatan langkah', () => {
  it('Rampok menyebut sasaran dan hasilnya, dan kursi sendiri ditulis "kamu"', async () => {
    const k0 = siapkan(3);
    bank(k0, 0, ['u05']);
    bank(k0, 2, ['u12']);
    tangan(k0, 1, ['a12']);
    k0.giliran = 1;
    let k = jalan(k0, 1, { jenis: 'main', kartu: 'a12' });
    k = jalan(k, 1, { jenis: 'pilih', properti: null, bank: 'u12' });
    k = jalan(k, 1, { jenis: 'pilih', properti: null, bank: 'u05' });
    expect(k.log.at(-1)).toBe('@1 merampok: 4 Keping dari @2, 2 Keping dari @0.');
    await pasang(k);
    expect(document.querySelector('#jalan .baru')!.textContent).toBe('B merampok: 4 Keping dari C, 2 Keping dari kamu.');
  });

  it('sewa mencatat pembayaran tiap sasaran', () => {
    const k0 = siapkan(3);
    taruhMeja(k0, 0, 'merah', ['p12']);
    bank(k0, 1, ['u05']);
    tangan(k0, 0, ['s03']);
    let k = jalan(k0, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    // Kursi 2 tanpa harta dan tanpa Tidak!: langsung Surat Utang, tanpa ditanya.
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['u05'] });
    expect(k.log.at(-1)).toBe('@0 menerima sewa: 2 Keping dari @1, Surat Utang dari @2.');
  });

  it('Razia hanya menyebut jumlah kartu, bukan isinya', () => {
    const k0 = siapkan(2);
    tangan(k0, 1, ['p12', 'p13', 'u01']);
    tangan(k0, 0, ['a25']);
    const k = jalan(k0, 0, { jenis: 'main', kartu: 'a25', sasaran: 1, jenisTangan: 'properti' });
    const baris = k.log.at(-1)!;
    expect(baris).toBe('@0 merazia: 2 kartu properti dari tangan @1.');
    expect(baris).not.toContain('Jam Gadang');
  });

  it('catatan tepat di atas kartu tangan, 4 baris terakhir; diketuk membuka riwayat lengkap, terbaru di atas', async () => {
    const k = siapkan(2);
    k.log = Array.from({ length: 9 }, (_, i) => `Langkah ${i + 1} oleh @1.`);
    await pasang(k);
    const jalanEl = document.getElementById('jalan')!;
    expect(jalanEl.nextElementSibling!.id).toBe('tangan');
    expect(jalanEl.querySelectorAll('div')).toHaveLength(4);
    jalanEl.click();
    const isi = [...lembar().querySelectorAll('.riwayat li')].map((li) => li.textContent);
    expect(isi).toHaveLength(9);
    expect(isi[0]).toBe('Langkah 9 oleh B.');
  });

  it('tagihan sewa membuat kotak warna dasarnya berkedip', async () => {
    const k0 = siapkan(2);
    const g = taruhMeja(k0, 1, 'merah', ['p12', 'p13']);
    bank(k0, 0, ['u05']);
    tangan(k0, 1, ['s03']);
    k0.giliran = 1;
    await pasang(jalan(k0, 1, { jenis: 'main', kartu: 's03', warna: 'merah' }));
    const kotak = document.querySelector('#lawan [data-l="1"] .cip .c')!;
    expect(kotak.classList.contains('sor')).toBe(true);
    expect(lembar().textContent).toContain('Dasar sewa: Merah milik B, 2 dari 3 kartu');
    expect(g).toBeGreaterThan(0);
  });
});

describe('9 Aturan Main', () => {
  const semua = ATURAN_MAIN.flatMap(([j, a]) => [j, ...a]).join(' ');
  // Sejak mockup-meja.html baru, kalimat ini hanya di bagian Surat Utang (tambahan di Giliranmu dihapus, disetujui pemilik gim).
  it('menebus Surat Utang dihitung meletakkan satu kartu, di bagian Surat Utang', () => {
    const surat = ATURAN_MAIN.find(([j]) => j === 'Surat Utang')![1].join(' ');
    expect(surat).toContain('Ini dihitung sebagai meletakkan satu kartu.');
    const giliran = ATURAN_MAIN.find(([j]) => j === 'Giliranmu')![1].join(' ');
    expect(giliran).not.toContain('dihitung sebagai meletakkan');
  });
  it('tidak memakai kata "jatah"', () => {
    expect(semua.toLowerCase()).not.toContain('jatah');
  });
});

describe('buangan terbuka', () => {
  it('kartu teratas terlihat, diketuk menampilkan seluruh isi buangan, paling atas di depan', async () => {
    const k = siapkan(3);
    k.dek.splice(k.dek.indexOf('a31'), 1);
    k.dek.splice(k.dek.indexOf('a12'), 1);
    k.buangan.push('a31', 'a12');
    await pasang(k);
    const tumpuk = document.getElementById('buangan')!;
    expect(tumpuk.getAttribute('aria-label')).toContain('paling atas Rampok');
    expect(tumpuk.textContent).toContain('2');
    tumpuk.click();
    const isi = [...lembar().querySelectorAll('[data-kartu]')].map((x) => x.getAttribute('data-kartu'));
    expect(isi).toEqual(['a12', 'a31']);
    // Kartu di buangan hanya dilihat: tanpa tombol meletakkan.
    (lembar().querySelector('[data-kartu="a12"]') as HTMLElement).click();
    expect(lembar().querySelector('[data-o]')).toBeNull();
  });

  it('pandangan memuat isi buangan untuk semua kursi', async () => {
    const k = siapkan(3);
    k.dek.splice(k.dek.indexOf('a31'), 1);
    k.buangan.push('a31');
    expect(pandangan(k, 1).buangan).toEqual(['a31']);
    expect(pandangan(k, 2).buangan).toEqual(['a31']);
  });
});

describe('susunan meja baru', () => {
  it('kartu tangan kecil tanpa keterangan, Aturan Main tombol "?", properti sendiri pendek', async () => {
    const k = siapkan(3);
    tangan(k, 0, ['a12', 'p12']);
    taruhMeja(k, 0, 'merah', ['p13'], null);
    await pasang(k);
    const kartuTangan = document.querySelector('#kartu [data-kartu="a12"]')!;
    expect(kartuTangan.querySelector('p')).toBeNull();
    expect(kartuTangan.textContent).toContain('Rampok');
    expect(document.querySelector('#bar #aturan')!.textContent).toBe('?');
    const st = document.querySelector('#tengah .st')!;
    expect(st.textContent).toContain('Merah');
    expect(st.textContent).toContain('1/3');
    expect(st.textContent).toContain('Sewa 2');
  });

  it('lebih dari 6 warna: 5 paling lengkap lalu "+N"', async () => {
    const k = siapkan(2);
    taruhMeja(k, 1, 'cokelat', ['p01']);
    taruhMeja(k, 1, 'biru_muda', ['p03']);
    taruhMeja(k, 1, 'merah_muda', ['p06']);
    taruhMeja(k, 1, 'jingga', ['p09']);
    taruhMeja(k, 1, 'merah', ['p12']);
    taruhMeja(k, 1, 'kuning', ['p15']);
    taruhMeja(k, 1, 'hijau', ['p18']);
    await pasang(k);
    const kotak = [...document.querySelectorAll('#lawan [data-l="1"] .cip .c')].map((x) => x.textContent);
    expect(kotak).toHaveLength(6);
    expect(kotak[0]).toBe('1/2');
    expect(kotak[5]).toBe('+2');
  });
});
