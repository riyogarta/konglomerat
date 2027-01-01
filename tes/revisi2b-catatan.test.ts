// @vitest-environment happy-dom
// Revisi 2 nomor 17 sampai 23: catatan permainan (bayar dengan properti, kartu penebus Surat Utang,
// batas antargiliran), layar pemenang, ruang tunggu, dan tulisan tombol bayar.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { bank, jalan, meja as taruhMeja, siapkan, tangan, utang } from './bantu.js';
import { pandangan } from '../src/bot/pandangan.js';
import { langkahSah } from '../src/aturan/sah.js';
import { terapkan } from '../src/aturan/terapkan.js';
import { permainanBaru } from '../src/aturan/mulai.js';
import { htmlPemenang } from '../src/tampilan/web/pemenang.js';
import { teksCatat } from '../src/tampilan/web/meja-html.js';
import type { Keadaan } from '../src/aturan/keadaan.js';
import type { Langkah } from '../src/aturan/langkah.js';
import type { Kiriman } from '../src/tampilan/sumber.js';
import type { KursiTampil, RuangTampil } from '../src/server/pesan.js';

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
const bacaCss = (f: string) => readFileSync(join(__dirname, '../src/tampilan/web', f), 'utf8');

/** Kursi 0 menagih sewa Merah (2 kartu, 3 Keping) kepada kursi 1. */
function tagihMerah(susun: (k: Keadaan) => void): Keadaan {
  const k0 = siapkan(2);
  k0.pemain[1].nama = 'Li Kasbon';
  taruhMeja(k0, 0, 'merah', ['p12', 'p13']);
  tangan(k0, 0, ['s03']);
  susun(k0);
  return jalan(k0, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
}

describe('17. pembayaran dengan properti menyebut nama propertinya', () => {
  it('"Jam Gadang dan 2 Keping dari @1"', () => {
    let k = tagihMerah((k) => {
      taruhMeja(k, 1, 'merah', ['p14']);
      bank(k, 1, ['u05']);
    });
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['p14', 'u05'] });
    expect(k.log.at(-1)).toBe('@0 menerima sewa: Benteng Rotterdam dan 2 Keping dari @1.');
  });

  it('hanya properti: tanpa Keping; Renovasi yang ikut pindah disebut', () => {
    let k = tagihMerah((k) => taruhMeja(k, 1, 'cokelat', ['p01'], 'a28'));
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['p01'] });
    expect(k.log.at(-1)).toBe('@0 menerima sewa: Gang Kelinci dan Renovasi dari @1.');
  });

  it('hanya bank: tetap ditulis sebagai Keping', () => {
    let k = tagihMerah((k) => bank(k, 1, ['u12']));
    k = jalan(k, 1, { jenis: 'bayar', kartu: ['u12'] });
    expect(k.log.at(-1)).toBe('@0 menerima sewa: 4 Keping dari @1.');
  });
});

describe('18. kartu penebus Surat Utang disebut', () => {
  it('"@1 melunasi satu Surat Utang kepada @0 dengan Palak."', () => {
    const k0 = siapkan(2);
    utang(k0, 1, 0);
    tangan(k0, 1, ['a19']);
    k0.giliran = 1;
    k0.fase = 'lunasi';
    const k = jalan(k0, 1, { jenis: 'lunasi', kartu: 'a19', penerima: 0 });
    expect(k.log.at(-1)).toBe('@1 melunasi satu Surat Utang kepada @0 dengan Palak.');
  });
});

