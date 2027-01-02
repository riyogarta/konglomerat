// Permainan di dalam ruang (kartu-dan-aturan.md 7.2 dan 8): mulai, langkah pemain, bot,
// putus koneksi, bot sementara, ambil kembali kursi, berhenti sementara, dan Ronde Baru.
// Murni: jam (milidetik) dan jeda bot diberikan pemanggil.

import { permainanBaru } from '../aturan/mulai.js';
import { kursiAktif, langkahSah } from '../aturan/sah.js';
import { terapkan } from '../aturan/terapkan.js';
import { kursiDitanya, type Keadaan } from '../aturan/keadaan.js';
import type { Langkah } from '../aturan/langkah.js';
import { pandangan } from '../bot/pandangan.js';
import { pilihLangkah } from '../bot/otak.js';
import {
  adaManusiaTerhubung, aturPembuat, berhasil, dimainkanBot, gagal, kursiBot, undi, waktuAwal,
  type HasilRuang, type Kabar, type Ruang,
} from './ruang.js';
import { geserWaktu, perbaruiWaktu } from './waktu.js';
import { aturKotak, kotakTerbuka, TEKS_TAHAN } from './kotak.js';

/** Mulai permainan baru di ruang ini. Pemenang sebelumnya jalan pertama, kalau masih ada (7.2). */
export function mulaiPermainan(r: Ruang, jam: number): void {
  const nama = r.kursi.map((k) => k.nama);
  const lalu = r.pemenangLalu === null ? -1 : r.kursi.findIndex((k) => k.urutan === r.pemenangLalu);
  const pertama = lalu >= 0 ? lalu : undi(r, nama.length);
  const benih = undi(r, 0x100000000);
  r.keadaan = permainanBaru(nama, { kartuTambahan: r.opsi.kartuTambahan, bebasGantiWarna: r.opsi.bebasGantiWarna, menangBank: !!r.opsi.menangBank }, benih, pertama);
  r.tahap = 'main';
  r.ronde++;
  r.versi++;
  r.waktu = waktuAwal();
  for (const k of r.kursi) {
    k.ingat = {};
    k.siapRonde = false;
    k.mintaKembali = false;
    k.botGiliran = -1;
    k.putusSejak = null;
    // Pemain yang tidak tersambung saat permainan dimulai langsung dimainkan bot sementara.
    k.diganti = k.jenis === 'manusia' && !k.terhubung;
  }
  perbaruiWaktu(r, jam);
}

/** Kursi ini sedang menunggu kendali kembali, tapi bot sudah melangkah di gilirannya yang belum selesai. */
function tungguGiliranBot(r: Ruang, i: number): boolean {
  const k = r.keadaan;
  return !!k && k.fase !== 'selesai' && k.giliran === i && r.kursi[i].botGiliran === k.nomorGiliran;
}

/** Kembalikan kendali ke pemain yang sudah minta, kalau giliran bot untuknya sudah selesai (8). */
export function cekKembali(r: Ruang): Kabar[] {
  const kabar: Kabar[] = [];
  r.kursi.forEach((c, i) => {
    if (c.jenis !== 'manusia' || !c.diganti || !c.mintaKembali || !c.terhubung) return;
    if (r.tahap === 'main' && tungguGiliranBot(r, i)) return;
    c.diganti = false;
    c.mintaKembali = false;
    c.botGiliran = -1;
    kabar.push({ untuk: null, teks: `${c.nama} memegang kursinya lagi.` });
  });
  return kabar;
}

/** Ganti keadaan permainan sesudah satu langkah sah. */
export function pasangKeadaan(r: Ruang, k: Keadaan, jam: number): Kabar[] {
  r.keadaan = k;
  r.versi++;
  const kabar: Kabar[] = [];
  if (k.fase === 'selesai') {
    r.tahap = 'selesai';
    r.pemenangLalu = k.pemenang === null ? null : r.kursi[k.pemenang].urutan;
    for (const c of r.kursi) {
      c.siapRonde = false;
      // Bot sementara berhenti begitu permainan selesai. Di layar pemenang tidak ada yang
      // mewakili pemain manusia: hanya pemain itu sendiri yang bisa menekan Ronde Baru
      // (keputusan pemilik gim 2 Januari 2027).
      if (c.jenis === 'manusia') {
        c.diganti = false;
        c.mintaKembali = false;
        c.botGiliran = -1;
        // Pemain yang sedang terputus mulai dihitung tenggangnya dari saat permainan selesai.
        c.putusSejak = c.terhubung ? null : jam;
      }
    }
    if (k.pemenang !== null) kabar.push({ untuk: null, teks: `${r.kursi[k.pemenang].nama} menang!` });
  }
  perbaruiWaktu(r, jam);
  kabar.push(...cekKembali(r));
  aturKotak(r, jam);
  return kabar;
}

