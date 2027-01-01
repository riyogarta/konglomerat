// @vitest-environment happy-dom
// Tahap 4 bagian 2: layar depan, ruang tunggu, pemenang, dan keadaan kursi di meja,
// dibangun dari pesan server buatan (mockup-depan.html, mockup-ruang-tunggu.html, mockup-pemenang.html).

import { describe, expect, it, vi } from 'vitest';
import { siapkan, meja as taruhMeja, tangan } from './bantu.js';
import { pandangan } from '../src/bot/pandangan.js';
import { langkahSah } from '../src/aturan/sah.js';
import type { KursiTampil, RuangTampil } from '../src/server/pesan.js';
import type { Kiriman } from '../src/tampilan/sumber.js';
import { htmlDepan, rapikanKodeKetik } from '../src/tampilan/web/depan.js';
import { htmlTunggu, tombolUtama } from '../src/tampilan/web/tunggu.js';
import { htmlPemenang, teksRonde, urutanHasil } from '../src/tampilan/web/pemenang.js';
import { teksSisa } from '../src/tampilan/web/meja-html.js';

const manusia = (nama: string, x: Partial<KursiTampil> = {}): KursiTampil =>
  ({ jenis: 'manusia', nama, siap: false, siapRonde: false, terhubung: true, diganti: false, pembuat: false, ...x });
const bot = (nama: string): KursiTampil => ({ jenis: 'bot', nama, siap: true, siapRonde: true, terhubung: true, diganti: false, pembuat: false });
const kosong = (): KursiTampil => ({ jenis: 'kosong', nama: '', siap: false, siapRonde: false, terhubung: false, diganti: false, pembuat: false });

function ruang(kursi: KursiTampil[], x: Partial<RuangTampil> = {}): RuangTampil {
  return {
    kode: 'KM7T', tahap: 'tunggu', kursi, kursiSaya: 0, pembuat: 0, berhenti: false, ronde: 0, jalanPertama: null, mintaKembali: false,
    opsi: { bebasGantiWarna: false, kartuTambahan: false, batasWaktu: 0 }, ...x,
  };
}

const tampil = (html: string) => {
  document.body.innerHTML = `<div id="app">${html}</div>`;
  return document.getElementById('app')!;
};

describe('layar depan', () => {
  it('nama, Buat ruang, kode, Aturan Main; tanpa baris contoh', () => {
    const a = tampil(htmlDepan('Riyo', [], ''));
    expect((a.querySelector('#nama') as HTMLInputElement).value).toBe('Riyo');
    expect(a.querySelector('#buat')!.textContent).toBe('Buat ruang');
    expect(a.querySelector('#kodeMasuk')!.getAttribute('maxlength')).toBe('4');
    expect(a.textContent).toContain('Rebut aset, jadilah penguasa.');
    expect(a.textContent).not.toContain('Contoh: coba kode');
    expect(a.querySelector('#kembali')).toBeNull();
    expect(a.querySelectorAll('.kp')).toHaveLength(3);
  });

  it('tombol Kembali kalau masih punya kursi, dan teks penolakan', () => {
    const a = tampil(htmlDepan('', [{ kode: 'BT4X', tahap: 'main', dimainkanBot: true }], 'Ruang tidak ditemukan.'));
    expect(a.querySelector('#balik')!.textContent).toContain('Kursimu di ruang BT4X masih ada, sekarang dimainkan bot.');
    expect(a.querySelector('#kembali')!.getAttribute('data-kode')).toBe('BT4X');
    expect(a.querySelector('#salah')!.textContent).toBe('Ruang tidak ditemukan.');
  });

  it('kode diketik: huruf besar, tanpa tanda, paling panjang 4', () => {
    expect(rapikanKodeKetik('km-7t9')).toBe('KM7T');
  });
});

