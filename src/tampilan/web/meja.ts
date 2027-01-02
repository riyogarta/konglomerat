/// <reference lib="dom" />
// Layar meja, mengikuti mockup-meja.html (acuan 1 Januari 2027: layar ponsel sekitar 390 x 710).
// Layar hanya membaca pandangan kursinya sendiri dan daftar langkah sah dari sumber meja
// (server lewat WebSocket, atau sumber buatan di tes), lalu mengirim satu langkah.
// Tahap 4: sisa Batas Waktu, berhenti sementara, Ganti dengan bot, dan Ambil kembali.

import { kartu } from '../../aturan/kartu.js';
import type { Langkah } from '../../aturan/langkah.js';
import { sewaKelompok } from '../../aturan/meja.js';
import { esc, gambarKartu, htmlKartu, namaDiKartu } from '../kartu.js';
import { suratSvg } from '../ttd.js';
import { alasanKartu, pilihanKartu } from '../pilihan.js';
import { KABAR_EKONOMI } from '../teks-aturan.js';
import type { Kiriman, SumberMeja } from '../sumber.js';
import { rapikanKartu } from './rapikan.js';
import {
  IKON_EKONOM, IKON_KARTU, IKON_UANG, WARNA_PEMAIN, cip, htmlAturan, htmlSets, htmlSetsPendek, jumlah, koin,
  barisGiliran, namaWarna, setBeda, tangga, teksCatat, teksSisa,
} from './meja-html.js';
import { $, S, buka, kelompokSorot, kursiKomputer, pesan, saya, tombol, tutup, besarkan, kecilkan } from './meja-keadaan.js';
import { aturLembarWajib, bukaUlangWajib, kepalaTanya, lembarBagi, lembarBayar, lembarBuang, lembarPilih, tujuanBagi } from './meja-jawab.js';
import { pasangGeserMouse } from './geser.js';

export { pesan } from './meja-keadaan.js';

S.bukaUlang = bukaUlangWajib;
let jamSisa = 0;
let jamKotak = 0;
const WAKTU_KOTAK = 20_000;
const terpasang = new WeakSet<Element>();
/**
 * Ketukan kedua dari klik ganda jangan sampai mengenai kartu di belakang jendela yang baru tertutup
 * (Revisi 2 nomor 14). Setelah langkah dikirim semua ketukan diabaikan sebentar; setelah jendela
 * ditutup pemain, hanya ketukan di luar jendela yang diabaikan.
 */
export const JEDA_KETUK = 350;
const jeda = { sampai: 0, semua: false };
function mulaiJeda(semua: boolean): void {
  jeda.sampai = Date.now() + JEDA_KETUK;
  jeda.semua = semua;
}

/** Pasang meja dari sebuah sumber di dalam #app. */
export function pasangSumber(sumber: SumberMeja): void {
  const app = $('app');
  app.innerHTML = '<div id="status" hidden></div><div id="lawan"></div><div id="atas"></div><div id="tengah"></div>' +
    '<button id="jalan" aria-label="Jalannya permainan. Ketuk untuk riwayat lengkap"></button>' +
    '<div id="tangan"><div id="jumlahTangan" aria-live="polite"></div><div id="kartu"></div></div>' +
    '<button id="pulih" hidden>Kembali ke pilihan</button>' +
    '<div id="tirai"><div id="lembar" role="dialog" aria-modal="true"></div></div>' +
    '<div id="kotak" hidden><div role="alertdialog" aria-modal="true" aria-labelledby="kotakJudul"></div></div>';
  S.lembarWajib = false;
  S.kunciWajib = '';
  S.wajibTertimpa = false;
  S.okKotak = 0;
  S.kotakLokal = { nomor: -1, t: 0 };
  S.sumber = sumber;
  if (!terpasang.has(app)) {
    terpasang.add(app);
    app.addEventListener('click', ketuk);
    app.addEventListener('scroll', (e) => { if ((e.target as Element).id === 'kartu') aturTepi(); }, true);
    window.addEventListener('resize', aturTepi);
    pasangGeserMouse(app);
    app.addEventListener('change', (e) => {
      const s = e.target as HTMLSelectElement;
      if (!S.sumber || !s.dataset?.ke) return;
      if (s.value === '') delete S.keBagi[s.dataset.ke];
      else S.keBagi[s.dataset.ke] = +s.value;
      // Tombol Bagikan baru aktif setelah semua kartu punya penerima.
      const b = document.getElementById('bagikan') as HTMLButtonElement | null;
      if (b) b.disabled = !tujuanBagi();
    });
  }
  sumber.dengar(terima);
}