/** Langkah dari pemain manusia. Selalu diperiksa dengan terapkan(). */
export function langkahPemain(r: Ruang, s: number, l: Langkah, jam: number): HasilRuang {
  if (r.tahap !== 'main' || !r.keadaan) return gagal('Permainan belum berjalan.');
  const c = r.kursi[s];
  if (c?.jenis !== 'manusia') return gagal('Kursi tidak dikenal.');
  if (c.diganti) return gagal('Kursimu sedang dimainkan bot.');
  // Pemain yang kotak pemberitahuannya masih terbuka harus menekan OK dulu. Pemain lain tidak ikut tertahan.
  if (kotakTerbuka(r, s)) return gagal(TEKS_TAHAN);
  if (!l || typeof l !== 'object') return gagal('Langkah tidak dikenal.');
  let h;
  try {
    h = terapkan(r.keadaan, s, l);
  } catch {
    return gagal('Langkah tidak dikenal.');
  }
  if (!h.ok) return gagal(h.alasan);
  return berhasil(...pasangKeadaan(r, h.keadaan, jam));
}

/** Kursi yang sedang ditunggu dan dikendalikan bot, atau null. */
export function botDitunggu(r: Ruang): number | null {
  const k = r.keadaan;
  if (r.tahap !== 'main' || !k || k.fase === 'selesai') return null;
  if (k.tanya) return kursiDitanya(k).find((s) => dimainkanBot(r.kursi[s])) ?? null;
  const s = kursiAktif(k);
  return s !== null && dimainkanBot(r.kursi[s]) ? s : null;
}

/** Permainan berhenti sementara: tidak ada manusia tersambung (8). */
export function berhenti(r: Ruang): boolean {
  return r.tahap === 'main' && r.waktu.berhentiSejak !== null;
}

/** Satu langkah bot, kalau ada bot yang ditunggu dan jedanya sudah lewat. true kalau bot melangkah. */
export function langkahBot(r: Ruang, jam: number, jeda: number): { jalan: boolean; kabar: Kabar[] } {
  const s = botDitunggu(r);
  if (s === null || berhenti(r) || jam < r.botBoleh) return { jalan: false, kabar: [] };
  const k = r.keadaan!;
  const sah = langkahSah(k, s);
  if (!sah.length) return { jalan: false, kabar: [] };
  const c = r.kursi[s];
  const [l, b] = pilihLangkah(pandangan(k, s), sah, r.acak, c.ingat);
  r.acak = b;
  const h = terapkan(k, s, l);
  if (!h.ok) throw new Error(`Langkah bot ditolak: ${h.alasan}`);
  if (c.jenis === 'manusia' && k.giliran === s) c.botGiliran = k.nomorGiliran;
  r.botBoleh = jam + jeda;
  return { jalan: true, kabar: pasangKeadaan(r, h.keadaan, jam) };
}

/** Periksa apakah permainan harus berhenti sementara atau boleh jalan lagi. */
export function aturBerhenti(r: Ruang, jam: number): Kabar[] {
  const ada = adaManusiaTerhubung(r);
  if (!ada && r.waktu.berhentiSejak === null) {
    r.waktu.berhentiSejak = jam;
    return [];
  }
  if (ada && r.waktu.berhentiSejak !== null) {
    geserWaktu(r, jam - r.waktu.berhentiSejak);
    r.waktu.berhentiSejak = null;
    return r.tahap === 'main' ? [{ untuk: null, teks: 'Permainan dilanjutkan.' }] : [];
  }
  return [];
}