describe('ruang tunggu', () => {
  it('pembuat ruang: Salin kode, Isi bot, Kosongkan, jumlah kursi, opsi, dan tombol Mulai', () => {
    const r = ruang([manusia('Riyo', { pembuat: true }), manusia('Rani'), kosong(), bot('Lari Pagi')]);
    const a = tampil(htmlTunggu(r));
    expect(a.querySelector('#kode')!.textContent).toBe('KM7T');
    expect(a.querySelector('#salin')).not.toBeNull();
    expect(a.querySelector('[data-isibot="2"]')).not.toBeNull();
    expect(a.querySelector('[data-kosongkan="3"]')).not.toBeNull();
    expect(a.querySelector('#kursi li.b')!.textContent).toContain('Dimainkan komputer');
    expect(a.querySelector('#kursi')!.textContent).not.toMatch(/\bBot\b/);
    expect(a.querySelector('#kursi li')!.textContent).toContain('Kamu');
    expect((a.querySelector('#op-tambahan') as HTMLButtonElement).disabled).toBe(false);
    expect(a.querySelector('[data-waktu="-1"]')!.hasAttribute('disabled')).toBe(true);
    expect(a.querySelector('#aktif')).toBeNull();
    const m = a.querySelector('#mulai') as HTMLButtonElement;
    expect(m.disabled).toBe(true);
    expect(m.textContent).toBe('Masih 1 kursi kosong');
  });

  it('tombol Mulai: pemain belum siap, lalu siap', () => {
    const kursi = [manusia('Riyo', { pembuat: true }), manusia('Rani')];
    expect(tombolUtama(ruang(kursi))).toEqual({ teks: '1 pemain belum siap', mati: true });
    kursi[1].siap = true;
    expect(tombolUtama(ruang(kursi))).toEqual({ teks: 'Mulai permainan', mati: false });
  });

  it('pemain lain: tanpa Salin kode dan pengatur, tombol Siap Bermain, Kartu Tambahan tampil', () => {
    const r = ruang([manusia('Riyo', { pembuat: true }), manusia('Rani')], {
      kursiSaya: 1, opsi: { bebasGantiWarna: true, kartuTambahan: true, batasWaktu: 240 },
    });
    const a = tampil(htmlTunggu(r));
    expect(a.querySelector('#salin')).toBeNull();
    expect(a.querySelector('[data-jumlah]')).toBeNull();
    expect(a.querySelector('[data-waktu]')).toBeNull();
    expect(a.querySelector('#waktu')!.textContent).toBe('240');
    expect((a.querySelector('#op-warna') as HTMLButtonElement).disabled).toBe(true);
    expect(a.querySelector('#op-warna')!.getAttribute('aria-checked')).toBe('true');
    expect(a.querySelector('#aktif')!.textContent).toContain('Kartu Tambahan aktif');
    expect(a.querySelector('#siap')!.textContent).toBe('Siap Bermain');
    r.kursi[1].siap = true;
    expect(tombolUtama(r).teks).toBe('Batalkan siap');
  });
});

