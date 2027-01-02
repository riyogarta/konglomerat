// Ruang tunggu, mengikuti mockup-ruang-tunggu.html: kode ruang, kursi manusia, bot, dan kosong,
// opsi permainan, Siap Bermain, dan Mulai permainan (8, 9). Hanya pembuat ruang yang bisa
// mengubah kursi dan opsi, dan hanya dia yang melihat tombol Salin kode.
// Pembuat ruang juga bisa mengeluarkan pemain lain (keputusan pemilik gim 2 Januari 2027).
// Tombol "Coba: teman masuk" dan "Lihat sebagai teman" di mockup hanya alat contoh dan tidak dibuat.

import { MAKS_KURSI, MIN_KURSI } from '../../server/ruang.js';
import type { KursiTampil, RuangTampil } from '../../server/pesan.js';
import { esc } from '../kartu.js';
import { IKON_ORANG, IKON_ROBOT, PANORAMA_TUNGGU } from './hiasan.js';
import { WARNA_PEMAIN } from './meja-html.js';

export const bisaAtur = (r: RuangTampil) => r.pembuat === r.kursiSaya;

function ketKursi(r: RuangTampil, k: KursiTampil, i: number): string {
  if (k.pembuat) return 'Pembuat ruang';
  if (k.jenis === 'bot') return 'Dimainkan komputer';
  if (!k.terhubung) return 'Terputus';
  return k.siap ? '<span class="ya">✓ Siap bermain</span>' : 'Belum siap';
}

/** Tombol di ujung baris kursi, hanya di layar pembuat ruang. */
function tombolKursi(r: RuangTampil, k: KursiTampil, i: number): string {
  if (!bisaAtur(r)) return '';
  if (k.jenis === 'bot') return `<button class="t" data-kosongkan="${i}">Kosongkan</button>`;
  if (k.jenis === 'manusia' && i !== r.kursiSaya) return `<button class="t" data-tendang="${i}">Keluarkan</button>`;
  return '';
}

function htmlKursi(r: RuangTampil): string {
  const atur = bisaAtur(r);
  return r.kursi
    .map((k, i) => {
      if (k.jenis === 'kosong')
        return `<li class="ks"><div><b class="n">Kursi kosong</b><small>Menunggu teman bergabung</small></div>${atur ? `<button class="t" data-isibot="${i}">Isi bot</button>` : ''}</li>`;
      const nama = i === r.kursiSaya ? 'Kamu' : esc(k.nama);
      return `<li class="${k.jenis === 'bot' ? 'b' : ''}"><span class="av" style="--c:${WARNA_PEMAIN[i]}">${k.jenis === 'bot' ? IKON_ROBOT : IKON_ORANG}</span>` +
        `<div><b class="n">${nama}</b><small>${ketKursi(r, k, i)}</small></div>${tombolKursi(r, k, i)}</li>`;
    })
    .join('');
}

/** Isi lembar pertanyaan sebelum pemain dikeluarkan. */
export function htmlTanyaTendang(nama: string, kursi: number): string {
  return `<h2>Keluarkan ${esc(nama)} dari ruang?</h2>` +
    `<p>Kursinya menjadi kosong. ${esc(nama)} masih bisa masuk lagi dengan kode ruang.</p>` +
    `<div class="r"><button class="t" data-tutup>Batal</button><button class="t p" data-tendangya="${kursi}">Keluarkan</button></div>`;
}

function htmlJumlah(r: RuangTampil): string {
  const n = r.kursi.length;
  if (!bisaAtur(r)) return `<b>${n}</b>`;
  const kurang = n <= MIN_KURSI || r.kursi[n - 1].jenis === 'manusia';
  return `<button class="t" data-jumlah="${n - 1}" aria-label="Kurangi kursi" ${kurang ? 'disabled' : ''}>&minus;</button><b>${n}</b>` +
    `<button class="t" data-jumlah="${n + 1}" aria-label="Tambah kursi" ${n >= MAKS_KURSI ? 'disabled' : ''}>+</button>`;
}

