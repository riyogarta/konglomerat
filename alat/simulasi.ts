// Simulasi permainan antarbot dengan ringkasan per permainan. Bukan bagian dari tes.
// Pakai: npx vitest run --config alat/vitest-simulasi.config.ts

import { it } from 'vitest';
import { permainanBaru } from '../src/aturan/mulai.js';
import { kursiAktif, langkahSah } from '../src/aturan/sah.js';
import { terapkan } from '../src/aturan/terapkan.js';
import { lengkap } from '../src/aturan/meja.js';
import { kartu } from '../src/aturan/kartu.js';
import { pandangan } from '../src/bot/pandangan.js';
import { pilihLangkah, type IngatanBot } from '../src/bot/otak.js';
import { periksaJumlahKartu } from '../src/bot/main.js';

const JUMLAH = 10;
const MULAI = 7000;

it('simulasi', () => {
  const baris: string[] = [];
  const total = { selesai: 0, menang: 0, giliran: 0 };
  for (let i = 0; i < JUMLAH; i++) {
    const benih = MULAI + i;
    const n = 2 + (i % 4);
    const opsi = { kartuTambahan: i % 2 === 0, bebasGantiWarna: false };
    const nama = ['A', 'B', 'C', 'D', 'E'].slice(0, n);
    let k = permainanBaru(nama, opsi, benih, benih % n);
    const ingat: IngatanBot[] = nama.map(() => ({}));
    let r = (benih * 2654435761) >>> 0;
    let langkah = 0;
    let giliran = 1;
    let salah: string | null = null;
    const undian = { tahan: 0, simpan: 0 };
    const main: Record<string, number> = {};
    let gPrev = k.giliran;
    for (; langkah < 20000 && k.fase !== 'selesai'; langkah++) {
      const s = kursiAktif(k);
      if (s === null) break;
      const sah = langkahSah(k, s);
      const sebelum = ingat[s].tahan;
      const setSebelum = ingat[s].set;
      const [l, r2] = pilihLangkah(pandangan(k, s), sah, r, ingat[s]);
      r = r2;
      if (ingat[s].set !== setSebelum || ingat[s].tahan !== sebelum) {
        if (ingat[s].tahan === true && (ingat[s].set ?? 0) >= 2) undian.tahan++;
        else if (ingat[s].tahan === false && (ingat[s].set ?? 0) >= 2) undian.simpan++;
      }
      if (l.jenis === 'main') {
        const nm = kartu(l.kartu).nama;
        main[nm] = (main[nm] ?? 0) + 1;
      }
      const h = terapkan(k, s, l);
      if (!h.ok) {
        salah = `ditolak: ${h.alasan}`;
        break;
      }
      k = h.keadaan;
      const c = periksaJumlahKartu(k);
      if (c) {
        salah = c;
        break;
      }
      if (k.giliran !== gPrev) {
        giliran++;
        gPrev = k.giliran;
      }
    }
    const log = k.log.join('\n');
    const hitung = (re: RegExp) => (log.match(re) ?? []).length;
    const set = k.pemain.map((p) => new Set(p.meja.filter(lengkap).map((g) => g.warna)).size);
    const cara = k.pemenang !== null ? `${nama[k.pemenang]} menang` : /3 putaran/.test(log) ? 'dek habis, tanpa pemenang' : 'tidak selesai';
    total.giliran += giliran;
    if (k.fase === 'selesai') total.selesai++;
    if (k.pemenang !== null) total.menang++;
    const top = Object.entries(main).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a, b]) => `${a} ${b}`).join(', ');
    baris.push(
      `#${i + 1} benih ${benih}, ${n} pemain, Tambahan ${opsi.kartuTambahan ? 'aktif' : 'mati'}: ${cara}, ${giliran} giliran, ${langkah} langkah` +
        `${salah ? `, SALAH: ${salah}` : ''}\n` +
        `   set lengkap akhir: ${set.map((x, j) => `${nama[j]}=${x}`).join(' ')}; bank: ${k.pemain.map((p, j) => `${nama[j]}=${p.bank.reduce((a, id) => a + (kartu(id).nilai ?? 0), 0)}`).join(' ')}\n` +
        `   dek dikocok ulang ${hitung(/Dek habis\. Tumpukan/g)}x, Surat Utang terbit ${hitung(/Surat Utang dari/g)}, OTT kena ${hitung(/semua kartu @\d dibuang/g)}, penjara ${hitung(/masuk penjara/g)}, Inflasi ${hitung(/Inflasi terjadi/g)}\n` +
        `   undian 2 set: tahan ${undian.tahan}, simpan ${undian.simpan}; kartu aksi terbanyak: ${top}`,
    );
  }
  console.log(baris.join('\n') + `\n\nSelesai ${total.selesai}/${JUMLAH}, ada pemenang ${total.menang}/${JUMLAH}, rata-rata ${(total.giliran / JUMLAH).toFixed(1)} giliran.`);
}, 600_000);