/** Lepas meja saat pindah ke layar lain. */
export function lepasMeja(): void {
  S.sumber = null;
  S.ruang = null;
  clearInterval(jamSisa);
  jamSisa = 0;
  clearInterval(jamKotak);
  jamKotak = 0;
}

/** Tampilkan penolakan dari server. Jendela keputusan dibuka lagi kalau masih perlu. */
export function tampilkanTolak(alasan: string): void {
  if (!S.sumber) return;
  S.kunciWajib = '';
  aturLembarWajib();
  pesan(alasan);
}

function terima(k: Kiriman): void {
  if (!S.sumber) return;
  S.v = k.pandangan;
  S.sah = k.sah;
  S.ruang = k.ruang ?? null;
  S.tenggat = k.tenggat ?? null;
  S.tenggatKotak = k.tenggatKotak ?? null;
  const ronde = S.ruang?.ronde ?? -1;
  if (ronde !== S.rondeKotak) {
    S.rondeKotak = ronde;
    S.okKotak = 0;
  }
  gambar();
  gambarKotak();
  aturLembarWajib();
  clearInterval(jamSisa);
  jamSisa = S.tenggat === null ? 0 : window.setInterval(gambarSisa, 500);
}

function kirim(l: Langkah): void {
  if (!S.sumber) return;
  const bekas = S.lembarWajib;
  tutup(true);
  mulaiJeda(true);
  const h = S.sumber.kirim(l);
  if (!h.ok) {
    if (bekas) S.kunciWajib = '';
    aturLembarWajib();
    pesan(h.alasan);
  }
}

// ---------- Meja ----------

function gambarSisa(): void {
  const el = document.getElementById('sisa');
  if (!el || S.tenggat === null) return;
  const ms = S.tenggat - Date.now();
  el.textContent = teksSisa(ms);
  el.classList.toggle('mepet', ms < 30_000);
}

// ---------- Kotak pemberitahuan (harta diambil) ----------

/**
 * Kotak untuk kursi ini yang belum di-OK. Saat kursi ini sedang ditanya, kotaknya tidak tampil
 * di sini tetapi di atas jendela pertanyaan (kepalaTanya), supaya tidak menghalangi menjawab.
 */
function kotakSaya() {
  if (S.v.tanya) {
    // Dianggap OK: teksnya sudah tampil di jendela pertanyaan dan tidak muncul lagi sesudahnya.
    for (const x of S.v.kotak ?? []) if (x.kursi === S.v.kursi) S.okKotak = Math.max(S.okKotak, x.nomor);
    return [];
  }
  return (S.v.kotak ?? []).filter((x) => x.kursi === S.v.kursi && !x.tanya && x.nomor > S.okKotak);
}

/** Saat kotak di-OK otomatis: dari server, atau 20 detik sejak kotak terakhir pertama terlihat. */
function tenggatKotak(nomor: number): number {
  if (S.tenggatKotak !== null) return S.tenggatKotak;
  if (S.kotakLokal.nomor !== nomor) S.kotakLokal = { nomor, t: Date.now() + WAKTU_KOTAK };
  return S.kotakLokal.t;
}

const detikKotak = (t: number) => Math.max(0, Math.ceil((t - Date.now()) / 1000));