describe('layar pemenang', () => {
  function selesai() {
    const k = siapkan(3);
    ['Riyo', 'Rani', 'Jeff Besok'].forEach((n, i) => (k.pemain[i].nama = n));
    taruhMeja(k, 1, 'cokelat', ['p01', 'p02']);
    taruhMeja(k, 1, 'biru_tua', ['p21', 'p22']);
    taruhMeja(k, 1, 'merah', ['p12', 'p13', 'p14']);
    taruhMeja(k, 2, 'hijau', ['p18', 'p19', 'p20']);
    k.fase = 'selesai';
    k.pemenang = 1;
    return k;
  }

  it('kalah: nama pemenang, tiga set, hasil akhir berurutan, siapa jalan pertama, status siap', () => {
    const r = ruang([manusia('Riyo', { pembuat: true }), manusia('Rani', { siapRonde: true }), bot('Jeff Besok')], { tahap: 'selesai', jalanPertama: 1 });
    const v = pandangan(selesai(), 0);
    const a = tampil(htmlPemenang(r, v));
    expect(a.querySelector('#judul h1')!.textContent).toBe('Rani menang!');
    expect(a.querySelector('#judul p')!.textContent).toBe('Rani jalan pertama di ronde berikutnya.');
    expect(a.querySelectorAll('#sets3 .s3')).toHaveLength(3);
    expect(urutanHasil(v)).toEqual([1, 2, 0]);
    expect(a.querySelector('#hasil li.j')!.textContent).toContain('Rani');
    expect(a.querySelector('#hasil li.kom')!.textContent).toContain('Jeff Besok');
    expect(a.querySelector('#info')!.textContent).toContain('Kamu belum siap');
    expect(a.querySelector('#info')!.textContent).toContain('Rani siap main lagi');
    expect(a.querySelector('#info')!.textContent).not.toContain('Jeff Besok');
    expect(a.querySelector('.kt')).toBeNull();
    expect(a.querySelector('#ruangTunggu')).not.toBeNull();
    expect(a.querySelector('#ronde')!.textContent).toBe('Ronde Baru');
    expect(a.querySelector('#keluar')).not.toBeNull();
  });

  it('menang: guntingan kertas; pemain lain tidak melihat tombol Ruang tunggu; setelah siap tombolnya menghitung', () => {
    const r = ruang([manusia('Riyo', { pembuat: true }), manusia('Rani', { siapRonde: true }), bot('Jeff Besok')], { tahap: 'selesai', kursiSaya: 1 });
    const a = tampil(htmlPemenang(r, pandangan(selesai(), 1)));
    expect(a.querySelector('#judul h1')!.textContent).toBe('Kamu menang!');
    expect(a.querySelector('.kt')).not.toBeNull();
    expect(a.querySelector('#ruangTunggu')).toBeNull();
    expect(teksRonde(r)).toEqual({ teks: 'Siap, 1 dari 2', sudah: true });
    expect((a.querySelector('#ronde') as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('meja dari server', () => {
  async function pasangMeja(k: Kiriman) {
    document.body.innerHTML = '<div id="app"></div><div id="pesan"></div>';
    vi.resetModules();
    const m = await import('../src/tampilan/web/meja.js');
    const dikirim: unknown[] = [];
    m.pasangSumber({
      kursi: k.pandangan.kursi,
      kirim: () => ({ ok: true }),
      dengar: (fn) => fn(k),
      gantiBot: (i) => dikirim.push(['gantiBot', i]),
      ambilKembali: () => dikirim.push(['ambilKembali']),
    });
    return dikirim;
  }

  it('sisa Batas Waktu tampil di baris giliran', async () => {
    const k = siapkan(2);
    tangan(k, 0, ['p12']);
    await pasangMeja({ pandangan: pandangan(k, 0), sah: langkahSah(k, 0), tenggat: Date.now() + 125_000 });
    expect(document.getElementById('sisa')!.textContent).toMatch(/^2:0[45]$/);
    expect(teksSisa(125_000)).toBe('2:05');
    expect(teksSisa(-5)).toBe('0:00');
  });

  it('berhenti sementara tampil di atas meja', async () => {
    const k = siapkan(2);
    const r = ruang([manusia('A', { pembuat: true }), manusia('B', { terhubung: false, diganti: true })], { tahap: 'main', berhenti: true });
    await pasangMeja({ pandangan: pandangan(k, 0), sah: [], ruang: r });
    expect(document.getElementById('status')!.textContent).toContain('berhenti sementara');
  });

  it('kursi sendiri dimainkan bot: tombol Ambil kembali, tanpa jendela keputusan', async () => {
    const k = siapkan(2);
    const r = ruang([manusia('A', { diganti: true }), manusia('B', { pembuat: true })], { tahap: 'main', pembuat: 1 });
    const dikirim = await pasangMeja({ pandangan: pandangan(k, 0), sah: [], ruang: r });
    (document.getElementById('ambilKembali') as HTMLElement).click();
    expect(dikirim).toEqual([['ambilKembali']]);
  });

  it('pembuat ruang: Ganti dengan bot di lembar pemain manusia lain; papan lawan yang digantikan berlatar ungu', async () => {
    const k = siapkan(3);
    const r = ruang([manusia('A', { pembuat: true }), manusia('B'), manusia('C', { diganti: true, terhubung: false })], { tahap: 'main' });
    const dikirim = await pasangMeja({ pandangan: pandangan(k, 0), sah: langkahSah(k, 0), ruang: r });
    expect(document.querySelector('#lawan [data-l="1"]')!.classList.contains('kom')).toBe(false);
    expect(document.querySelector('#lawan [data-l="2"]')!.classList.contains('kom')).toBe(true);
    (document.querySelector('#lawan [data-l="1"]') as HTMLElement).click();
    (document.querySelector('[data-gantibot="1"]') as HTMLElement).click();
    expect(dikirim).toEqual([['gantiBot', 1]]);
    (document.querySelector('#lawan [data-l="2"]') as HTMLElement).click();
    expect(document.querySelector('[data-gantibot]')).toBeNull();
  });

  it('bukan pembuat ruang: tanpa tombol Ganti dengan bot', async () => {
    const k = siapkan(2);
    const r = ruang([manusia('A'), manusia('B', { pembuat: true })], { tahap: 'main', pembuat: 1 });
    await pasangMeja({ pandangan: pandangan(k, 0), sah: langkahSah(k, 0), ruang: r });
    (document.querySelector('#lawan [data-l="1"]') as HTMLElement).click();
    expect(document.querySelector('[data-gantibot]')).toBeNull();
  });
});
