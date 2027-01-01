// Mengambil gambar kartu dari mockup-kartu.html menjadi src/tampilan/gambar.ts.
// Dijalankan ulang (npm run ambil-gambar) setiap kali mockup-kartu.html berubah.
//
// Kode gambar di mockup dijalankan apa adanya, lalu dari tiap kartu yang dihasilkannya
// diambil tiga hal: isi SVG, warna pita (--c), dan warna tulisan pita (--k).
// Tata letak kartu (lingkaran nilai, pita nama, teks) dibuat ulang di src/tampilan/kartu.ts.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const html = readFileSync(new URL('../mockup-kartu.html', import.meta.url), 'utf8');
const baris = html.split('\n');
const awal = baris.findIndex((b) => b.startsWith('const p='));
const akhir = baris.findIndex((b) => b.startsWith('const $='));
if (awal < 0 || akhir < 0) throw new Error('Kode gambar di mockup-kartu.html tidak ditemukan.');
const kode = baris.slice(awal, akhir).join('\n');
const M = new Function(`${kode}\nreturn {S, W, LK, DW, PS};`)();

/** Pecah satu tombol kartu dari mockup menjadi bagian-bagiannya. */
function pecah(tombol) {
  const gaya = tombol.match(/style="--c:([^;]+);--k:([^"]+)"/);
  const svg = tombol.match(/<svg[\s\S]*?<\/svg>/);
  const nama = tombol.match(/<span class="n[^"]*">([^<]*)/);
  const tebal = tombol.match(/<p[^>]*><b>([^<]*)<\/b>/);
  if (!gaya || !svg) throw new Error('Kartu mockup tidak bisa dibaca: ' + tombol.slice(0, 80));
  return { c: gaya[1], k: gaya[2], svg: svg[0], nama: nama ? nama[1] : null, tebal: tebal ? tebal[1] : null };
}

const ID_WARNA = {
  Cokelat: 'cokelat', 'Biru muda': 'biru_muda', 'Merah muda': 'merah_muda', Jingga: 'jingga', Merah: 'merah',
  Kuning: 'kuning', Hijau: 'hijau', 'Biru tua': 'biru_tua', Bandara: 'bandara', Layanan: 'layanan',
};
const idWarna = (n) => {
  if (!ID_WARNA[n]) throw new Error('Warna tidak dikenal: ' + n);
  return ID_WARNA[n];
};
const pasangan = (teks) => teks.replace(/\.$/, '').split(/, | atau /).map(idWarna).join('|');

const bagian = Object.fromEntries(M.S.map(([n, , a]) => [n, a.map(pecah)]));
const gambar = {};
const simpan = (kunci, x) => {
  if (gambar[kunci]) throw new Error('Kunci ganda: ' + kunci);
  gambar[kunci] = { c: x.c, k: x.k, svg: x.svg };
};

for (const x of bagian.Properti) simpan('properti:' + x.nama, x);
for (const x of bagian.Serbaguna) simpan(x.nama === 'Properti Bebas' ? 'bebas' : 'dwiwarna:' + pasangan(x.tebal), x);
for (const x of bagian.Sewa) simpan(x.tebal ? `sewa:${x.nama}:${pasangan(x.tebal)}` : `sewa:${x.nama}`, x);
for (const x of [...bagian.Aksi, ...bagian.Tambahan]) simpan('aksi:' + x.nama, x);
const NILAI_UANG = [1, 2, 3, 4, 5, 10, 15];
bagian.Uang.forEach((x, i) => simpan('uang:' + NILAI_UANG[i], x));
simpan('punggung', bagian.Lainnya[0]);

const warna = Object.fromEntries(Object.entries(M.W).map(([n, w]) => [idWarna(n), { latar: w[0], tulisan: w[1] }]));

mkdirSync(new URL('../src/tampilan/', import.meta.url), { recursive: true });
const isi =
  '// Dibuat otomatis oleh alat/ambil-gambar.mjs dari mockup-kartu.html. Jangan diubah langsung.\n\n' +
  "import type { Warna } from '../aturan/warna.js';\n\n" +
  'export interface Gambar {\n  /** Warna pita nama. */\n  c: string;\n  /** Warna tulisan di pita. */\n  k: string;\n  svg: string;\n}\n\n' +
  `export const WARNA_KARTU: Record<Warna, { latar: string; tulisan: string }> = ${JSON.stringify(warna, null, 1)};\n\n` +
  `export const GAMBAR: Record<string, Gambar> = ${JSON.stringify(gambar)};\n`;
writeFileSync(new URL('../src/tampilan/gambar.ts', import.meta.url), isi);
console.log(`${Object.keys(gambar).length} gambar kartu`);
console.log(Object.keys(gambar).filter((k) => !k.startsWith('properti:')).join('\n'));
