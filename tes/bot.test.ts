// Tahap 2: bot. Permainan antarbot harus selalu selesai, tanpa langkah terlarang, dan jumlah kartu
// tetap 115 (125 dengan Kartu Tambahan). Bot hanya boleh memakai yang boleh dilihat kursinya.
// Jumlah permainan bisa dinaikkan lewat UJI_BOT, benih awal lewat UJI_BOT_MULAI,
// misalnya UJI_BOT=5000 npm run uji-bot.

import { describe, expect, it } from 'vitest';
import { mainBot } from '../src/bot/main.js';
import { pandangan } from '../src/bot/pandangan.js';
import { pilihLangkah } from '../src/bot/otak.js';
import { kocok } from '../src/aturan/acak.js';
import { kursiAktif, langkahSah } from '../src/aturan/sah.js';
import { terapkan } from '../src/aturan/terapkan.js';
import { permainanBaru } from '../src/aturan/mulai.js';
import type { Keadaan } from '../src/aturan/keadaan.js';
import { bank, jalan, meja, siapkan, tangan } from './bantu.js';

const JUMLAH = Number(process.env.UJI_BOT ?? 200);
const MULAI = Number(process.env.UJI_BOT_MULAI ?? 1000);

describe('permainan antarbot', () => {
  it(`${JUMLAH} permainan, 2 sampai 5 pemain, dengan dan tanpa kartu tambahan`, () => {
    const gagal: string[] = [];
    for (let i = 0; i < JUMLAH; i++) {
      const jumlah = 2 + (i % 4);
      const opsi = { kartuTambahan: i % 2 === 1, bebasGantiWarna: i % 8 >= 4 };
      const h = mainBot(MULAI + i, jumlah, opsi);
      if (h.salah || !h.selesai) gagal.push(`benih ${MULAI + i}, ${jumlah} pemain: ${h.salah ?? 'tidak selesai'}`);
    }
    expect(gagal).toEqual([]);
  }, 600_000);
});

/** Acak ulang semua yang tidak boleh dilihat kursi s: tangan lawan dan urutan dek. */
function acakTersembunyi(k: Keadaan, s: number, benih: number): Keadaan {
  const c = structuredClone(k);
  const lawan = c.pemain.map((_, i) => i).filter((i) => i !== s);
  const kumpul = [...c.dek, ...lawan.flatMap((i) => c.pemain[i].tangan)];
  const [acak] = kocok(benih, kumpul);
  for (const i of lawan) c.pemain[i].tangan = acak.splice(0, c.pemain[i].tangan.length);
  c.dek = acak;
  return c;
}

