// Sumber meja dari server (tahap 4): menerima pesan 'meja' lewat Klien dan mengirim 'langkah'
// dengan versi meja yang dilihat pemain. Penolakan dan kabar ditampilkan lewat Klien.
// Juga alamat WebSocket dari alamat halaman (ws:// atau wss:// sesuai protokolnya).

import type { Langkah } from '../aturan/langkah.js';
import { PUTUS, type Klien } from './klien.js';
import type { Kiriman, SumberMeja } from './sumber.js';

/** Alamat /ws dari alamat halaman. https menjadi wss (Cloudflare Tunnel), http menjadi ws. */
export function alamatWs(lokasi: { protocol: string; host: string }): string {
  return `${lokasi.protocol === 'https:' ? 'wss:' : 'ws:'}//${lokasi.host}/ws`;
}

export class SumberServer implements SumberMeja {
  /** Hanya satu layar meja yang mendengar; meja yang dipasang ulang menggantikan yang lama. */
  private pendengar: ((k: Kiriman) => void) | null = null;

  constructor(private klien: Klien) {}

  get kursi(): number {
    return this.klien.kursi;
  }

  /** Dipanggil pemasang setiap pesan 'meja' baru datang. */
  kabari(k: Kiriman): void {
    this.pendengar?.(k);
  }

  dengar(fn: (k: Kiriman) => void): void {
    this.pendengar = fn;
    if (this.klien.meja) fn(this.klien.meja);
  }

  kirim(l: Langkah): { ok: true } | { ok: false; alasan: string } {
    return this.klien.langkah(l) ? { ok: true } : { ok: false, alasan: PUTUS };
  }

  gantiBot(kursi: number): void {
    this.klien.kirim({ t: 'gantiBot', kursi });
  }

  ambilKembali(): void {
    this.klien.kirim({ t: 'ambilKembali' });
  }

  ok(nomor: number): void {
    this.klien.kirim({ t: 'ok', nomor });
  }

  mintaCatatan(fn: (log: string[]) => void): void {
    this.klien.mintaCatatan(fn);
  }
}
