// Menyimpan keadaan ruang di folder data (kartu-dan-aturan.md 10), supaya permainan bisa
// dilanjutkan setelah layanan dimulai ulang. Satu berkas JSON per ruang: data/ruang/KODE.json.
// Penulisan atomik: tulis ke berkas sementara dulu, lalu ganti nama.

import { mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Ruang } from './ruang.js';

/** Versi bentuk berkas. Naikkan kalau bentuk Ruang berubah tidak cocok lagi. */
export const VERSI_BERKAS = 1;

interface Berkas {
  versiBerkas: number;
  /** Jam saat disimpan (milidetik). */
  disimpan: number;
  ruang: Ruang;
}

const folderRuang = (data: string) => join(data, 'ruang');
const namaBerkas = (data: string, kode: string) => join(folderRuang(data), `${kode}.json`);

export function simpanRuang(data: string, r: Ruang, jam: number): void {
  const folder = folderRuang(data);
  mkdirSync(folder, { recursive: true });
  const isi: Berkas = { versiBerkas: VERSI_BERKAS, disimpan: jam, ruang: r };
  const akhir = namaBerkas(data, r.kode);
  const sementara = `${akhir}.${process.pid}.tmp`;
  writeFileSync(sementara, JSON.stringify(isi));
  renameSync(sementara, akhir);
}

export function hapusRuang(data: string, kode: string): void {
  try {
    unlinkSync(namaBerkas(data, kode));
  } catch {
    // Belum pernah disimpan.
  }
}

/**
 * Muat semua ruang yang tersimpan. Berkas yang rusak atau versinya lain dilewati.
 * Sesudah dimuat, belum ada pemain yang tersambung: permainan berhenti sementara sejak
 * saat disimpan, dan dilanjutkan saat pemain semula kembali (8).
 */
export function muatSemua(data: string): { ruang: Ruang; disimpan: number }[] {
  let nama: string[];
  try {
    nama = readdirSync(folderRuang(data));
  } catch {
    return [];
  }
  const hasil: { ruang: Ruang; disimpan: number }[] = [];
  for (const n of nama) {
    if (!/^[A-Z0-9]{4}\.json$/.test(n)) continue;
    try {
      const b = JSON.parse(readFileSync(join(folderRuang(data), n), 'utf8')) as Berkas;
      if (b.versiBerkas !== VERSI_BERKAS || !b.ruang?.kode) continue;
      hasil.push({ ruang: b.ruang, disimpan: b.disimpan });
    } catch {
      // Berkas rusak: dilewati.
    }
  }
  return hasil;
}