function gambarKotak(): void {
  const el = $('kotak');
  const daftar = kotakSaya();
  clearInterval(jamKotak);
  jamKotak = 0;
  if (!daftar.length) {
    el.hidden = true;
    return;
  }
  const akhir = daftar[daftar.length - 1].nomor;
  const t = tenggatKotak(akhir);
  const baru = el.hidden || el.dataset.nomor !== String(akhir);
  el.dataset.nomor = String(akhir);
  el.firstElementChild!.innerHTML = `<h2 id="kotakJudul">${daftar.length > 1 ? 'Hartamu diambil' : 'Perhatian'}</h2>` +
    daftar.map((x) => `<p>${teksCatat(S.v, x.teks)}</p>`).join('') +
    `<p class="sub">Tertutup otomatis dalam <b id="hitungKotak" role="timer">${detikKotak(t)}</b> detik.</p>` +
    '<button class="t p" id="okKotak">OK</button>';
  el.hidden = false;
  if (baru) (document.getElementById('okKotak') as HTMLElement | null)?.focus?.();
  jamKotak = window.setInterval(() => {
    const h = document.getElementById('hitungKotak');
    const d = detikKotak(t);
    if (h) h.textContent = String(d);
    // Waktu habis: server menekan OK untuk pemain. Tanpa server, layar menutupnya sendiri.
    if (d <= 0) tutupKotak(false);
  }, 250);
}

/** Tutup kotak di layar. kirim = pemain menekan OK. */
function tutupKotak(kirim: boolean): void {
  const daftar = kotakSaya();
  if (!daftar.length) return;
  const akhir = daftar[daftar.length - 1].nomor;
  S.okKotak = akhir;
  if (kirim) S.sumber?.ok?.(akhir);
  gambarKotak();
  gambarStatus();
}

/** Baris keadaan kursi: berhenti sementara, atau kursi sendiri sedang dimainkan bot. */
function gambarStatus(): void {
  const r = S.ruang;
  const el = $('status');
  let isi = '';
  const v = S.v;
  const pj = v.pemain[v.kursi]?.penjara ?? 0;
  if (r?.berhenti) isi = '<span>Permainan berhenti sementara sampai ada pemain yang kembali.</span>';
  else if (r?.kursi[r.kursiSaya]?.diganti)
    isi = r.mintaKembali
      ? '<span>Kursimu diambil lagi setelah giliran bot selesai.</span>'
      : '<span>Kursimu sekarang dimainkan bot.</span><button class="t p" id="ambilKembali">Ambil kembali</button>';
  // Kursi sendiri di penjara (Revisi 2 nomor 10): tanda tetap sampai hukumannya habis.
  if (pj > 0 && v.fase !== 'selesai')
    isi = `<span id="penjaraku" role="status"><b class="pj">Penjara</b> Kamu di penjara. ${pj > 1 ? `${pj} giliranmu berikutnya` : 'Giliranmu berikutnya'} dilewati.</span>` + isi;
  el.innerHTML = isi;
  el.hidden = !isi;
  el.classList.toggle('penjara', pj > 0 && v.fase !== 'selesai');
}

