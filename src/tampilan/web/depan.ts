/// <reference lib="dom" />
// Layar depan, mengikuti mockup-depan.html: isi nama, Buat ruang, Gabung dengan kode, dan
// tombol Kembali kalau peramban ini masih punya kursi di sebuah ruang (9).
// Baris "Contoh: coba kode" di mockup hanya alat contoh dan tidak dibuat.

import { DEK_DASAR } from '../../aturan/kartu.js';
import { PANJANG_KODE, PANJANG_NAMA } from '../../server/ruang.js';
import { esc, gambarKartu } from '../kartu.js';
import type { KursiBalik } from '../klien.js';
import { PANORAMA_DEPAN } from './hiasan.js';

export const SIMPAN_NAMA = 'konglomerat-nama';

/** Tiga kartu di kipas: Pantai Losari, Akuisisi Warna, Benteng Rotterdam (mockup-depan.html). */
function kipas(): string {
  return ['Pantai Losari', 'Akuisisi Warna', 'Benteng Rotterdam']
    .map((n) => {
      const c = DEK_DASAR.find((k) => k.nama === n);
      if (!c) return '';
      const g = gambarKartu(c.id);
      const kota = c.jenis === 'properti' ? `<small>${esc(c.kota)}</small>` : '';
      return `<div class="kp" style="--c:${g.c};--k:${g.k}">${g.svg}<b>${esc(c.nama)}${kota}</b></div>`;
    })
    .join('');
}

/** Kalimat tombol Kembali untuk kursi yang masih ada. */
export function teksBalik(b: KursiBalik): string {
  const kode = `<b>${esc(b.kode)}</b>`;
  if (b.dimainkanBot) return `Kursimu di ruang ${kode} masih ada, sekarang dimainkan bot.`;
  if (b.tahap === 'tunggu') return `Kursimu di ruang tunggu ${kode} masih ada.`;
  return `Kursimu di ruang ${kode} masih ada.`;
}

export function htmlBalik(balik: KursiBalik[]): string {
  const b = balik[0];
  return b ? `<span>${teksBalik(b)}</span><button class="t p" id="kembali" data-kode="${esc(b.kode)}">Kembali</button>` : '';
}

export function htmlDepan(nama: string, balik: KursiBalik[], salah: string): string {
  return `<div id="depan"><div class="isi">
<header>${PANORAMA_DEPAN}<h1>Konglomerat</h1><p>Rebut aset, jadilah penguasa.</p><div id="kipas" aria-hidden="true">${kipas()}</div></header>
<main>
<div id="balik">${htmlBalik(balik)}</div>
<div><label for="nama">Namamu</label><input id="nama" maxlength="${PANJANG_NAMA}" autocomplete="nickname" placeholder="Misalnya Riyo" value="${esc(nama)}"></div>
<button class="t p" id="buat">Buat ruang</button>
<form id="form"><label for="kodeMasuk">Atau masuk ke ruang teman</label><div class="g"><input id="kodeMasuk" maxlength="${PANJANG_KODE}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="4 huruf"><button class="t" id="gabung">Gabung</button></div></form>
<p id="salah" role="alert">${esc(salah)}</p>
<div class="b"><button class="t" id="aturan">Aturan Main</button></div>
</main></div></div>`;
}

/** Perbarui bagian yang berubah tanpa mengganggu isian yang sedang diketik. */
export function perbaruiDepan(balik: KursiBalik[], salah: string): void {
  const b = document.getElementById('balik');
  if (b) b.innerHTML = htmlBalik(balik);
  const s = document.getElementById('salah');
  if (s) s.textContent = salah;
}

/** Huruf kode: besar semua, hanya huruf dan angka. */
export function rapikanKodeKetik(x: string): string {
  return x.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, PANJANG_KODE);
}
