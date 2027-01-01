// Tanda tangan coretan di Surat Utang (kartu-dan-aturan.md bagian 9).
// Dibuat dari nama: huruf depan terbaca besar, sisanya coretan acak, ditambah garis bawah miring.
// Nama yang sama selalu menghasilkan coretan yang sama. Murni: hanya membuat teks SVG.

import { acak } from '../aturan/acak.js';

/** Benih dari nama (FNV-1a 32 bit). */
export function benihNama(nama: string): number {
  let h = 0x811c9dc5;
  for (const ch of nama.normalize('NFC')) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const bulat = (x: number) => Math.round(x * 10) / 10;

/**
 * Isi SVG tanda tangan untuk surat dengan viewBox 0 0 100 140.
 * Letaknya di kanan bawah surat (sekitar x 50-92, y 100-132), seperti contoh TTD di mockup-kartu.html.
 */
export function ttdSvg(nama: string, warna = '#2546a8'): string {
  let r = benihNama(nama);
  const u = (): number => {
    const [x, r2] = acak(r);
    r = r2;
    return x;
  };
  const antara = (a: number, b: number) => a + (b - a) * u();

  const bersih = nama.trim();
  const depan = (bersih[0] ?? '?').toUpperCase();
  // Nama panjang ditulis lebih kecil supaya tetap muat.
  const skala = bersih.length > 12 ? 0.8 : bersih.length > 8 ? 0.9 : 1;
  const x0 = 54;
  const garis = 124;

  // Huruf depan: terbaca, agak miring.
  const ukuran = bulat(22 * skala);
  const miring = bulat(antara(-14, -6));
  const huruf =
    `<text x="${x0}" y="${garis - 2}" font-family="'Baloo 2',sans-serif" font-weight="700" font-size="${ukuran}" ` +
    `fill="${warna}" transform="skewX(${miring})" style="transform-box:fill-box;transform-origin:left bottom">${esc(depan)}</text>`;

  // Sisa nama: coretan naik turun, satu lengkung per huruf, panjangnya mengikuti nama.
  const n = Math.max(3, Math.min(10, bersih.length - 1));
  const lebar = bulat((30 * skala) / n);
  let x = x0 + 12 * skala;
  let d = `M${bulat(x)} ${bulat(garis - antara(3, 7))}`;
  for (let i = 0; i < n; i++) {
    const tinggi = antara(4, 12) * skala;
    const x1 = x + lebar * antara(0.2, 0.5);
    const x2 = x + lebar * antara(0.5, 0.9);
    const x3 = x + lebar;
    const yBawah = garis - antara(0, 3);
    d += ` C${bulat(x1)} ${bulat(yBawah - tinggi)} ${bulat(x2)} ${bulat(yBawah + antara(-1, 2))} ${bulat(x3)} ${bulat(garis - antara(2, 6))}`;
    x = x3;
  }
  // Satu lingkaran kecil acak di tengah coretan, supaya tidak terlihat seperti gelombang rapi.
  if (u() > 0.4) {
    const cx = bulat(antara(x0 + 16, x - 4));
    d += ` M${cx} ${garis - 4} c${bulat(antara(-4, -2))} -${bulat(antara(4, 8))} ${bulat(antara(2, 5))} -${bulat(antara(4, 8))} ${bulat(antara(1, 3))} 0`;
  }

  // Garis bawah miring.
  const bx = bulat(antara(x0 - 6, x0));
  const bw = bulat(antara(30, 38) * skala);
  const by = bulat(garis + antara(3, 6));
  const bawah = `M${bx} ${by} q${bulat(bw / 2)} -${bulat(antara(1, 4))} ${bw} -${bulat(antara(3, 7))}`;

  const gores = (dd: string, w: number) =>
    `<path d="${dd}" stroke="${warna}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  return huruf + gores(d, 1.3) + gores(bawah, 1.1);
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/**
 * Surat Utang lengkap (viewBox 0 0 100 140), mengikuti mockup-kartu.html:
 * kertas dengan sudut terlipat, pita warna pemain berisi nama, kalimat, tanda tangan, dan cap.
 */
export function suratSvg(nama: string, warnaPemain: string): string {
  const n = esc(nama);
  const besar = nama.length > 12 ? 11.5 : nama.length > 9 ? 13.5 : 16;
  return (
    `<svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<rect width="100" height="140" fill="#e9d8b4"/>` +
    `<path d="M4 4h74l18 18v114H4z" fill="#fdf3dd"/><path d="M78 4l18 18H78z" fill="#d3bd8d"/>` +
    `<rect x="4" y="40" width="92" height="24" fill="${warnaPemain}"/>` +
    `<g font-family="'Baloo 2',sans-serif" font-weight="800" fill="#3a2a18"><text x="12" y="20" font-size="13">Surat</text>` +
    `<text x="12" y="33" font-size="13">Utang</text><text x="50" y="${nama.length > 12 ? 56 : 57}" font-size="${besar}" text-anchor="middle">${n}</text></g>` +
    `<g font-family="'Nunito Sans',sans-serif" font-weight="700" font-size="8" fill="#3a2a18"><text x="12" y="78">berutang satu kartu</text>` +
    `<text x="12" y="88">kepada pemegang</text><text x="12" y="98">surat ini.</text></g>` +
    ttdSvg(nama) +
    `<circle cx="24" cy="118" r="10" fill="#c53d3d"/><circle cx="24" cy="118" r="7" fill="#d9605c"/>` +
    `</svg>`
  );
}