describe('19. batas antargiliran di catatan', () => {
  it('giliran baru dimulai dengan baris "Giliran @s."', () => {
    const k0 = siapkan(2);
    const k = jalan(k0, 0, { jenis: 'selesai' });
    expect(k.log.at(-1)).toBe('Giliran @1.');
    expect(permainanBaru(['A', 'B'], { kartuTambahan: false, bebasGantiWarna: false }, 5, 1).log).toEqual(['Giliran @1.']);
  });

  it('pemain di penjara: baris penjara, lalu giliran pemain berikutnya', () => {
    const k0 = siapkan(3);
    k0.pemain[1].penjara = 1;
    const k = jalan(k0, 0, { jenis: 'selesai' });
    expect(k.log.slice(-2)).toEqual(['@1 di penjara. Gilirannya dilewati.', 'Giliran @2.']);
  });

  it('layar: baris giliran berkelas gil di catatan dan riwayat; kursi sendiri "Giliranmu."', async () => {
    const k = siapkan(2);
    k.log = ['Giliran @1.', '@1 meletakkan Jam Gadang.', 'Giliran @0.'];
    expect(teksCatat(pandangan(k, 0), 'Giliran @0.')).toBe('Giliranmu.');
    await pasang(k);
    const baris = [...document.querySelectorAll('#jalan div')];
    expect(baris.map((b) => b.classList.contains('gil'))).toEqual([true, false, true]);
    expect(baris[0].textContent).toBe('Giliran B.');
    (document.getElementById('jalan') as HTMLElement).click();
    expect(lembar().querySelectorAll('.riwayat li.gil')).toHaveLength(2);
    expect(bacaCss('gaya.css')).toMatch(/#jalan div\.gil\{/);
  });
});

const manusia = (nama: string, x: Partial<KursiTampil> = {}): KursiTampil =>
  ({ jenis: 'manusia', nama, siap: false, siapRonde: false, terhubung: true, diganti: false, pembuat: false, ...x });
const bot = (nama: string): KursiTampil => ({ jenis: 'bot', nama, siap: true, siapRonde: true, terhubung: true, diganti: false, pembuat: false });
const ruang = (kursi: KursiTampil[]): RuangTampil => ({
  kode: 'KM7T', tahap: 'selesai', kursi, kursiSaya: 0, pembuat: 0, berhenti: false, ronde: 0, jalanPertama: null, mintaKembali: false,
  opsi: { bebasGantiWarna: false, kartuTambahan: false, batasWaktu: 0 },
});

describe('20 dan 21. layar pemenang', () => {
  function selesai(): Keadaan {
    const k = siapkan(2);
    taruhMeja(k, 1, 'biru_tua', ['p21', 'd07']);
    taruhMeja(k, 1, 'cokelat', ['p01', 'b01']);
    taruhMeja(k, 1, 'merah', ['p12', 'p13', 'p14']);
    k.fase = 'selesai';
    k.pemenang = 1;
    return k;
  }

  it('20: pemenang bot tetap berbaris jingga (CSS li.j.kom)', () => {
    document.body.innerHTML = `<div id="app">${htmlPemenang(ruang([manusia('Riyo', { pembuat: true }), bot('Jeff Besok')]), pandangan(selesai(), 0))}</div>`;
    const li = document.querySelector('#hasil li.j')!;
    expect(li.classList.contains('kom')).toBe(true);
    expect(bacaCss('layar.css')).toMatch(/#menang li\.j\.kom\{background:#ffb45e;color:#3b1d00\}/);
  });

  it('21: Properti Dwiwarna dan Properti Bebas ikut disebut', () => {
    document.body.innerHTML = `<div id="app">${htmlPemenang(ruang([manusia('Riyo', { pembuat: true }), bot('Jeff Besok')]), pandangan(selesai(), 0))}</div>`;
    const set = [...document.querySelectorAll('#sets3 .s3 span')].map((s) => s.textContent);
    expect(set).toContain('Menteng, Properti Dwiwarna');
    expect(set).toContain('Gang Kelinci, Properti Bebas');
  });
});

describe('22. ruang tunggu', () => {
  it('CSS: tanda di tengah tombol, Batas Waktu rata kanan', () => {
    expect(bacaCss('gaya.css')).toMatch(/\.step \.t\{[^}]*display:grid;place-items:center/);
    expect(bacaCss('layar.css')).toMatch(/\.op \.step\{flex:none;margin-left:auto\}/);
  });
});

describe('23. tulisan tombol bayar tanpa harta', () => {
  it('"Terbitkan Surat Utang"', async () => {
    const k = tagihMerah((k) => tangan(k, 1, ['a38']));
    await pasang(k, 1);
    expect(lembar().querySelector('#bayar')!.textContent).toBe('Terbitkan Surat Utang');
  });

  it('ketiga Surat Utang sudah dipegang lawan: "Lanjut"', async () => {
    const k = tagihMerah((k) => {
      tangan(k, 1, ['a38']);
      utang(k, 1, 0, 3);
    });
    await pasang(k, 1);
    expect(lembar().querySelector('#bayar')!.textContent).toBe('Lanjut');
    expect(lembar().textContent).toContain('Tagihan ini hangus.');
  });

  it('punya harta: tetap "Bayar"', async () => {
    const k = tagihMerah((k) => bank(k, 1, ['u12']));
    await pasang(k, 1);
    expect(lembar().querySelector('#bayar')!.textContent).toBe('Bayar');
  });
});
