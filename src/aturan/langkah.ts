// Bentuk semua langkah yang bisa dikirim pemain ke server.

import type { Warna } from './warna.js';
import type { JenisTangan, Keadaan } from './keadaan.js';

/** Pilihan tambahan saat memainkan kartu aksi atau sewa. */
export interface ParamAksi {
  sasaran?: number;
  warna?: Warna;
  kelompok?: number;
  jenisTangan?: JenisTangan;
}

export type Langkah =
  // Giliran sendiri
  | { jenis: 'bank'; kartu: string }
  | { jenis: 'properti'; kartu: string; warna: Warna }
  | ({ jenis: 'main'; kartu: string } & ParamAksi)
  | { jenis: 'renovasi'; kartu: string; kelompok: number }
  | { jenis: 'gantiWarna'; kartu: string; warna: Warna }
  | { jenis: 'lunasi'; kartu: string; penerima: number }
  | { jenis: 'pk'; kartu: string; nomor: number }
  | { jenis: 'selesai' }
  | { jenis: 'buang'; kartu: string[] }
  // Menjawab pertanyaan
  | { jenis: 'tidak'; kartu: string }
  | { jenis: 'balasPK'; kartu: string }
  | { jenis: 'lewat' }
  | { jenis: 'pilih'; properti: string | null; bank: string | null }
  | { jenis: 'bayar'; kartu: string[] }
  | { jenis: 'bagi'; simpan: string; ke: Record<string, number>; renovasi?: Record<string, string> }
  | { jenis: 'beri'; kartu: string }
  | ({ jenis: 'terima'; cara: 'bank' | 'properti' | 'main' } & ParamAksi);

export type Hasil = { ok: true; keadaan: Keadaan } | { ok: false; alasan: string };

/** Penolakan langkah. Hanya dipakai di dalam modul aturan, tidak pernah masuk keadaan. */
export class Tolak extends Error {}

export function tolak(alasan: string): never {
  throw new Tolak(alasan);
}