function gambar(): void {
  const v = S.v;
  const n = v.pemain.length;
  const urut = Array.from({ length: n - 1 }, (_, i) => (v.kursi + 1 + i) % n);
  const sorot = kelompokSorot();
  gambarStatus();
  $('lawan').style.gridTemplateColumns = `repeat(${Math.max(n - 1, 2)},minmax(0,1fr))`;
  $('lawan').innerHTML = urut
    .map((i) => {
      const p = v.pemain[i];
      const putus = S.ruang && S.ruang.kursi[i]?.jenis === 'manusia' && !S.ruang.kursi[i].terhubung;
      return `<button class="l${kursiKomputer(i) ? ' kom' : ''} ${v.giliran === i && v.fase !== 'selesai' ? 'on' : ''}" data-l="${i}" style="--c:${WARNA_PEMAIN[i]}">` +
        `<b class="n">${esc(p.nama)}</b>` +
        `<span class="r"><span aria-label="Bank ${jumlah(p.bank)} Kong">${IKON_UANG}${jumlah(p.bank)}</span>` +
        `<span aria-label="${p.jumlahTangan} kartu di tangan">${IKON_KARTU}${p.jumlahTangan}</span>${p.penjara ? '<span class="pj">Penjara</span>' : ''}` +
        `${putus ? '<span class="pj" aria-label="Terputus">Putus</span>' : ''}</span>` +
        `<span class="cip">${cip(p.meja, sorot)}</span></button>`;
    })
    .join('');

  const aku = saya();
  const giliranku = v.giliran === v.kursi && v.fase !== 'selesai';
  const sisa = S.tenggat === null ? '' : `<span id="sisa" role="timer" aria-label="Sisa waktu">${teksSisa(S.tenggat - Date.now())}</span>`;
  let bar = '';
  if (v.fase === 'selesai') bar = `<h1>Permainan selesai</h1>${S.ruang ? '' : '<button class="t p" id="hasil">Lihat hasil</button>'}`;
  else if (giliranku) {
    bar = `<h1>${v.fase === 'lunasi' ? 'Tebus Surat Utang' : 'Giliranmu'}</h1>${sisa}`;
    if (v.fase === 'main')
      bar += `<span id="pip" role="img" aria-label="Sudah meletakkan ${v.diletakkan} dari 3 kartu">${[0, 1, 2].map((i) => `<u class="${i < v.diletakkan ? 'f' : ''}"></u>`).join('')}</span>`;
    if (S.sah.some((l) => l.jenis === 'selesai')) bar += '<button class="t p" id="selesai">Selesai</button>';
  } else bar = `<h1>Giliran ${esc(v.pemain[v.giliran].nama)}</h1>${sisa}`;
  bar += '<button class="t q" id="aturan" aria-label="Aturan Main">?</button>';

  // Tumpukan buangan terbuka: kartu teratas terlihat, diketuk untuk melihat semuanya.
  const atas = v.buangan.at(-1);
  const buangan = atas
    ? `<button class="pile buang" id="buangan" aria-label="Buangan ${v.jumlahBuangan} kartu, paling atas ${esc(kartu(atas).nama)}. Ketuk untuk melihat semuanya" style="background:${gambarKartu(atas).c}">${gambarKartu(atas).svg}<em>${v.jumlahBuangan}</em></button>`
    : `<button class="pile buang kosong" id="buangan" aria-label="Buangan kosong"><em>0</em></button>`;
  // Kabar Ekonomi selalu tampil, juga saat Kartu Tambahan mati (7.13).
  $('atas').innerHTML = `<div id="bar">${bar}</div>
<div id="dek"><div class="pile back" role="img" aria-label="Dek ${v.jumlahDek} kartu"><em>${v.jumlahDek}</em></div>${buangan}` +
    `<div id="ekonom" aria-label="Kabar Ekonomi">${IKON_EKONOM}<span>${esc(KABAR_EKONOMI[Math.min(v.inflasi, 3)])}</span></div></div>`;

  // Surat Utang: yang kupegang, dan punyaku yang dipegang orang. Tampil di sebelah bank.
  const pegang = new Map<number, number>();
  const utang = new Map<number, number>();
  for (const u of v.surat) {
    if (u.pemegang === v.kursi) pegang.set(u.pemilik, (pegang.get(u.pemilik) ?? 0) + 1);
    if (u.pemilik === v.kursi && u.pemegang !== null) utang.set(u.pemegang, (utang.get(u.pemegang) ?? 0) + 1);
  }
  const surat = [
    ...[...pegang].map(([s, x]) => `<button class="su" data-surat="${s}" style="--c:${WARNA_PEMAIN[s]}">${esc(v.pemain[s].nama)} berutang<br>${x} kartu</button>`),
    ...[...utang].map(([s, x]) => `<button class="su" data-surat="${v.kursi}" style="--c:${WARNA_PEMAIN[v.kursi]}">Kamu berutang<br>ke ${esc(v.pemain[s].nama)}${x > 1 ? ` (${x})` : ''}</button>`),
  ].join('');

  $('tengah').innerHTML = `<div><h2>Propertimu <small>${setBeda(aku.meja)} dari 3 set lengkap</small></h2>${htmlSetsPendek(aku.meja, sorot)}</div>
<div><h2>Bankmu <small>${jumlah(aku.bank)} Kong</small></h2><div class="uang">${aku.bank.length || !surat ? koin(aku.bank) : ''}${surat}</div></div>`;

  $('jalan').innerHTML = v.log.length
    ? v.log.slice(-4).map((x, i, a) => `<div class="${[i === a.length - 1 ? 'baru' : '', barisGiliran(x) ? 'gil' : ''].filter(Boolean).join(' ')}">${teksCatat(v, x)}</div>`).join('')
    : '<div class="baru">Permainan dimulai.</div>';

  // Jumlah kartu di tangan sendiri, supaya tidak perlu dihitung dengan menggeser baris kartu.
  const nTangan = aku.tangan.length;
  $('jumlahTangan').innerHTML = `Tanganmu <b>${nTangan}</b> kartu` + (nTangan > 7 ? ` <span class="lebih">(batas 7, lebih ${nTangan - 7})</span>` : '');
  $('kartu').innerHTML = aku.tangan.map((id) => htmlKartu(id, { kecil: true })).join('') || '<span class="kosong">Tanganmu kosong.</span>';
  aturTepi();
}

