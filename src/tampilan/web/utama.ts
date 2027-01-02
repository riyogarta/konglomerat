/// <reference lib="dom" />
// Titik masuk halaman (tahap 4). Semua permainan lewat ruang di server (keputusan pemilik gim
// 1 Januari 2027): layar depan, ruang tunggu, meja, dan layar pemenang, semuanya dari pesan server.
// Sambungan WebSocket ke /ws dengan sambung ulang otomatis ada di ../klien.ts.

// Huruf disimpan di proyek (paket @fontsource, OFL), tidak dimuat dari luar.
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/nunito-sans/latin-600.css';
import '@fontsource/nunito-sans/latin-700.css';
import '@fontsource/nunito-sans/latin-800.css';
import './gaya.css';
import './layar.css';
import { Klien, PUTUS, type Layar } from '../klien.js';
import { alamatWs, SumberServer } from '../sumber-server.js';
import { gudangMemori, type Gudang } from '../token.js';
import { htmlDepan, perbaruiDepan, rapikanKodeKetik, SIMPAN_NAMA } from './depan.js';
import { htmlTanyaTendang, htmlTunggu } from './tunggu.js';
import { htmlPemenang } from './pemenang.js';
import { htmlAturan } from './meja-html.js';
import { lepasMeja, pasangSumber, pesan, tampilkanTolak } from './meja.js';

const app = document.getElementById('app')!;
const $ = (id: string) => document.getElementById(id);

function gudang(nama: 'localStorage' | 'sessionStorage'): Gudang {
  try {
    const g = window[nama];
    g.getItem('x');
    return g;
  } catch {
    return gudangMemori();
  }
}
const simpanan = gudang('localStorage');

const klien = new Klien({
  sambung(h) {
    const ws = new WebSocket(alamatWs(location));
    ws.onopen = () => h.buka();
    ws.onmessage = (e) => h.pesan(String(e.data));
    ws.onclose = () => h.tutup();
    return { kirim: (t) => ws.send(t), tutup: () => ws.close() };
  },
  gudang: simpanan,
  sesi: gudang('sessionStorage'),
  jam: () => Date.now(),
  tunda(fn, ms) {
    const t = window.setTimeout(fn, ms);
    return () => clearTimeout(t);
  },
});
const sumber = new SumberServer(klien);

/** Layar yang sedang digambar, supaya tidak digambar ulang dari nol setiap ada pesan. */
let digambar: Layar | null = null;
/** Layar pemenang sedang diganti meja terakhir (tombol Lihat meja). */
let lihatMejaAkhir = false;
let rondeTerlihat = -1;
/** Ruang tunggu: pertanyaan "Keluarkan ...?" sedang terbuka untuk kursi ini. */
let tanyaKursi = -1;