function htmlWaktu(r: RuangTampil): string {
  const w = r.opsi.batasWaktu;
  if (!bisaAtur(r)) return `<b>${w}</b>`;
  return `<button class="t" data-waktu="-1" aria-label="Kurangi batas waktu" ${w ? '' : 'disabled'}>&minus;</button><b aria-live="polite">${w}</b>` +
    '<button class="t" data-waktu="1" aria-label="Tambah batas waktu">+</button>';
}

/** Tulisan dan keadaan tombol utama: Mulai permainan untuk pembuat ruang, Siap Bermain untuk yang lain. */
export function tombolUtama(r: RuangTampil): { teks: string; mati: boolean } {
  if (!bisaAtur(r)) return { teks: r.kursi[r.kursiSaya]?.siap ? 'Batalkan siap' : 'Siap Bermain', mati: false };
  const kosong = r.kursi.filter((k) => k.jenis === 'kosong').length;
  const tunda = r.kursi.filter((k, i) => k.jenis === 'manusia' && i !== r.pembuat && !k.siap).length;
  if (kosong) return { teks: `Masih ${kosong} kursi kosong`, mati: true };
  if (tunda) return { teks: `${tunda} pemain belum siap`, mati: true };
  return { teks: 'Mulai permainan', mati: false };
}

function sakelar(id: string, judul: string, ket: string, nyala: boolean, atur: boolean): string {
  return `<div class="op"><div><b id="l-${id}">${judul}</b><small>${ket}</small></div>` +
    `<button class="sw" id="${id}" role="switch" aria-checked="${nyala}" aria-labelledby="l-${id}" ${atur ? '' : 'disabled'}></button></div>`;
}

export function htmlTunggu(r: RuangTampil): string {
  const atur = bisaAtur(r);
  const u = tombolUtama(r);
  return `<div id="tunggu"><div class="isi">
<header>${PANORAMA_TUNGGU}<h1>Konglomerat</h1></header>
<div id="undang"><div><small>Kode ruang</small><b id="kode">${esc(r.kode)}</b></div>${atur ? '<button class="t p" id="salin">Salin kode</button>' : ''}</div>
${r.opsi.kartuTambahan ? '<div id="aktif"><b>Kartu Tambahan aktif</b><small>Dek menjadi 125 kartu, termasuk Operasi Tangkap Tangan dan Inflasi.</small></div>' : ''}
<section><div class="r"><h2>Kursi pemain</h2><div class="step">${htmlJumlah(r)}</div></div><ul id="kursi">${htmlKursi(r)}</ul></section>
<section><h2>Opsi permainan</h2>
${sakelar('op-tambahan', 'Kartu Tambahan', '10 kartu ikut dikocok: Masuk Penjara, Operasi Tangkap Tangan, Ulang Tahun, Peninjauan Kembali, dan Inflasi.', r.opsi.kartuTambahan, atur)}
${sakelar('op-warna', 'Bebas Ganti Warna', 'Warna Properti Bebas dan Dwiwarna boleh diubah di giliran sendiri.', r.opsi.bebasGantiWarna, atur)}
${sakelar('op-bank', 'Menang Bank 60', 'Pemain dengan total bank minimal 60 Kong juga menang.', !!r.opsi.menangBank, atur)}
<div class="op"><div><b>Batas Waktu</b><small>Detik per giliran. 0 berarti tanpa batas.</small></div><div class="step" id="waktu">${htmlWaktu(r)}</div></div>
</section></div>
<footer><div id="utama"><button class="t" id="aturan">Aturan Main</button><button class="t p" id="${atur ? 'mulai' : 'siap'}" ${u.mati ? 'disabled' : ''}>${u.teks}</button></div>
<div><button class="t" id="keluar">Keluar dari ruang</button></div></footer></div>`;
}
