// Alat bantu tes tahap 4: klien WebSocket tiruan yang bermain seperti manusia.
// Ia hanya melihat pesan yang diterimanya, lalu memilih langkah dengan pilihLangkah
// dari pandangan dan langkah sah di pesan 'meja'.

import { WebSocket } from 'ws';
import { pilihLangkah, type IngatanBot } from '../src/bot/otak.js';
import type { PesanKlien, PesanServer, RuangTampil } from '../src/server/pesan.js';

export interface OpsiKlien {
  benih: number;
  /** Putus lalu kembali dengan token setelah sekian langkah (sekali saja). */
  putusSetelah?: number;
  /** Periksa setiap pesan yang diterima. Kembalikan teks kesalahan, atau null. */
  periksa?: (p: PesanServer, k: KlienTiruan) => string | null;
}

export class KlienTiruan {
  ws!: WebSocket;
  pesan: PesanServer[] = [];
  ruang: RuangTampil | null = null;
  kode = '';
  token = '';
  kursi = -1;
  langkah = 0;
  /** Penolakan selain "Meja sudah berubah." */
  tolak: string[] = [];
  salah: string[] = [];
  private acak: number;
  private ingat: IngatanBot = {};
  private versiDijawab = -1;
  /** Nomor kotak pemberitahuan terakhir yang sudah di-OK. */
  private okKotak = 0;
  private sudahPutus = false;
  private tunggu: { cek: () => boolean; jadi: () => void }[] = [];

  constructor(private url: string, private o: OpsiKlien) {
    this.acak = o.benih >>> 0;
  }

  buka(): Promise<void> {
    return new Promise((jadi, gagal) => {
      this.ws = new WebSocket(this.url);
      this.ws.on('message', (d) => this.dapat(JSON.parse(d.toString()) as PesanServer));
      this.ws.once('open', () => jadi());
      this.ws.once('error', gagal);
    });
  }

  kirim(p: PesanKlien): void {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(p));
  }

  /** Tunggu sampai syarat terpenuhi (diperiksa setiap ada pesan). */
  sampai(cek: () => boolean, batas = 60_000): Promise<void> {
    if (cek()) return Promise.resolve();
    return new Promise((jadi, gagal) => {
      const t = setTimeout(() => gagal(new Error(`Klien kursi ${this.kursi}: waktu tunggu habis.`)), batas);
      this.tunggu.push({ cek, jadi: () => (clearTimeout(t), jadi()) });
    });
  }

  tutup(): void {
    this.ws.close();
  }

  private dapat(p: PesanServer): void {
    this.pesan.push(p);
    const s = this.o.periksa?.(p, this);
    if (s) this.salah.push(s);
    if (p.t === 'masuk') {
      this.kode = p.kode;
      this.token = p.token;
      this.kursi = p.kursi;
    } else if (p.t === 'ruang') this.ruang = p.ruang;
    else if (p.t === 'tolak' && p.alasan !== 'Meja sudah berubah.') this.tolak.push(p.alasan);
    else if (p.t === 'meja') this.main(p);
    this.tunggu = this.tunggu.filter((w) => (w.cek() ? (w.jadi(), false) : true));
  }

  private main(m: Extract<PesanServer, { t: 'meja' }>): void {
    // Kotak pemberitahuan (harta diambil): langsung tekan OK seperti manusia yang sigap.
    const kotak = (m.pandangan.kotak ?? []).filter((x) => x.kursi === this.kursi && x.nomor > this.okKotak);
    if (kotak.length) {
      this.okKotak = kotak[kotak.length - 1].nomor;
      this.kirim({ t: 'ok', nomor: this.okKotak });
    }
    if (!m.sah.length || m.versi <= this.versiDijawab) return;
    this.versiDijawab = m.versi;
    if (this.o.putusSetelah !== undefined && !this.sudahPutus && this.langkah >= this.o.putusSetelah) {
      this.sudahPutus = true;
      void this.putusLaluKembali();
      return;
    }
    const [l, b] = pilihLangkah(m.pandangan, m.sah, this.acak, this.ingat);
    this.acak = b;
    this.langkah++;
    this.kirim({ t: 'langkah', langkah: l, versi: m.versi });
  }

  private async putusLaluKembali(): Promise<void> {
    this.ws.removeAllListeners('message');
    this.ws.close();
    await new Promise((r) => setTimeout(r, 30));
    this.versiDijawab = -1;
    await this.buka();
    this.kirim({ t: 'kembali', kode: this.kode, token: this.token });
  }
}