/**
 * Lama sambungan boleh putus (keputusan pemilik gim 2 Januari 2027). Selama permainan, sesudahnya
 * kursi dimainkan bot sementara. Di layar pemenang, sesudahnya pemain dianggap keluar.
 */
export const TENGGANG_PUTUS = 90_000;

/**
 * Pemain putus koneksi. Selama permainan berjalan kursinya dimainkan bot sementara (8), dan di
 * layar pemenang ia dianggap keluar, tetapi keduanya baru setelah TENGGANG_PUTUS (lihat cekPutus).
 */
export function putus(r: Ruang, s: number, jam: number): Kabar[] {
  const c = r.kursi[s];
  if (c?.jenis !== 'manusia' || !c.terhubung) return [];
  c.terhubung = false;
  if ((r.tahap === 'main' && !c.diganti) || r.tahap === 'selesai') c.putusSejak = jam;
  aturPembuat(r);
  return aturBerhenti(r, jam);
}

/**
 * Kursi yang putus lebih lama dari tenggang: selama permainan mulai dimainkan bot sementara,
 * di layar pemenang dianggap keluar. Di ruang tunggu tidak ada apa-apa.
 */
export function cekPutus(r: Ruang, jam: number): Kabar[] {
  if (r.tahap === 'selesai') return cekPutusSelesai(r, jam);
  const kabar: Kabar[] = [];
  for (const c of r.kursi) {
    if (c.jenis !== 'manusia' || c.putusSejak == null) continue;
    if (c.terhubung || c.diganti || r.tahap !== 'main') {
      c.putusSejak = null;
      continue;
    }
    if (berhenti(r) || jam < c.putusSejak + TENGGANG_PUTUS) continue;
    c.putusSejak = null;
    c.diganti = true;
    c.mintaKembali = false;
    c.botGiliran = -1;
    kabar.push({ untuk: null, teks: `${c.nama} terputus, sekarang dimainkan bot.` });
  }
  // Kursi yang dimainkan bot tidak ditunggu menekan OK.
  if (kabar.length) aturKotak(r, jam);
  return kabar;
}

/**
 * Layar pemenang: pemain yang terputus lebih dari TENGGANG_PUTUS dianggap keluar, seperti menekan Keluar
 * (keputusan pemilik gim 2 Januari 2027). Hanya kalau masih ada pemain manusia tersambung; ruang yang
 * sepi diurus aturan 5 menit. Kalau semua yang tersisa sudah siap, ronde baru langsung dimulai.
 */
function cekPutusSelesai(r: Ruang, jam: number): Kabar[] {
  const kabar: Kabar[] = [];
  if (!adaManusiaTerhubung(r)) return kabar;
  r.kursi.forEach((c, i) => {
    if (c.jenis !== 'manusia' || c.putusSejak == null) return;
    if (c.terhubung) {
      c.putusSejak = null;
      return;
    }
    if (jam < c.putusSejak + TENGGANG_PUTUS) return;
    r.kursi[i] = { ...kursiBot(r), nama: c.nama, pengganti: true, ingat: c.ingat };
    kabar.push({ untuk: null, teks: `${c.nama} terputus terlalu lama dan dianggap keluar.` });
  });
  if (!kabar.length) return kabar;
  aturPembuat(r);
  kabar.push(...mulaiKalauSiap(r, jam));
  return kabar;
}

/** Saat tenggang putus terdekat berakhir, atau null. */
export function tenggangBerikut(r: Ruang): number | null {
  if (r.tahap === 'selesai' ? !adaManusiaTerhubung(r) : r.tahap !== 'main' || berhenti(r)) return null;
  let t: number | null = null;
  for (const c of r.kursi) {
    if (c.jenis !== 'manusia' || c.putusSejak == null || c.terhubung || c.diganti) continue;
    const x = c.putusSejak + TENGGANG_PUTUS;
    if (t === null || x < t) t = x;
  }
  return t;
}

/**
 * Pemain kembali dengan tokennya. Kendali kembali setelah giliran bot selesai (8).
 * Peran pembuat ruang tidak kembali kepadanya kalau sudah pindah.
 */
