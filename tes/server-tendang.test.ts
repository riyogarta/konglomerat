// @vitest-environment happy-dom
// Pembuat ruang mengeluarkan pemain di ruang tunggu (keputusan pemilik gim 2 Januari 2027, bagian 8).

import { describe, expect, it } from 'vitest';
import { buatRuang, gabung, isiBot, aturSiap, mulai, tendang } from '../src/server/tunggu.js';
import { Lobi, type Sambungan } from '../src/server/lobi.js';
import { PESAN_DEPAN, type KursiTampil, type PesanServer, type RuangTampil } from '../src/server/pesan.js';
import { Klien } from '../src/tampilan/klien.js';
import { ambilToken, gudangMemori } from '../src/tampilan/token.js';
import { htmlTanyaTendang, htmlTunggu } from '../src/tampilan/web/tunggu.js';

class Tiruan implements Sambungan {
  terima: PesanServer[] = [];
  kirim(p: PesanServer) {
    this.terima.push(p);
  }
  akhir<T extends PesanServer['t']>(t: T): Extract<PesanServer, { t: T }> | undefined {
    const a = this.terima.filter((p) => p.t === t);
    return a[a.length - 1] as Extract<PesanServer, { t: T }> | undefined;
  }
}

describe('tendang di logika ruang', () => {
  it('pembuat ruang mengeluarkan pemain: kursi kosong, kabar ke semua', () => {
    const r = buatRuang('ABCD', 1, 'Riyo', 't0');
    gabung(r, 'Rani', 't1');
    const h = tendang(r, 0, 1);
    expect(h).toEqual({ ok: true, kabar: [{ untuk: null, teks: 'Rani dikeluarkan dari ruang.' }] });
    expect(r.kursi[1].jenis).toBe('kosong');
  });

  it('ditolak: bukan pembuat ruang, diri sendiri, bot, kosong, atau permainan sudah mulai', () => {
    const r = buatRuang('ABCD', 1, 'Riyo', 't0');
    gabung(r, 'Rani', 't1');
    isiBot(r, 0, 2);
    expect(tendang(r, 1, 0)).toEqual({ ok: false, alasan: 'Hanya pembuat ruang yang bisa mengatur ini.' });
    expect(tendang(r, 0, 0).ok).toBe(false);
    expect(tendang(r, 0, 2)).toEqual({ ok: false, alasan: 'Hanya pemain yang bisa dikeluarkan.' });
    expect(tendang(r, 0, 3).ok).toBe(false);
    isiBot(r, 0, 3);
    aturSiap(r, 1, true);
    expect(mulai(r, 0, 0).ok).toBe(true);
    expect(tendang(r, 0, 1)).toEqual({ ok: false, alasan: 'Permainan sedang berjalan.' });
    expect(r.kursi[1].jenis).toBe('manusia');
  });
});

describe('tendang lewat Lobi', () => {
  it('pemain yang dikeluarkan menerima dikeluarkan, tokennya tidak berlaku, dan boleh masuk lagi', () => {
    let n = 0;
    const l = new Lobi({ jam: () => 1000, token: () => `token-${++n}`, benih: 7, jedaBot: 0, data: null });
    const a = new Tiruan();
    const b = new Tiruan();
    l.terima(a, { t: 'buat', nama: 'Riyo' });
    const kode = a.akhir('masuk')!.kode;
    l.terima(b, { t: 'gabung', kode, nama: 'Rani' });
    const tokenB = b.akhir('masuk')!.token;

    l.terima(b, { t: 'tendang', kursi: 0 });
    expect(b.akhir('tolak')!.alasan).toBe('Hanya pembuat ruang yang bisa mengatur ini.');

    l.terima(a, { t: 'tendang', kursi: 1 });
    expect(b.akhir('dikeluarkan')).toBeTruthy();
    expect(a.akhir('kabar')!.teks).toBe('Rani dikeluarkan dari ruang.');
    expect(a.akhir('ruang')!.ruang.kursi[1].jenis).toBe('kosong');
    expect(l.posisi(b)).toBeNull();

    // Pesan ruang sesudahnya tidak lagi sampai ke pemain yang dikeluarkan.
    const jumlah = b.terima.length;
    l.terima(a, { t: 'isiBot', kursi: 2 });
    expect(b.terima.length).toBe(jumlah);

    // Token lama tidak berlaku.
    const b2 = new Tiruan();
    l.terima(b2, { t: 'kembali', kode, token: tokenB });
    expect(b2.akhir('tolak')!.alasan).toBe(PESAN_DEPAN.tokenSalah);

    // Masuk lagi dengan kode yang sama boleh.
    l.terima(b2, { t: 'gabung', kode, nama: 'Rani' });
    expect(b2.akhir('masuk')!.kursi).toBe(1);
  });
});