/** Tepi baris kartu tangan dipudarkan di sisi yang masih menyimpan kartu, tanda bahwa baris bisa digeser. */
function aturTepi(): void {
  const k = document.getElementById('kartu');
  if (!k) return;
  k.classList.toggle('kiri', k.scrollLeft > 2);
  k.classList.toggle('kanan', k.scrollWidth - k.clientWidth - k.scrollLeft > 2);
}

// ---------- Lembar keterangan ----------

function alasanTidakBisa(id: string): string {
  const v = S.v;
  if (v.fase === 'selesai') return 'Permainan sudah selesai.';
  if (S.ruang?.kursi[S.ruang.kursiSaya]?.diganti) return 'Kursimu sedang dimainkan bot.';
  if (v.giliran !== v.kursi) return 'Tunggu giliranmu.';
  if (v.tanya || v.aksi || v.pk) return 'Tunggu aksi yang sedang berjalan selesai.';
  if (v.fase === 'buang') return 'Buang dulu kartu sampai tersisa 7.';
  if (v.fase === 'lunasi')
    return kartu(id).jenis === 'aksi' && kartu(id).nama === 'Inflasi'
      ? 'Inflasi tidak bisa dipakai menebus Surat Utang. Tebus dulu dengan kartu lain.'
      : 'Tebus dulu Surat Utangmu.';
  if (v.diletakkan >= 3) return 'Kamu sudah meletakkan 3 kartu.';
  // Alasan khusus per kartu (Revisi 2 nomor 15).
  return alasanKartu(v, id);
}

function lihatKartu(id: string): void {
  const c = kartu(id);
  let isi = `<div class="besar">${htmlKartu(id)}</div>`;
  if (namaDiKartu(c) !== c.nama) isi += `<p style="text-align:center"><b>${esc(c.nama)}</b></p>`;
  if (c.jenis === 'properti') isi += `<p class="sub">${esc(c.kota)}. Sewa kelompok ${namaWarna(c.warna)}, dalam Kong:</p>${tangga(c.warna)}`;
  // Pilihan hanya untuk kartu di tangan sendiri; kartu di buangan atau meja hanya dilihat.
  if (saya().tangan.includes(id)) {
    const p = pilihanKartu(S.v, S.sah, id);
    isi += p.length ? tombol(p) : `<p class="sub">${esc(alasanTidakBisa(id))}</p>`;
    // Kartu aksi atau sewa yang hanya bisa disimpan di bank: sebutkan kenapa efeknya belum bisa dipakai.
    if (p.length && p.every((x) => x.langkah.jenis === 'bank') && (c.jenis === 'aksi' || c.jenis === 'sewa'))
      isi += `<p class="sub" id="alasan">${esc(alasanTidakBisa(id))}</p>`;
  }
  buka(isi);
}

