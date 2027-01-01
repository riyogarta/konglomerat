// Permainan antarbot: dipakai tes dan perintah uji-bot.
// Tiap langkah: kursi yang ditunggu melihat pandangannya sendiri, bot memilih dari langkah sah,
// lalu modul aturan menerapkannya. Langkah yang ditolak dianggap kesalahan bot.

import { permainanBaru } from '../aturan/mulai.js';
import { semuaKartu, type Keadaan, type Opsi } from '../aturan/keadaan.js';
import { idDek } from '../aturan/kartu.js';
import { kursiAktif, langkahSah } from '../aturan/sah.js';
import { terapkan } from '../aturan/terapkan.js';
import { pandangan } from './pandangan.js';
import { pilihLangkah, type IngatanBot } from './otak.js';

export interface HasilMain {
  keadaan: Keadaan;
  langkah: number;
  selesai: boolean;
  /** Pesan kesalahan pertama, kalau ada (langkah ditolak, kartu hilang atau ganda). */
  salah: string | null;
}

export function periksaJumlahKartu(k: Keadaan): string | null {
  const semua = semuaKartu(k);
  const harus = idDek(k.opsi.kartuTambahan).length;
  if (new Set(semua).size !== semua.length) return 'Ada kartu ganda.';
  if (semua.length !== harus) return `Jumlah kartu ${semua.length}, seharusnya ${harus}.`;
  return null;
}

export function mainBot(benih: number, jumlah: number, opsi: Opsi, maksLangkah = 20000): HasilMain {
  const nama = ['A', 'B', 'C', 'D', 'E'].slice(0, jumlah);
  let k = permainanBaru(nama, opsi, benih, benih % jumlah);
  const ingat: IngatanBot[] = nama.map(() => ({}));
  let r = (benih * 2654435761) >>> 0;
  let n = 0;
  for (; n < maksLangkah && k.fase !== 'selesai'; n++) {
    const s = kursiAktif(k);
    if (s === null) break;
    const sah = langkahSah(k, s);
    if (!sah.length) return { keadaan: k, langkah: n, selesai: false, salah: `Kursi ${s} tidak punya langkah sah.` };
    const [l, r2] = pilihLangkah(pandangan(k, s), sah, r, ingat[s]);
    r = r2;
    const h = terapkan(k, s, l);
    if (!h.ok) return { keadaan: k, langkah: n, selesai: false, salah: `Langkah ditolak: ${h.alasan} (${JSON.stringify(l)})` };
    k = h.keadaan;
    const kartu = periksaJumlahKartu(k);
    if (kartu) return { keadaan: k, langkah: n, selesai: false, salah: kartu };
  }
  return { keadaan: k, langkah: n, selesai: k.fase === 'selesai', salah: null };
}
