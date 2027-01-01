// Muka kartu sebagai HTML, mengikuti mockup-kartu.html. Murni: hanya membuat teks HTML,
// tidak menyentuh DOM, supaya bisa dites tanpa peramban.
// Nama, nilai, dan teks kartu diambil dari src/aturan/kartu.ts; gambar dan warna pita dari gambar.ts.

import { kartu, type Kartu } from '../aturan/kartu.js';
import { INFO_WARNA, type Warna } from '../aturan/warna.js';
import { GAMBAR, WARNA_KARTU, type Gambar } from './gambar.js';

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/**
 * Nama yang dicetak di muka kartu. Sama dengan nama kartu, kecuali properti Bandara:
 * di kartu ditulis tanpa kata "Bandara", seperti mockup-kartu.html (keputusan pemilik gim 1 Januari 2027).
 * Nama lengkap tetap dipakai di keterangan saat kartu diketuk dan di catatan permainan.
 */
export function namaDiKartu(c: Kartu): string {
  if (c.jenis === 'properti' && c.warna === 'bandara') return c.nama.replace(/^Bandara /, '');
  return c.nama;
}

/** Kunci gambar untuk satu kartu. Pasangan warna dicoba dalam dua urutan. */
export function kunciGambar(c: Kartu): string[] {
  switch (c.jenis) {
    case 'uang':
      return [`uang:${c.nilai}`];
    case 'properti':
      return [`properti:${namaDiKartu(c)}`];
    case 'bebas':
      return ['bebas'];
    case 'dwiwarna':
      return [`dwiwarna:${c.warna[0]}|${c.warna[1]}`, `dwiwarna:${c.warna[1]}|${c.warna[0]}`];
    case 'sewa':
      if (!c.warna) return [`sewa:${c.nama}`];
      return [`sewa:${c.nama}:${c.warna[0]}|${c.warna[1]}`, `sewa:${c.nama}:${c.warna[1]}|${c.warna[0]}`];
    case 'aksi':
      return [`aksi:${c.nama}`];
  }
}

export function gambarKartu(id: string): Gambar {
  const c = kartu(id);
  for (const k of kunciGambar(c)) if (GAMBAR[k]) return GAMBAR[k];
  throw new Error(`Gambar kartu ${id} tidak ada.`);
}

export const namaWarna = (w: Warna) => INFO_WARNA[w].nama;

/** Teks di bawah pita. Dwiwarna dan sewa berpasangan diberi nama warnanya di depan, seperti mockup. */
export function teksKartu(c: Kartu): string | null {
  if (c.jenis === 'dwiwarna') return `<b>${namaWarna(c.warna[0])} atau ${namaWarna(c.warna[1])}.</b> ${esc(c.teks)}`;
  if (c.jenis === 'sewa' && c.warna) return `<b>${namaWarna(c.warna[0])}, ${namaWarna(c.warna[1])}.</b> ${esc(c.teks)}`;
  if (c.jenis === 'aksi' || c.jenis === 'sewa' || c.jenis === 'bebas') return esc(c.teks);
  return null;
}

/** Ukuran huruf teks seperti mockup: makin panjang makin kecil. */
function kelasTeks(polos: string): string {
  return polos.length > 145 ? 'm s' : polos.length > 96 ? 'm' : '';
}

/**
 * HTML muka kartu. `kelas` tambahan untuk tombol (misalnya 'pilih').
 * `warnaMeja`: warna kartu serbaguna yang sudah diletakkan, ditunjukkan sebagai tanda kecil.
 * `kecil`: kartu di tangan (mockup-meja.html): hanya gambar, nilai, dan nama. Keterangan muncul saat diketuk.
 */
export function htmlKartu(
  id: string,
  opsi: { kelas?: string; warnaMeja?: Warna; label?: string; kecil?: boolean; ditekan?: boolean; tanda?: string } = {},
): string {
  const c = kartu(id);
  const g = gambarKartu(id);
  const kelas = ['k', opsi.kelas ?? ''];
  if (opsi.kecil) kelas.push('kc');
  const label = esc(opsi.label ?? c.nama);
  // ditekan: kartu sebagai tombol pilihan (aria-pressed). tanda: label terlihat di kartu, misalnya "Dibuang".
  let data = `data-kartu="${esc(id)}"`;
  if (opsi.ditekan !== undefined) data += ` aria-pressed="${opsi.ditekan}"`;
  const tanda = opsi.tanda ? `<span class="tanda">${esc(opsi.tanda)}</span>` : '';
  if (c.jenis === 'uang') {
    kelas.push('u');
    return `<button class="${kelas.join(' ').replace(/ +/g, ' ').trim()}" ${data} style="--c:${g.c};--k:${g.k}" aria-label="${label}"><div>${g.svg}${tanda}</div></button>`;
  }
  const nama = namaDiKartu(c);
  const nilai = c.nilai === null ? '' : `<span class="v">${c.nilai}</span>`;
  if (opsi.kecil) {
    if (c.jenis !== 'properti') kelas.push('a');
    return `<button class="${kelas.join(' ').replace(/ +/g, ' ').trim()}" ${data} style="--c:${g.c};--k:${g.k}" aria-label="${label}"><div>${g.svg}${nilai}<span class="nm">${esc(nama)}</span>${tanda}</div></button>`;
  }
  const panjang = nama.length > 14 ? ' m' : '';
  let isi = g.svg + nilai;
  if (c.jenis === 'properti') {
    const sewa = INFO_WARNA[c.warna].sewa;
    isi +=
      `<span class="n${panjang}">${esc(nama)}<small>${esc(c.kota)}</small></span>` +
      `<span class="s">${sewa
        .map((r, i) => {
          const akhir = i === sewa.length - 1;
          return `<span class="${akhir ? 'x' : ''}"><i>${akhir ? 'Set lengkap' : `${i + 1} kartu`}</i><b>${r}</b></span>`;
        })
        .join('')}</span>`;
  } else {
    kelas.push('a');
    const teks = teksKartu(c) ?? '';
    const polos = teks.replace(/<[^>]+>/g, '');
    isi += `<span class="n${panjang}">${esc(nama)}</span><p class="${kelasTeks(polos)}">${teks.replace(/(\d) (Keping|kartu)/g, '$1\u00a0$2')}</p>`;
  }
  if (opsi.warnaMeja && (c.jenis === 'dwiwarna' || c.jenis === 'bebas')) {
    const w = WARNA_KARTU[opsi.warnaMeja];
    isi += `<span class="tw" style="background:${w.latar};color:${w.tulisan}">${namaWarna(opsi.warnaMeja)}</span>`;
  }
  return `<button class="${kelas.join(' ').trim()}" ${data} style="--c:${g.c};--k:${g.k}" aria-label="${label}"><div>${isi}${tanda}</div></button>`;
}

/** Punggung kartu (dek). */
export function htmlPunggung(): string {
  const g = GAMBAR.punggung;
  return `<div class="k u" style="--c:${g.c};--k:${g.k}" aria-hidden="true"><div>${g.svg}</div></div>`;
}