function htmlRiwayat(log: string[]): string {
  return log.length
    ? `<ol class="riwayat" reversed>${[...log].reverse().map((x) => `<li${barisGiliran(x) ? ' class="gil"' : ''}>${teksCatat(S.v, x)}</li>`).join('')}</ol>`
    : '<p class="sub">Belum ada langkah.</p>';
}

function lihatRiwayat(): void {
  buka(`<h2>Riwayat langkah</h2>${htmlRiwayat(S.v.log)}`);
  // Pesan meja hanya memuat catatan terakhir; catatan lengkap diminta ke server.
  S.sumber?.mintaCatatan?.((log) => {
    if ($('lembar').querySelector('.riwayat')) buka(`<h2>Riwayat langkah</h2>${htmlRiwayat(log)}`);
  });
}

/** Isi tumpukan buangan, terbuka untuk semua pemain. Paling atas ditampilkan pertama. */
function lihatBuangan(): void {
  const b = S.v.buangan;
  const isi = b.length
    ? `<p class="sub">Paling atas di depan. Ketuk kartu untuk melihat keterangannya.</p><div class="deret">${[...b].reverse().map((id) => htmlKartu(id, { kecil: true })).join('')}</div>`
    : '<p class="sub">Buangan masih kosong.</p>';
  buka(`<h2>Buangan <small>${b.length} kartu</small></h2>${isi}`);
}

function lihatLawan(i: number): void {
  const v = S.v;
  const p = v.pemain[i];
  const r = S.ruang;
  const k = r?.kursi[i];
  const nama = p.meja.flatMap((g) => g.kartu).map((id) => kartu(id).nama);
  let ket = k?.jenis === 'manusia' ? (k.diganti ? 'Sekarang dimainkan bot' : k.terhubung ? 'Pemain' : 'Terputus') : 'Dimainkan komputer';
  if (p.penjara) ket += `. Di penjara, ${p.penjara} giliran lagi`;
  // Pembuat ruang bisa mengganti pemain yang diam dengan bot sementara (8).
  const ganti = r && r.pembuat === r.kursiSaya && k?.jenis === 'manusia' && !k.diganti && v.fase !== 'selesai'
    ? `<button class="t" data-gantibot="${i}">Ganti dengan bot</button>` : '';
  buka(`<h2>${esc(p.nama)} <small>${p.jumlahTangan} kartu di tangan</small></h2>
<p class="sub">${esc(ket)}.</p>
${htmlSets(p.meja, false)}${nama.length ? `<p class="sub">${esc(nama.join(', '))}</p>` : ''}
<h2>Bank <small>${jumlah(p.bank)} Kong</small></h2><div class="uang">${koin(p.bank)}</div>${ganti}`);
}

function lihatKelompok(idg: number): void {
  const g = saya().meja.find((x) => x.id === idg);
  if (!g) return;
  buka(`<h2>${namaWarna(g.warna)} <small>Sewa sekarang ${sewaKelompok(g)} Kong</small></h2>
<div class="deret">${g.kartu.map((id) => htmlKartu(id, { warnaMeja: g.warna })).join('')}${g.renovasi ? htmlKartu(g.renovasi) : ''}</div>
${g.renovasi ? '<p class="sub">Ada Renovasi, sewa naik 5 Kong.</p>' : ''}${tangga(g.warna)}
<p class="sub">Ketuk kartu untuk melihat keterangannya.</p>`);
}

function lihatSurat(s: number): void {
  const v = S.v;
  const pegang = v.surat.filter((u) => u.pemilik === s && u.pemegang !== null);
  const ket = s === v.kursi
    ? 'Di giliranmu berikutnya, tebus tiap surat dengan satu kartu apa pun dari tanganmu.'
    : `${esc(v.pemain[s].nama)} menebusnya di gilirannya dengan satu kartu dari tangannya.`;
  buka(`<div class="besar suratbesar">${suratSvg(v.pemain[s].nama, WARNA_PEMAIN[s])}</div><p>${ket}</p><p class="sub">${pegang.length} surat beredar.</p>`);
}

function bukaAturan(): void {
  buka(htmlAturan(S.v?.opsi ?? null), false);
  S.lembarWajib = false;
}

