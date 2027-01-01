// Menjalankan pilihan server saat Batas Waktu atau 15 detik PK habis (8, 7.13).
// Murni: jam diberikan pemanggil. Dipanggil berulang sampai tidak ada lagi yang dijalankan.

import { terapkan } from '../aturan/terapkan.js';
import { akhiriGiliranPaksa } from '../aturan/giliran.js';
import { kursiDitanya } from '../aturan/keadaan.js';
import type { Kabar, Ruang } from './ruang.js';
import { berhenti, pasangKeadaan } from './permainan.js';
import { ditahanKotak, ditanyaLain, pilihanWaktuHabis } from './waktu.js';

/** Satu pilihan server untuk jam yang sudah habis. jalan = true kalau keadaan berubah. */
export function cekTenggat(r: Ruang, jam: number): { jalan: boolean; kabar: Kabar[] } {
  const k = r.keadaan;
  const w = r.waktu;
  if (r.tahap !== 'main' || !k || k.fase === 'selesai' || berhenti(r)) return { jalan: false, kabar: [] };
  const lain = ditanyaLain(k);

  // Pemain lain yang sedang ditanya kehabisan waktu.
  if (lain.length && w.tenggatJawab !== null && jam >= w.tenggatJawab) {
    const s = lain[0];
    return jalankan(r, s, jam, `Waktu ${r.kursi[s].nama} habis, server memilihkan.`);
  }

  // Waktu giliran habis: mulai saat ini semua pilihan pemain giliran dipilihkan server.
  if (!lain.length && w.tenggatGiliran !== null && jam >= w.tenggatGiliran) {
    w.habis = true;
    w.tenggatGiliran = null;
    w.sisaGiliran = 0;
  }
  // Pemain giliran yang kotak pemberitahuannya masih terbuka tidak dipilihkan dulu (kotak.ts).
  if (w.habis && w.giliranKe === k.nomorGiliran && !lain.length && !ditahanKotak(k)) {
    const s = k.giliran;
    const ditunggu = k.tanya ? kursiDitanya(k).includes(s) : !k.aksi && !k.pk;
    if (ditunggu) return jalankan(r, s, jam, null);
  }
  return { jalan: false, kabar: [] };
}

function jalankan(r: Ruang, s: number, jam: number, teks: string | null): { jalan: boolean; kabar: Kabar[] } {
  const k = r.keadaan!;
  const pilih = pilihanWaktuHabis(k, s);
  if (pilih === null) return { jalan: false, kabar: [] };
  let baru;
  if (pilih === 'akhiri') baru = akhiriGiliranPaksa(k);
  else {
    const h = terapkan(k, s, pilih);
    if (!h.ok) throw new Error(`Pilihan server ditolak: ${h.alasan}`);
    baru = h.keadaan;
  }
  const kabar: Kabar[] = teks ? [{ untuk: null, teks }] : [];
  if (pilih === 'akhiri') kabar.push({ untuk: null, teks: `Waktu ${r.kursi[s].nama} habis, giliran selesai.` });
  kabar.push(...pasangKeadaan(r, baru, jam));
  return { jalan: true, kabar };
}