describe('tendang di klien', () => {
  it('pesan dikeluarkan: token dihapus, kembali ke layar depan dengan pesannya', () => {
    const gudang = gudangMemori();
    const soket: { pesan: (t: string) => void; buka: () => void }[] = [];
    const k = new Klien({
      sambung(h) {
        soket.push(h);
        return { kirim: () => {}, tutup: () => {} };
      },
      gudang,
      sesi: gudangMemori(),
      jam: () => 1,
      tunda: () => () => {},
    });
    k.mulai();
    soket[0].buka();
    soket[0].pesan(JSON.stringify({ t: 'masuk', kode: 'KM7T', kursi: 1, token: 'rahasia' }));
    expect(ambilToken(gudang, 'KM7T')).toBe('rahasia');
    soket[0].pesan(JSON.stringify({ t: 'dikeluarkan' }));
    expect(ambilToken(gudang, 'KM7T')).toBeNull();
    expect(k.layar).toBe('depan');
    expect(k.salah).toBe(PESAN_DEPAN.dikeluarkan);
  });
});

describe('tendang di ruang tunggu', () => {
  const manusia = (nama: string, x: Partial<KursiTampil> = {}): KursiTampil =>
    ({ jenis: 'manusia', nama, siap: false, siapRonde: false, terhubung: true, diganti: false, pembuat: false, ...x });
  const bot = (nama: string): KursiTampil => ({ jenis: 'bot', nama, siap: true, siapRonde: true, terhubung: true, diganti: false, pembuat: false });
  const ruang = (kursiSaya: number): RuangTampil => ({
    kode: 'KM7T', tahap: 'tunggu', kursiSaya, pembuat: 0, berhenti: false, ronde: 0, jalanPertama: null, mintaKembali: false,
    opsi: { bebasGantiWarna: false, kartuTambahan: false, batasWaktu: 0 },
    kursi: [manusia('Riyo', { pembuat: true }), manusia('Rani'), bot('Lari Pagi')],
  });
  const tampil = (html: string) => {
    document.body.innerHTML = `<div id="app">${html}</div>`;
    return document.getElementById('app')!;
  };

  it('tombol Keluarkan hanya di layar pembuat ruang, hanya untuk pemain lain', () => {
    let a = tampil(htmlTunggu(ruang(0)));
    expect(a.querySelector('[data-tendang="1"]')!.textContent).toBe('Keluarkan');
    expect(a.querySelector('[data-tendang="0"]')).toBeNull();
    expect(a.querySelector('[data-tendang="2"]')).toBeNull();
    a = tampil(htmlTunggu(ruang(1)));
    expect(a.querySelector('[data-tendang]')).toBeNull();
  });

  it('pertanyaan sebelum mengeluarkan: nama, Batal, Keluarkan', () => {
    const a = tampil(htmlTanyaTendang('Rani <b>', 1));
    expect(a.querySelector('h2')!.textContent).toBe('Keluarkan Rani <b> dari ruang?');
    expect(a.querySelector('[data-tutup]')!.textContent).toBe('Batal');
    expect(a.querySelector('[data-tendangya="1"]')!.textContent).toBe('Keluarkan');
  });
});