function tandaKoneksi(): void {
  let el = $('koneksi');
  if (!el) {
    el = document.createElement('div');
    el.id = 'koneksi';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = PUTUS;
  el.hidden = !klien.putus;
}

function gambar(): void {
  tandaKoneksi();
  const layar = klien.layar;
  const r = klien.ruang;
  if (r && r.ronde !== rondeTerlihat) {
    rondeTerlihat = r.ronde;
    lihatMejaAkhir = false;
  }
  if (layar !== 'main' && !(layar === 'selesai' && lihatMejaAkhir) && digambar === 'main') lepasMeja();
  switch (layar) {
    case 'depan':
      tanyaKursi = -1;
      if (digambar === 'depan') perbaruiDepan(klien.balik, klien.salah);
      else app.innerHTML = htmlDepan(simpanan.getItem(SIMPAN_NAMA) ?? '', klien.balik, klien.salah) + tirai();
      break;
    case 'tunggu':
      if (r) {
        app.innerHTML = htmlTunggu(r) + tirai();
        // Ruang tunggu digambar ulang setiap ada pesan: pertanyaan yang masih terbuka dipasang lagi.
        if (tanyaKursi >= 0) tanyaTendang(tanyaKursi);
      }
      break;
    case 'main':
      tanyaKursi = -1;
      if (digambar !== 'main') pasangSumber(sumber);
      break;
    case 'selesai':
      tanyaKursi = -1;
      if (lihatMejaAkhir) {
        if (digambar !== 'main') pasangSumber(sumber);
        tombolKembaliHasil();
        digambar = 'main';
        return;
      }
      if (r && klien.meja) app.innerHTML = htmlPemenang(r, klien.meja.pandangan) + tirai();
      break;
  }
  digambar = layar;
}

const tirai = () => '<div id="tirai"><div id="lembar" role="dialog" aria-modal="true"></div></div>';

/** Saat melihat meja terakhir dari layar pemenang: tombol untuk kembali ke hasil. */
function tombolKembaliHasil(): void {
  if (!$('keHasil')) app.insertAdjacentHTML('beforeend', '<button id="keHasil">Kembali ke hasil</button>');
}

function bukaAturan(): void {
  const l = $('lembar');
  if (!l) return;
  l.innerHTML = htmlAturan(klien.ruang ? klien.ruang.opsi : null) + '<button class="t" data-tutup>Tutup</button>';
  $('tirai')!.classList.add('b');
  l.scrollTop = 0;
}

function tutupLembar(): void {
  tanyaKursi = -1;
  $('tirai')?.classList.remove('b');
}

/** Pertanyaan sebelum pembuat ruang mengeluarkan pemain. Hilang sendiri kalau pemainnya sudah pergi. */
function tanyaTendang(kursi: number): void {
  const k = klien.ruang?.kursi[kursi];
  const l = $('lembar');
  if (!k || k.jenis !== 'manusia' || !l) return tutupLembar();
  tanyaKursi = kursi;
  l.innerHTML = htmlTanyaTendang(k.nama, kursi);
  $('tirai')!.classList.add('b');
}

klien.saatUbah = gambar;
klien.saatMeja = (k) => {
  if (klien.layar === 'main' || lihatMejaAkhir) sumber.kabari(k);
};
klien.saatKabar = pesan;
klien.saatTolak = (alasan) => {
  if (klien.layar === 'main') tampilkanTolak(alasan);
  else pesan(alasan);
};

function namaDiisi(): string {
  const n = ($('nama') as HTMLInputElement | null)?.value.trim() ?? '';
  try {
    if (n) simpanan.setItem(SIMPAN_NAMA, n);
  } catch {
    // Peramban menolak menyimpan: nama diketik lagi lain kali.
  }
  return n;
}

// Ketukan di layar selain meja. Meja punya penanganan sendiri (meja.ts).
app.addEventListener('click', (e) => {
  const el = e.target as HTMLElement;
  if (el.id === 'tirai' && digambar !== 'main') return tutupLembar();
  const b = el.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (digambar === 'main') {
    if (b.id === 'keHasil') {
      lihatMejaAkhir = false;
      gambar();
    }
    return;
  }
  if (d.tutup !== undefined) return tutupLembar();
  if (b.id === 'aturan') return bukaAturan();
  if (d.isibot !== undefined) return void klien.kirim({ t: 'isiBot', kursi: +d.isibot });
  if (d.kosongkan !== undefined) return void klien.kirim({ t: 'kosongkan', kursi: +d.kosongkan });
  if (d.tendang !== undefined) return tanyaTendang(+d.tendang);
  if (d.tendangya !== undefined) {
    tutupLembar();
    return void klien.kirim({ t: 'tendang', kursi: +d.tendangya });
  }
  if (d.jumlah !== undefined) return void klien.kirim({ t: 'jumlahKursi', jumlah: +d.jumlah });
  if (d.waktu !== undefined) return void klien.kirim({ t: 'waktu', arah: d.waktu === '1' ? 1 : -1 });
  const r = klien.ruang;
  switch (b.id) {
    case 'buat':
      return klien.buat(namaDiisi());
    case 'kembali':
      return klien.kembali(d.kode ?? '');
    case 'op-tambahan':
      return void klien.kirim({ t: 'opsi', nama: 'kartuTambahan', nilai: !r?.opsi.kartuTambahan });
    case 'op-warna':
      return void klien.kirim({ t: 'opsi', nama: 'bebasGantiWarna', nilai: !r?.opsi.bebasGantiWarna });
    case 'op-bank':
      return void klien.kirim({ t: 'opsi', nama: 'menangBank', nilai: !r?.opsi.menangBank });
    case 'siap':
      return void klien.kirim({ t: 'siap', siap: !r?.kursi[r.kursiSaya]?.siap });
    case 'mulai':
      return void klien.kirim({ t: 'mulai' });
    case 'salin': {
      const kode = r?.kode ?? '';
      (navigator.clipboard?.writeText(kode) ?? Promise.reject()).then(
        () => pesan('Kode disalin. Kirim ke temanmu.'),
        () => pesan(`Kodenya ${kode}. Salin manual ya.`),
      );
      return;
    }
    case 'ronde':
      return void klien.kirim({ t: 'rondeBaru' });
    case 'ruangTunggu':
      return void klien.kirim({ t: 'ruangTunggu' });
    case 'lihatMejaAkhir':
      lihatMejaAkhir = true;
      return gambar();
    case 'keluar':
      if (confirm('Keluar dari ruang? Kursimu tidak bisa diambil kembali.')) klien.kirim({ t: 'keluar' });
      return;
  }
});

app.addEventListener('submit', (e) => {
  e.preventDefault();
  const kode = ($('kodeMasuk') as HTMLInputElement | null)?.value ?? '';
  klien.gabung(rapikanKodeKetik(kode), namaDiisi());
});

app.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === 'kodeMasuk') el.value = rapikanKodeKetik(el.value);
  if ((el.id === 'kodeMasuk' || el.id === 'nama') && klien.salah) {
    klien.salah = '';
    perbaruiDepan(klien.balik, '');
  }
});

addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && digambar !== 'main') tutupLembar();
});

gambar();
klien.mulai();
