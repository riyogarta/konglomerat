// Sumber data meja untuk layar (tahap 4). Layar hanya menerima pandangan kursinya sendiri
// dan daftar langkah sah, lalu mengirim satu langkah. Datanya dari server lewat WebSocket
// (sumber-server.ts); tes memakai sumber buatan dengan keadaan yang disusun sendiri.

import type { Langkah } from '../aturan/langkah.js';
import type { Pandangan } from '../bot/pandangan.js';
import type { RuangTampil } from '../server/pesan.js';

export interface Kiriman {
  pandangan: Pandangan;
  sah: Langkah[];
  /** Data ruang dari server (jenis kursi, pembuat ruang). Tidak ada di sumber buatan tes. */
  ruang?: RuangTampil;
  /** Saat (jam peramban, milidetik) server akan memilihkan langkah, null kalau tidak dibatasi. */
  tenggat?: number | null;
  /** Nomor baris pertama pandangan.log di catatan lengkap. */
  logAwal?: number;
  /** Saat (jam peramban) kotak pemberitahuan di-OK otomatis. Tanpa ini layar menghitung 20 detik sendiri. */
  tenggatKotak?: number | null;
}

/** Sumber data meja. */
export interface SumberMeja {
  readonly kursi: number;
  /**
   * Kirim satu langkah. Sumber server selalu menjawab ok kalau pesannya terkirim;
   * penolakan dari server datang belakangan (tampilkanTolak di web/meja.ts).
   */
  kirim(l: Langkah): { ok: true } | { ok: false; alasan: string };
  dengar(fn: (k: Kiriman) => void): void;
  /** Pembuat ruang mengganti pemain yang diam dengan bot sementara. */
  gantiBot?(kursi: number): void;
  /** Minta kendali kursi sendiri kembali dari bot sementara. */
  ambilKembali?(): void;
  /** Minta catatan permainan lengkap. */
  mintaCatatan?(fn: (log: string[]) => void): void;
  /** Tombol OK di kotak pemberitahuan. nomor = nomor kotak terakhir yang terlihat. */
  ok?(nomor: number): void;
}
