// Potongan HTML meja yang tidak menyimpan keadaan (dipakai web/meja.ts).
// Semua dibangun dari pandangan kursi sendiri; tidak ada data lawan yang tersembunyi di sini.

import { idAksi, kartu } from '../../aturan/kartu.js';
import { INFO_WARNA, type Warna } from '../../aturan/warna.js';
import { lengkap, sewaKelompok } from '../../aturan/meja.js';
import type { Kelompok, Opsi } from '../../aturan/keadaan.js';
import type { Pandangan } from '../../bot/pandangan.js';
import { esc, gambarKartu } from '../kartu.js';
import { WARNA_KARTU } from '../gambar.js';
import { ARTI_KARTU, ATURAN_MAIN, KARTU_TAMBAHAN } from '../teks-aturan.js';

export const WARNA_PEMAIN = ['#ffb45e', '#ff7f6b', '#6fd08c', '#f2d25c', '#9fb4ff'];
/** Papan lawan: lebih dari 6 warna, tampilkan 5 yang paling mendekati lengkap lalu "+N". */
const MAKS_CIP = 6;

export const IKON_UANG = '<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="6.5" fill="#f6cf3a"/><circle cx="7" cy="7" r="3.7" fill="none" stroke="#a86a14" stroke-width="1.3"/></svg>';
export const IKON_KARTU = '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="5" y="1" width="8" height="11" rx="1.5" fill="#e9a79d"/><rect x="1" y="2" width="8" height="11" rx="1.5" fill="#b8402f" stroke="#fff"/></svg>';
export const IKON_EKONOM = '<svg viewBox="0 0 30 30" aria-hidden="true"><rect x="1" y="3" width="28" height="24" rx="3" fill="#8a2a1c"/><path d="M5 21l6-6 4 3 8-9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 6.5l-1 6.5-5-4.3z" fill="#fff"/></svg>';

export const nilai = (id: string) => kartu(id).nilai ?? 0;
export const jumlah = (ids: string[]) => ids.reduce((a, id) => a + nilai(id), 0);
export const namaWarna = (w: Warna) => INFO_WARNA[w].nama;
export const setBeda = (meja: Kelompok[]) => new Set(meja.filter(lengkap).map((g) => g.warna)).size;
export const nilaiAset = (id: string) => (idAksi(id) === 'rent_booster' ? 3 : nilai(id));

/** Sisa waktu dalam menit dan detik, misalnya 2:05. */
export function teksSisa(ms: number): string {
  const d = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
}

export function koin(ids: string[]): string {
  if (!ids.length) return '<span class="kosong">Kosong</span>';
  const urut = [...ids].sort((a, b) => nilai(b) - nilai(a));
  return urut.map((id) => `<span class="koin" style="--c:${gambarKartu(id).c}">${nilai(id)}</span>`).join('');
}

export function tangga(w: Warna): string {
  const s = INFO_WARNA[w].sewa;
  return `<div class="sewa">${s.map((x, i) => `<span>${i === s.length - 1 ? 'Set lengkap' : `${i + 1} kartu`}<b>${x}</b></span>`).join('')}</div>`;
}

/** Teks catatan: @kursi diganti nama, atau "kamu" untuk kursi sendiri. */
export function teksCatat(v: Pandangan, x: string): string {
  const t = esc(x).replace(/@(\d)/g, (_, i: string) => (+i === v.kursi ? 'kamu' : esc(v.pemain[+i]?.nama ?? '?')));
  const u = (t.startsWith('kamu') ? 'K' + t.slice(1) : t).replace(/milik kamu/g, 'milikmu');
  return u.replace(/^Kamu di penjara\. Gilirannya dilewati\./, 'Kamu di penjara. Giliranmu dilewati.').replace(/^Giliran kamu\.$/, 'Giliranmu.');
}

/** Baris batas giliran ("Giliran @2."), ditampilkan sebagai garis pemisah (Revisi 2 nomor 19). */
export const barisGiliran = (x: string) => /^Giliran @\d\.$/.test(x);

/**
 * Kotak warna properti lawan, misalnya 2/3. Set lengkap berbingkai kuning, Renovasi bertanda segitiga putih.
 * Urut dari yang paling mendekati lengkap; lebih dari 6 warna: 5 pertama lalu "+N".
 */
