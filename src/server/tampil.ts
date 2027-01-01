// Data yang boleh dikirim ke satu kursi (kartu-dan-aturan.md 8, CLAUDE.md).
// Hanya pandangan kursinya, langkah sah miliknya, dan data ruang tanpa token.

import { langkahSah } from '../aturan/sah.js';
import { pandangan } from '../bot/pandangan.js';
import { BATAS_LOG, type PesanServer, type RuangTampil } from './pesan.js';
import type { Ruang } from './ruang.js';
import { siapRonde } from './permainan.js';
import { sisaWaktu } from './waktu.js';
import { kotakTerbuka, sisaKotak } from './kotak.js';

export function ruangTampil(r: Ruang, s: number): RuangTampil {
  const lalu = r.pemenangLalu === null ? -1 : r.kursi.findIndex((k) => k.urutan === r.pemenangLalu);
  return {
    kode: r.kode,
    tahap: r.tahap,
    kursi: r.kursi.map((k, i) => ({
      jenis: k.jenis,
      nama: k.nama,
      siap: k.jenis === 'bot' || k.siap,
      siapRonde: r.tahap === 'selesai' ? siapRonde(r, i) : false,
      terhubung: k.jenis === 'bot' || k.terhubung,
      diganti: k.jenis === 'manusia' && k.diganti,
      pembuat: i === r.pembuat,
    })),
    kursiSaya: s,
    pembuat: r.pembuat,
    opsi: { ...r.opsi },
    berhenti: r.tahap === 'main' && r.waktu.berhentiSejak !== null,
    ronde: r.ronde,
    jalanPertama: lalu >= 0 ? lalu : null,
    mintaKembali: r.kursi[s]?.mintaKembali ?? false,
  };
}

/** Pesan 'meja' untuk kursi s, atau null kalau belum ada permainan. */
export function mejaTampil(r: Ruang, s: number, jam: number): Extract<PesanServer, { t: 'meja' }> | null {
  const k = r.keadaan;
  if (!k) return null;
  const c = r.kursi[s];
  const boleh = r.tahap === 'main' && c?.jenis === 'manusia' && !c.diganti;
  const v = pandangan(k, s);
  // Selama kotak kursi ini terbuka, langkahnya ditahan sampai OK.
  const tunggu = kotakTerbuka(r, s);
  const logAwal = Math.max(0, v.log.length - BATAS_LOG);
  v.log = v.log.slice(logAwal);
  return {
    t: 'meja',
    versi: r.versi,
    pandangan: v,
    sah: boleh && !tunggu ? langkahSah(k, s) : [],
    sisaWaktu: boleh ? sisaWaktu(r, s, jam) : null,
    logAwal,
    sisaKotak: sisaKotak(r, s, jam),
  };
}