describe('bot tidak mengintip', () => {
  it('pandangan menyembunyikan tangan lawan, isi dek, dan siapa yang sedang ditanya', () => {
    let k = siapkan(3, { kartuTambahan: true });
    bank(k, 2, ['u17']);
    tangan(k, 0, ['a19']);
    tangan(k, 1, ['t08']);
    tangan(k, 2, ['t09']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a19', sasaran: 2 });
    k = jalan(k, 2, { jenis: 'bayar', kartu: ['u17'] });
    k = jalan(k, 0, { jenis: 'selesai' });
    k = jalan(k, 1, { jenis: 'pk', kartu: 't08', nomor: 1 });
    const v0 = pandangan(k, 0);
    expect(v0.pemain[1].tangan).toEqual([]);
    expect(v0.pemain[2].tangan).toEqual([]);
    expect(v0.pemain[2].jumlahTangan).toBe(1);
    expect(v0.tanya).toBeNull();
    expect(v0.pk).not.toHaveProperty('antre');
    expect(JSON.stringify(v0)).not.toContain('"dek"');
    expect(JSON.stringify(v0)).not.toContain('keadaan');
    expect(pandangan(k, 2).tanya).toMatchObject({ jenis: 'balasPK' });
  });

  it('pandangan tidak menunjukkan sasaran sedang ditanya Tidak!', () => {
    let k = siapkan(3);
    meja(k, 1, 'merah', ['p12']);
    tangan(k, 0, ['a07']);
    tangan(k, 1, ['a38']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a07' });
    k = jalan(k, 0, { jenis: 'pilih', properti: 'p12', bank: null });
    expect(k.tanya).toMatchObject({ kursi: 1, jenis: 'tidak' });
    expect(pandangan(k, 0).tanya).toBeNull();
    expect(pandangan(k, 2).tanya).toBeNull();
    expect(pandangan(k, 0).aksi).not.toHaveProperty('tahap');
  });

  it('keputusan bot tetap sama walaupun tangan lawan dan urutan dek diacak ulang', () => {
    let beda = 0;
    let diuji = 0;
    for (let g = 0; g < 12; g++) {
      let k = permainanBaru(['A', 'B', 'C', 'D'].slice(0, 2 + (g % 3)), { kartuTambahan: g % 2 === 0, bebasGantiWarna: false }, 500 + g, 0);
      let r = 77 + g;
      for (let n = 0; n < 300 && k.fase !== 'selesai'; n++) {
        const s = kursiAktif(k)!;
        const sah = langkahSah(k, s);
        const [l, r2] = pilihLangkah(pandangan(k, s), sah, r);
        if (n % 5 === 0) {
          const k2 = acakTersembunyi(k, s, n + g);
          const [l2] = pilihLangkah(pandangan(k2, s), langkahSah(k2, s), r);
          diuji++;
          if (JSON.stringify(l2) !== JSON.stringify(l)) beda++;
        }
        r = r2;
        const h = terapkan(k, s, l);
        if (!h.ok) throw new Error(h.alasan);
        k = h.keadaan;
      }
    }
    expect(diuji).toBeGreaterThan(100);
    expect(beda).toBe(0);
  }, 120_000);
});

describe('pilihan bot', () => {
  const pilih = (k: Keadaan, s: number) => pilihLangkah(pandangan(k, s), langkahSah(k, s), 1)[0];

  it('menaruh properti yang melengkapi set ketiga, lalu menang', () => {
    let k = siapkan(2);
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    meja(k, 0, 'biru_tua', ['p21', 'p22']);
    meja(k, 0, 'layanan', ['p27']);
    tangan(k, 0, ['p28', 'u12']);
    const l = pilih(k, 0);
    expect(l).toEqual({ jenis: 'properti', kartu: 'p28', warna: 'layanan' });
    k = jalan(k, 0, l);
    expect(k.pemenang).toBe(0);
  });

  it('membayar dari bank dulu, tidak memecah set lengkap', () => {
    let k = siapkan(2);
    meja(k, 0, 'merah', ['p12', 'p13']);
    meja(k, 1, 'hijau', ['p18', 'p19', 'p20']);
    bank(k, 1, ['u12', 'u13']);
    tangan(k, 0, ['s03']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's03', warna: 'merah' });
    const l = pilih(k, 1);
    expect(l.jenis).toBe('bayar');
    if (l.jenis === 'bayar') expect(l.kartu.every((id) => id.startsWith('u'))).toBe(true);
  });

  it('memakai Tidak! untuk melindungi set lengkap dari Akuisisi Paksa', () => {
    let k = siapkan(2);
    const g = meja(k, 1, 'hijau', ['p18', 'p19', 'p20']);
    tangan(k, 0, ['a01']);
    tangan(k, 1, ['a38']);
    k = jalan(k, 0, { jenis: 'main', kartu: 'a01', sasaran: 1, kelompok: g });
    expect(pilih(k, 1)).toEqual({ jenis: 'tidak', kartu: 'a38' });
  });

  it('tidak memakai Tidak! untuk tagihan kecil', () => {
    let k = siapkan(2);
    meja(k, 0, 'cokelat', ['p01']);
    bank(k, 1, ['u01']);
    tangan(k, 0, ['s01']);
    tangan(k, 1, ['a38']);
    k = jalan(k, 0, { jenis: 'main', kartu: 's01', warna: 'cokelat' });
    expect(pilih(k, 1).jenis).toBe('bayar');
  });

  // Aturan lama "dua set lengkap dan bank kosong, selalu tidak menyimpan uang" diganti undian 50:50
  // (revisi 1 Januari 2027). Undiannya dites di tes/bot-ott.test.ts. Yang tetap: tanpa Kartu Tambahan
  // uang disimpan seperti biasa.
  it('dengan dua set lengkap dan bank kosong, tetap menyimpan uang saat Kartu Tambahan mati', () => {
    const k = siapkan(2);
    meja(k, 0, 'cokelat', ['p01', 'p02']);
    meja(k, 0, 'biru_tua', ['p21', 'p22']);
    tangan(k, 0, ['u12']);
    expect(pilih(k, 0)).toEqual({ jenis: 'bank', kartu: 'u12' });
  });

  it('pilihan yang sama nilainya diundi, hasilnya tetap untuk benih yang sama', () => {
    const k = siapkan(3);
    tangan(k, 0, ['u01', 'u02']);
    const sah = langkahSah(k, 0);
    const a = pilihLangkah(pandangan(k, 0), sah, 9)[0];
    const b = pilihLangkah(pandangan(k, 0), sah, 9)[0];
    expect(a).toEqual(b);
  });
});