export function cip(meja: Kelompok[], sorot: number | null): string {
  if (!meja.length) return '<span class="kosong">Tanpa properti</span>';
  const urut = [...meja].sort((a, b) => b.kartu.length / INFO_WARNA[b.warna].ukuranSet - a.kartu.length / INFO_WARNA[a.warna].ukuranSet);
  const muat = urut.length > MAKS_CIP ? MAKS_CIP - 1 : MAKS_CIP;
  const kotak = urut.slice(0, muat).map((g) => {
    const w = WARNA_KARTU[g.warna];
    const m = INFO_WARNA[g.warna].ukuranSet;
    const ok = lengkap(g);
    const judul = `${namaWarna(g.warna)} ${g.kartu.length} dari ${m}${ok ? ', set lengkap' : ''}${g.renovasi ? ', Renovasi' : ''}`;
    const kelas = ['c', ok ? 'ok' : '', g.renovasi ? 'rn' : '', g.id === sorot ? 'sor' : ''].filter(Boolean).join(' ');
    return `<span class="${kelas}" style="--c:${w.latar};--k:${w.tulisan}" title="${judul}" aria-label="${judul}">${g.kartu.length}/${m}</span>`;
  });
  const sisa = urut.length - muat;
  if (sisa > 0) kotak.push(`<span class="c lain" aria-label="dan ${sisa} warna lain">+${sisa}</span>`);
  return kotak.join('');
}

/** Warna kelompok dan jumlahnya untuk satu kartu di meja pemilik, untuk daftar pilihan. */
function barisMeja(v: Pandangan, pemilik: number, id: string): { chip: string; ket: string; lengkap: boolean } {
  const p = v.pemain[pemilik];
  const g = p.meja.find((x) => x.kartu.includes(id));
  if (g) {
    const w = WARNA_KARTU[g.warna];
    return {
      chip: `<i class="cw" style="background:${w.latar}"></i>`,
      ket: `${namaWarna(g.warna)}, ${g.kartu.length} dari ${INFO_WARNA[g.warna].ukuranSet}`,
      lengkap: lengkap(g),
    };
  }
  const r = p.meja.find((x) => x.renovasi === id);
  if (r) return { chip: `<i class="cw" style="background:${WARNA_KARTU[r.warna].latar}"></i>`, ket: `Renovasi di ${namaWarna(r.warna)}`, lengkap: lengkap(r) };
  return { chip: '', ket: '', lengkap: false };
}

/** Latar nama properti: warna kelompoknya di meja, atau warna kartunya. null kalau bukan properti berwarna. */
function latarNama(v: Pandangan, pemilik: number, id: string): string | null {
  const g = v.pemain[pemilik]?.meja.find((x) => x.kartu.includes(id));
  if (g) {
    const w = WARNA_KARTU[g.warna];
    return `background:${w.latar};color:${w.tulisan}`;
  }
  const c = kartu(id);
  if (c.jenis === 'properti') {
    const w = WARNA_KARTU[c.warna];
    return `background:${w.latar};color:${w.tulisan}`;
  }
  if (c.jenis === 'dwiwarna') {
    const [a, b] = c.warna.map((x) => WARNA_KARTU[x]);
    return `background:linear-gradient(90deg,${a.latar} 50%,${b.latar} 50%);color:#fff;text-shadow:0 1px 2px #000c`;
  }
  return null;
}

/** Nama kartu di daftar pilihan, dengan warna, jumlah, dan tanda set lengkap kalau dari meja. Nama properti berlatar warnanya. */
export function namaPilihan(v: Pandangan, pemilik: number, id: string): string {
  const m = barisMeja(v, pemilik, id);
  const latar = latarNama(v, pemilik, id);
  const nama = latar ? `<span class="nw" style="${latar}">${esc(kartu(id).nama)}</span>` : `${m.chip}${esc(kartu(id).nama)}`;
  if (!m.ket) return `<b>${nama}</b>`;
  return `<b>${nama}<small>${esc(m.ket)}${m.lengkap ? '<em class="lk">Set lengkap</em>' : ''}</small></b>`;
}