export function sambung(r: Ruang, s: number, jam: number): Kabar[] {
  const c = r.kursi[s];
  if (c?.jenis !== 'manusia') return [];
  const kabar: Kabar[] = [];
  // Kembali dalam tenggang: tidak ada yang berubah, tidak perlu diumumkan.
  if (!c.terhubung && c.putusSejak == null) kabar.push({ untuk: null, teks: `${c.nama} kembali.` });
  c.terhubung = true;
  c.putusSejak = null;
  if (c.diganti) {
    if (r.tahap === 'main') c.mintaKembali = true;
    else c.diganti = false;
  }
  aturPembuat(r);
  kabar.push(...aturBerhenti(r, jam));
  kabar.push(...cekKembali(r));
  return kabar;
}

/** Pemain yang kursinya dimainkan bot sementara (karena diam) minta kendali kembali. */
export function ambilKembali(r: Ruang, s: number): HasilRuang {
  const c = r.kursi[s];
  if (c?.jenis !== 'manusia' || !c.diganti) return gagal('Kursimu tidak sedang dimainkan bot.');
  c.mintaKembali = true;
  const kabar = cekKembali(r);
  if (c.diganti) kabar.push({ untuk: s, teks: 'Kursimu diambil lagi setelah giliran bot selesai.' });
  return berhasil(...kabar);
}

/** Pembuat ruang mengganti pemain yang diam dengan bot sementara (8). Hanya selama permainan berjalan. */
export function gantiBot(r: Ruang, s: number, target: number, jam = 0): HasilRuang {
  if (r.pembuat !== s) return gagal('Hanya pembuat ruang yang bisa mengganti pemain.');
  if (r.tahap !== 'main') return gagal('Permainan tidak sedang berjalan.');
  const c = r.kursi[target];
  if (target === s || c?.jenis !== 'manusia') return gagal('Pilih pemain lain.');
  if (c.diganti) return gagal('Pemain itu sudah dimainkan bot.');
  c.diganti = true;
  c.mintaKembali = false;
  c.botGiliran = -1;
  aturKotak(r, jam);
  return berhasil({ untuk: null, teks: `${c.nama} sekarang dimainkan bot.` });
}

/**
 * Kursi ini dianggap siap Ronde Baru: kursi bot, atau pemain manusia yang sudah menekan tombolnya (8).
 * Pemain manusia yang terputus tidak diwakili bot di layar pemenang (keputusan pemilik gim 2 Januari 2027).
 */
export function siapRonde(r: Ruang, i: number): boolean {
  const c = r.kursi[i];
  return c.jenis === 'bot' || (c.jenis === 'manusia' && c.siapRonde);
}

/** Mulai ronde baru kalau semua kursi siap dan masih ada pemain manusia. */
function mulaiKalauSiap(r: Ruang, jam: number): Kabar[] {
  if (!r.kursi.some((k) => k.jenis === 'manusia')) return [];
  if (!r.kursi.every((_, i) => siapRonde(r, i))) return [];
  // Kursi pemain yang keluar diisi bot dengan nama bot sendiri (8).
  // Nomor urutnya tetap, supaya bot pengganti yang menang tetap jalan pertama (7.2).
  for (const k of r.kursi) if (k.jenis === 'bot' && k.pengganti) Object.assign(k, { ...kursiBot(r), urutan: k.urutan });
  mulaiPermainan(r, jam);
  return [{ untuk: null, teks: 'Semua siap, ronde baru dimulai.' }];
}

/** Pemain menekan Ronde Baru. Kalau semua sudah siap, ronde baru langsung dimulai. */
export function rondeBaru(r: Ruang, s: number, jam: number): HasilRuang {
  if (r.tahap !== 'selesai') return gagal('Permainan belum selesai.');
  const c = r.kursi[s];
  if (c?.jenis !== 'manusia') return gagal('Kursi tidak dikenal.');
  const kabar: Kabar[] = [];
  if (!c.siapRonde) {
    c.siapRonde = true;
    kabar.push({ untuk: null, teks: `${c.nama} siap main ronde lagi.` });
  }
  kabar.push(...mulaiKalauSiap(r, jam));
  return berhasil(...kabar);
}
