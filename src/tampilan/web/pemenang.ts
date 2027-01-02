// Layar pemenang, mengikuti mockup-pemenang.html: nama pemenang, tiga set yang membuatnya menang,
// hasil akhir (urut set lengkap lalu total bank), siapa jalan pertama di ronde berikutnya,
// siapa yang sudah siap Ronde Baru, dan tombol Ruang tunggu, Ronde Baru, dan Keluar (8, 9).
// Tombol "Contoh: lihat kalau kalah" di mockup hanya alat contoh dan tidak dibuat.

import { kartu } from '../../aturan/kartu.js';
import { BATAS_MENANG_BANK, lengkap } from '../../aturan/meja.js';
import type { Pandangan } from '../../bot/pandangan.js';
import type { RuangTampil } from '../../server/pesan.js';
import { esc, gambarKartu, namaDiKartu } from '../kartu.js';
import { WARNA_KARTU } from '../gambar.js';
import { IKON_ORANG, IKON_ROBOT, panoramaPemenang } from './hiasan.js';
import { WARNA_PEMAIN, jumlah, namaWarna, setBeda } from './meja-html.js';

const namaKursi = (r: RuangTampil, v: Pandangan, i: number) => (i === r.kursiSaya ? 'Kamu' : esc(v.pemain[i].nama));
const komputer = (r: RuangTampil, i: number) => r.kursi[i]?.jenis === 'bot' || !!r.kursi[i]?.diganti;

/** Judul dan keterangan di atas panorama. */
export function judulPemenang(r: RuangTampil, v: Pandangan): { judul: string; ket: string } {
  const p = v.pemenang;
  const judul = p === null ? 'Permainan selesai' : p === r.kursiSaya ? 'Kamu menang!' : `${esc(v.pemain[p].nama)} menang!`;
  const j = r.jalanPertama;
  const ket = j === null
    ? 'Pemain pertama di ronde berikutnya diacak.'
    : j === r.kursiSaya ? 'Kamu jalan pertama di ronde berikutnya.' : `${esc(r.kursi[j]?.nama ?? '')} jalan pertama di ronde berikutnya.`;
  return { judul, ket };
}

/** Pemenang menang lewat opsi Menang Bank 60, bukan lewat tiga set. */
export function menangBank(v: Pandangan): boolean {
  if (v.pemenang === null || !v.opsi.menangBank) return false;
  const p = v.pemain[v.pemenang];
  return setBeda(p.meja) < 3 && jumlah(p.bank) >= BATAS_MENANG_BANK;
}

/** Sampai tiga set lengkap pemenang, satu per warna. Menang lewat bank: total banknya. */
function htmlSetMenang(v: Pandangan): string {
  if (v.pemenang === null) return '';
  if (menangBank(v)) {
    const total = jumlah(v.pemain[v.pemenang].bank);
    return `<div class="s3" style="--c:#ffb45e;--k:#1d2a2c"><b>Bank ${total} Kong</b><span>Menang dengan total bank minimal ${BATAS_MENANG_BANK} Kong.</span></div>`;
  }
  const warna = new Set<string>();
  const set = v.pemain[v.pemenang].meja.filter((g) => lengkap(g) && !warna.has(g.warna) && warna.add(g.warna)).slice(0, 3);
  return set
    .map((g) => {
      const w = WARNA_KARTU[g.warna];
      const pertama = g.kartu.find((id) => kartu(id).jenis === 'properti') ?? g.kartu[0];
      // Properti Dwiwarna dan Properti Bebas ikut disebut (Revisi 2 nomor 21).
      const nama = g.kartu.map((id) => esc(namaDiKartu(kartu(id)))).join(', ');
      return `<div class="s3" style="--c:${w.latar};--k:${w.tulisan}">${gambarKartu(pertama).svg}<b>${namaWarna(g.warna)}</b><span>${nama || `${g.kartu.length} kartu`}</span></div>`;
    })
    .join('');
}

/** Hasil akhir: diurutkan menurut jumlah set lengkap, lalu total bank (9). */
export function urutanHasil(v: Pandangan): number[] {
  return v.pemain
    .map((p, i) => ({ i, set: setBeda(p.meja), bank: jumlah(p.bank) }))
    .sort((a, b) => (b.i === v.pemenang ? 1 : 0) - (a.i === v.pemenang ? 1 : 0) || b.set - a.set || b.bank - a.bank)
    .map((x) => x.i);
}

function htmlHasil(r: RuangTampil, v: Pandangan): string {
  return urutanHasil(v)
    .map((i) => {
      const p = v.pemain[i];
      const s = Math.min(3, setBeda(p.meja));
      const kelas = [i === v.pemenang ? 'j' : '', komputer(r, i) ? 'kom' : ''].filter(Boolean).join(' ');
      return `<li class="${kelas}"><span class="av" style="--c:${WARNA_PEMAIN[i]}">${komputer(r, i) ? IKON_ROBOT : IKON_ORANG}</span>` +
        `<div><b class="n">${namaKursi(r, v, i)}</b><small>${setBeda(p.meja)} set, bank ${jumlah(p.bank)} Kong</small></div>` +
        `<span class="d3" aria-hidden="true">${[0, 1, 2].map((x) => `<u class="${x < s ? 'f' : ''}"></u>`).join('')}</span></li>`;
    })
    .join('');
}

/** Status siap Ronde Baru tiap pemain manusia yang masih di ruang (8). */
export function htmlSiap(r: RuangTampil, v: Pandangan): string {
  return r.kursi
    .map((k, i) => ({ k, i }))
    .filter(({ k }) => k.jenis === 'manusia')
    .map(({ k, i }) => `<span class="${k.siapRonde ? 'y' : ''}">${namaKursi(r, v, i)} ${k.siapRonde ? 'siap main lagi' : 'belum siap'}</span>`)
    .join('');
}

/** Tulisan tombol Ronde Baru: setelah ditekan, jumlah pemain manusia yang sudah siap. */
export function teksRonde(r: RuangTampil): { teks: string; sudah: boolean } {
  const saya = r.kursi[r.kursiSaya];
  if (!saya?.siapRonde) return { teks: 'Ronde Baru', sudah: false };
  const manusia = r.kursi.filter((k) => k.jenis === 'manusia');
  return { teks: `Siap, ${manusia.filter((k) => k.siapRonde).length} dari ${manusia.length}`, sudah: true };
}

export function htmlPemenang(r: RuangTampil, v: Pandangan): string {
  const { judul, ket } = judulPemenang(r, v);
  const ronde = teksRonde(r);
  const pembuat = r.pembuat === r.kursiSaya;
  return `<div id="menang"><div class="isi">
<header>${panoramaPemenang(v.pemenang !== null && v.pemenang === r.kursiSaya)}<div id="judul"><h1>${judul}</h1><p>${ket}</p></div></header>
<div id="sets3"${menangBank(v) ? ' class="bank"' : ''}>${htmlSetMenang(v)}</div>
<section><h2>Hasil akhir</h2><ol id="hasil">${htmlHasil(r, v)}</ol></section></div>
<footer><div id="info" role="status">${htmlSiap(r, v)}</div>
<div>${pembuat ? '<button class="t" id="ruangTunggu">Ruang tunggu</button>' : ''}<button class="t${ronde.sudah ? '' : ' p'}" id="ronde" ${ronde.sudah ? 'disabled' : ''}>${ronde.teks}</button></div>
<div><button class="t" id="lihatMejaAkhir">Lihat meja</button><button class="t" id="keluar">Keluar</button></div></footer></div>`;
}