/** Kelompok properti versi lengkap (lembar meja lawan). */
export function htmlSets(meja: Kelompok[], bisaDiketuk: boolean, sorot: number | null = null): string {
  if (!meja.length) return '<span class="kosong">Belum ada properti.</span>';
  return `<div class="sets">${meja
    .map((g) => {
      const w = WARNA_KARTU[g.warna];
      const m = INFO_WARNA[g.warna].ukuranSet;
      const n = g.kartu.length;
      const ok = lengkap(g);
      return `<button class="set ${ok ? 'ok' : ''}${g.id === sorot ? ' sor' : ''}" ${bisaDiketuk ? `data-g="${g.id}"` : 'tabindex="-1"'} style="--c:${w.latar};--k:${w.tulisan}">` +
        `<span class="h">${namaWarna(g.warna)}</span><span class="d"><span class="dots">${Array.from({ length: m }, (_, i) => `<u class="${i < n ? 'f' : ''}"></u>`).join('')}</span>` +
        `<b>${ok ? 'Lengkap' : `${n} dari ${m}`}</b><br>Sewa ${sewaKelompok(g)}${g.renovasi ? '<br>+ Renovasi' : ''}</span></button>`;
    })
    .join('')}</div>`;
}

/** Properti sendiri versi pendek: warna, jumlah, dan sewa (mockup-meja.html). */
export function htmlSetsPendek(meja: Kelompok[], sorot: number | null): string {
  if (!meja.length) return '<span class="kosong">Belum ada properti.</span>';
  return `<div class="sets">${meja
    .map((g) => {
      const w = WARNA_KARTU[g.warna];
      const m = INFO_WARNA[g.warna].ukuranSet;
      const ok = lengkap(g);
      const judul = `${namaWarna(g.warna)} ${g.kartu.length} dari ${m}, sewa ${sewaKelompok(g)}${g.renovasi ? ', dengan Renovasi' : ''}`;
      return `<button class="st${ok ? ' ok' : ''}${g.id === sorot ? ' sor' : ''}" data-g="${g.id}" style="--c:${w.latar};--k:${w.tulisan}" aria-label="${judul}">` +
        `<span>${namaWarna(g.warna)}<b>${g.kartu.length}/${m}</b></span><em>Sewa ${sewaKelompok(g)}${g.renovasi ? ' ▲' : ''}</em></button>`;
    })
    .join('')}</div>`;
}

/** Isi lembar Aturan Main. opsi null: belum ada permainan, semua bagian ditampilkan. */
export function htmlAturan(opsi: Opsi | null): string {
  const daftar = (a: [string, string][]) => `<dl>${a.map(([n, d]) => `<dt>${esc(n)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>`;
  const lipat = (j: string, isi: string, terbuka: boolean) => `<details ${terbuka ? 'open' : ''}><summary>${esc(j)}</summary>${isi}</details>`;
  let h = '<h2>Aturan Main</h2><div id="am">' +
    ATURAN_MAIN.map(([j, a], i) => lipat(j, a.length > 1 ? `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(a[0])}</p>`, i < 2)).join('') +
    lipat('Arti semua kartu', daftar(ARTI_KARTU), false);
  // Kartu Tambahan hanya ditampilkan kalau opsinya aktif (bagian 8, Opsi permainan).
  if (!opsi || opsi.kartuTambahan)
    h += lipat('Kartu Tambahan', '<p>Hanya ikut dikocok kalau opsinya diaktifkan pembuat ruang.</p>' + daftar(KARTU_TAMBAHAN) +
      '<ul><li>Pemain yang di penjara melewatkan gilirannya, tetapi tetap bisa diserang dan ditagih, dan boleh memakai Tidak!. Hukumannya bertumpuk: tiap kartu menambah satu giliran.</li>' +
      '<li>Peninjauan Kembali harus menjadi kartu pertama yang kamu letakkan di giliranmu, boleh sebelum menebus Surat Utang. Hanya bisa dibatalkan dengan Peninjauan Kembali lain, oleh siapa saja dan kapan saja.</li>' +
      '<li>Peninjauan Kembali tidak bisa membatalkan Inflasi atau aksi sebelum Inflasi.</li>' +
      '<li>Inflasi bisa terjadi sampai 3 kali dalam satu permainan, termasuk kalau kartunya dibuang. Kartunya tidak bisa disimpan di bank atau dipakai menebus Surat Utang.</li></ul>', false);
  if (opsi?.bebasGantiWarna) h += lipat('Bebas Ganti Warna', '<p>Opsi ini aktif: warna Properti Dwiwarna dan Properti Bebas di mejamu boleh diubah pada giliranmu sendiri. Ketuk kelompoknya, lalu ketuk kartunya.</p>', false);
  return h + '</div>';
}