// ---------- Ketukan ----------

/** Pemain menutup jendela (Tutup, latar, Escape). */
function tutupSendiri(): void {
  const terbuka = document.getElementById('tirai')?.classList.contains('b');
  tutup();
  if (terbuka && !document.getElementById('tirai')?.classList.contains('b')) mulaiJeda(false);
}

/** Gambar ulang lembar yang sedang terbuka karena pilihan berubah; posisi gulir dipertahankan. */
function gambarUlang(f: () => void): void {
  const l = $('lembar');
  const y = l.scrollTop;
  f();
  l.scrollTop = y;
}

function ketuk(e: Event): void {
  if (!S.sumber) return;
  const el = e.target as HTMLElement;
  if (Date.now() < jeda.sampai && (jeda.semua || !el.closest('#lembar, #kotak'))) return;
  if (el.id === 'tirai') return tutupSendiri();
  const b = el.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.tutup !== undefined) return tutupSendiri();
  if (d.kecilkan !== undefined) return kecilkan();
  if (b.id === 'pulih') return besarkan();
  if (b.id === 'aturan') return bukaAturan();
  if (b.id === 'jalan') return lihatRiwayat();
  if (b.id === 'buangan') return lihatBuangan();
  if (b.id === 'ambilKembali') return S.sumber.ambilKembali?.();
  if (b.id === 'okKotak') return tutupKotak(true);
  if (d.gantibot !== undefined) {
    tutup(true);
    return S.sumber.gantiBot?.(+d.gantibot);
  }
  if (d.o !== undefined) return kirim(S.pilihanAktif[+d.o].langkah);
  // Memilih di jendela yang sama: lembar digambar ulang tanpa melompat ke atas.
  if (d.buang) {
    if (S.dipilih.has(d.buang)) S.dipilih.delete(d.buang);
    else if (S.dipilih.size < saya().tangan.length - 7) S.dipilih.add(d.buang);
    return gambarUlang(lembarBuang);
  }
  if (d.aset) {
    if (S.dipilih.has(d.aset)) S.dipilih.delete(d.aset);
    else S.dipilih.add(d.aset);
    return gambarUlang(() => lembarBayar(kepalaTanya()));
  }
  if (d.prop) {
    S.pilihProp = S.pilihProp === d.prop ? null : d.prop;
    return gambarUlang(() => lembarPilih(kepalaTanya()));
  }
  if (d.bank) {
    S.pilihBank = S.pilihBank === d.bank ? null : d.bank;
    return gambarUlang(() => lembarPilih(kepalaTanya()));
  }
  if (d.simpan) {
    S.simpan = d.simpan;
    return gambarUlang(() => lembarBagi(kepalaTanya()));
  }
  if (d.kartu) return lihatKartu(d.kartu);
  if (d.l !== undefined) return lihatLawan(+d.l);
  if (d.g !== undefined) return lihatKelompok(+d.g);
  if (d.surat !== undefined) return lihatSurat(+d.surat);
  switch (b.id) {
    case 'selesai':
      return kirim({ jenis: 'selesai' });
    case 'bayar':
      return kirim({ jenis: 'bayar', kartu: [...S.dipilih] });
    case 'ambil':
      return kirim({ jenis: 'pilih', properti: S.pilihProp, bank: S.pilihBank });
    case 'bagikan': {
      const ke = tujuanBagi();
      if (!S.simpan) return pesan('Pilih satu yang kamu simpan.');
      return ke ? kirim({ jenis: 'bagi', simpan: S.simpan, ke }) : pesan('Pilih penerima untuk setiap kartu.');
    }
    case 'buang':
      return kirim({ jenis: 'buang', kartu: [...S.dipilih] });
    case 'hasil':
      S.kunciWajib = '';
      return aturLembarWajib();
    case 'lihatMeja':
      return tutup(true);
  }
}

addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S.sumber) tutupSendiri();
});

document.fonts?.ready.then(() => document.getElementById('lembar') && rapikanKartu(document.getElementById('lembar')!));
