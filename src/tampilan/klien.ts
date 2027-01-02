// Klien permainan di peramban (tahap 4): sambungan ke server di /ws, keadaan layar dari pesan
// server, token kursi, dan sambung ulang otomatis. Tanpa layar dan tanpa WebSocket langsung:
// pembuka sambungan, jam, penunda, dan gudang diberikan dari luar supaya bisa dites.
// Server yang menentukan semuanya; klien hanya mengirim keinginan pemain (CLAUDE.md).

import type { Langkah } from '../aturan/langkah.js';
import { PESAN_DEPAN, type PesanKlien, type PesanServer, type RuangTampil, type Tahap } from '../server/pesan.js';
import type { Kiriman } from './sumber.js';
import { ambilToken, daftarKursi, hapusToken, simpanToken, type Gudang } from './token.js';

/** Penanganan kejadian sambungan. */
export interface PenanganSoket {
  buka(): void;
  pesan(teks: string): void;
  tutup(): void;
}

/** Sambungan yang sudah dibuka: cukup kirim dan tutup. */
export interface SoketKecil {
  kirim(teks: string): void;
  tutup(): void;
}

export interface OpsiKlien {
  /** Membuka sambungan baru ke /ws. */
  sambung(h: PenanganSoket): SoketKecil;
  /** localStorage: token kursi per kode ruang. */
  gudang: Gudang;
  /** sessionStorage: ruang yang sedang dibuka di tab ini, supaya muat ulang halaman langsung kembali. */
  sesi: Gudang;
  jam(): number;
  /** Jalankan fn setelah ms milidetik. Mengembalikan pembatal. */
  tunda(fn: () => void, ms: number): () => void;
}

export type Layar = 'depan' | 'tunggu' | 'main' | 'selesai';

/** Kursi di ruang lain yang masih bisa diambil kembali (jawaban 'periksa'). */
export interface KursiBalik {
  kode: string;
  tahap: Tahap | null;
  dimainkanBot: boolean;
}

export const KUNCI_SESI = 'konglomerat-sesi';
export const PUTUS = 'Koneksi terputus. Menyambung ulang...';

/** Jeda sebelum percobaan sambung ulang ke-n (mulai 0): 0,5 detik, lalu dua kali lipat, paling lama 10 detik. */
export function jedaSambung(n: number): number {
  return Math.min(500 * 2 ** Math.max(0, n), 10_000);
}

export function layarDari(tahap: Tahap): Layar {
  return tahap === 'tunggu' ? 'tunggu' : tahap === 'main' ? 'main' : 'selesai';
}

export class Klien {
  layar: Layar = 'depan';
  /** Sambungan sedang terbuka. */
  terhubung = false;
  /** Sambungan pernah terbuka lalu putus, dan sedang menyambung ulang. Ditampilkan di layar. */
  putus = false;
  kode: string | null = null;
  kursi = -1;
  ruang: RuangTampil | null = null;
  meja: Kiriman | null = null;
  versi = -1;
  /** Kursi yang bisa diambil kembali, terbaru di depan (layar depan). */
  balik: KursiBalik[] = [];
  /** Teks penolakan di layar depan. */
  salah = '';

  /** Dipanggil setiap keadaan berubah. */
  saatUbah: () => void = () => {};
  /** Pesan 'meja' baru. */
  saatMeja: (k: Kiriman) => void = () => {};
  saatKabar: (teks: string) => void = () => {};
  /** Penolakan di luar layar depan. */
  saatTolak: (alasan: string) => void = () => {};

  private soket: SoketKecil | null = null;
  private percobaan = 0;
  private batalTunda: (() => void) | null = null;
  private antrean: PesanKlien[] = [];
  private tungguCatatan: ((log: string[]) => void)[] = [];
  /** Sedang mencoba 'kembali' dengan token; penolakannya berarti kursi tidak ada lagi. */
  private kembaliKe: string | null = null;
  private hasilPeriksa = new Map<string, KursiBalik>();
  private berhenti = false;

  constructor(private o: OpsiKlien) {
    // Muat ulang halaman di tengah permainan: langsung kembali ke ruang yang sama.
    const kode = o.sesi.getItem(KUNCI_SESI);
    if (kode && ambilToken(o.gudang, kode)) this.kode = kode;
  }

  /** Buka sambungan pertama. */
  mulai(): void {
    this.berhenti = false;
    this.buka();
  }

  private buka(): void {
    this.batalTunda = null;
    const s = this.o.sambung({
      buka: () => {
        if (this.soket !== s) return;
        this.terhubung = true;
        this.putus = false;
        this.percobaan = 0;
        if (this.kode) this.kembaliDenganToken(this.kode);
        else this.periksaSemua();
        const a = this.antrean;
        this.antrean = [];
        for (const p of a) this.kirimMentah(p);
        this.saatUbah();
      },
      pesan: (teks) => {
        if (this.soket !== s) return;
        let p: PesanServer;
        try {
          p = JSON.parse(teks) as PesanServer;
        } catch {
          return;
        }
        this.terima(p);
      },
      tutup: () => {
        if (this.soket !== s) return;
        this.soket = null;
        this.terhubung = false;
        this.tungguCatatan = [];
        if (this.berhenti) return;
        this.putus = true;
        this.batalTunda = this.o.tunda(() => this.buka(), jedaSambung(this.percobaan++));
        this.saatUbah();
      },
    });
    this.soket = s;
  }

  /** Tutup sambungan tanpa menyambung ulang (untuk tes). */
  tutup(): void {
    this.berhenti = true;
    this.batalTunda?.();
    this.soket?.tutup();
    this.soket = null;
    this.terhubung = false;
  }

  private kirimMentah(p: PesanKlien): boolean {
    if (!this.soket || !this.terhubung) return false;
    this.soket.kirim(JSON.stringify(p));
    return true;
  }

  /** Kirim pesan. false kalau sambungan sedang putus (pesan tidak terkirim). */
  kirim(p: PesanKlien): boolean {
    return this.kirimMentah(p);
  }

  /** Pesan layar depan menunggu sambungan terbuka kalau belum tersambung. */
  private kirimDepan(p: PesanKlien): void {
    this.salah = '';
    if (!this.kirimMentah(p)) this.antrean.push(p);
  }

  buat(nama: string): void {
    if (!nama.trim()) return this.tolakDepan(PESAN_DEPAN.namaKosong);
    this.kirimDepan({ t: 'buat', nama });
  }

  gabung(kode: string, nama: string): void {
    if (!nama.trim()) return this.tolakDepan(PESAN_DEPAN.namaKosong);
    if (kode.length !== 4) return this.tolakDepan(PESAN_DEPAN.kodeKurang);
    this.kirimDepan({ t: 'gabung', kode, nama });
  }

  /** Tombol Kembali di layar depan. */
  kembali(kode: string): void {
    this.salah = '';
    if (this.terhubung) this.kembaliDenganToken(kode);
    else this.kode = kode;
  }

  private kembaliDenganToken(kode: string): void {
    const token = ambilToken(this.o.gudang, kode);
    if (!token) return this.keDepan('');
    this.kembaliKe = kode;
    this.kirimMentah({ t: 'kembali', kode, token });
  }

  private periksaSemua(): void {
    this.hasilPeriksa.clear();
    this.balik = [];
    for (const x of daftarKursi(this.o.gudang)) this.kirimMentah({ t: 'periksa', kode: x.kode, token: x.token });
  }

  /** Satu langkah permainan, dengan versi meja yang dilihat pemain. */
  langkah(l: Langkah): boolean {
    return this.kirim({ t: 'langkah', langkah: l, versi: this.versi });
  }

  mintaCatatan(fn: (log: string[]) => void): void {
    if (this.kirim({ t: 'catatan' })) this.tungguCatatan.push(fn);
  }

  private tolakDepan(alasan: string): void {
    this.salah = alasan;
    this.saatUbah();
  }

  /** Kembali ke layar depan. Token tetap disimpan kecuali dihapus pemanggil. */
  private keDepan(salah: string): void {
    this.kode = null;
    this.kursi = -1;
    this.ruang = null;
    this.meja = null;
    this.versi = -1;
    this.layar = 'depan';
    this.salah = salah;
    this.kembaliKe = null;
    this.o.sesi.removeItem(KUNCI_SESI);
    this.periksaSemua();
  }

  /** Olah satu pesan dari server. */
  terima(p: PesanServer): void {
    switch (p.t) {
      case 'masuk':
        this.kode = p.kode;
        this.kursi = p.kursi;
        this.kembaliKe = null;
        this.salah = '';
        this.balik = [];
        simpanToken(this.o.gudang, p.kode, p.token, this.o.jam());
        this.o.sesi.setItem(KUNCI_SESI, p.kode);
        break;
      case 'ruang': {
        const lama = this.ruang;
        this.ruang = p.ruang;
        this.kursi = p.ruang.kursiSaya;
        this.layar = layarDari(p.ruang.tahap);
        // Meja ronde lama tidak dipakai lagi di ruang tunggu, ronde baru, atau ruang lain.
        if (p.ruang.tahap === 'tunggu' || lama?.kode !== p.ruang.kode || lama.ronde !== p.ruang.ronde) {
          this.meja = null;
          this.versi = -1;
        }
        break;
      }
      case 'meja':
        this.versi = p.versi;
        this.meja = {
          pandangan: p.pandangan,
          sah: p.sah,
          ruang: this.ruang ?? undefined,
          tenggat: p.sisaWaktu === null ? null : this.o.jam() + p.sisaWaktu,
          logAwal: p.logAwal,
          tenggatKotak: p.sisaKotak === undefined || p.sisaKotak === null ? null : this.o.jam() + p.sisaKotak,
        };
        this.saatMeja(this.meja);
        break;
      case 'kursi':
        if (p.ada) this.hasilPeriksa.set(p.kode, { kode: p.kode, tahap: p.tahap, dimainkanBot: p.dimainkanBot });
        else hapusToken(this.o.gudang, p.kode);
        this.balik = daftarKursi(this.o.gudang).flatMap((x) => this.hasilPeriksa.get(x.kode) ?? []);
        break;
      case 'catatan':
        this.tungguCatatan.shift()?.(p.log);
        return;
      case 'kabar':
        this.saatKabar(p.teks);
        return;
      case 'sudahKeluar':
        if (this.kode) hapusToken(this.o.gudang, this.kode);
        this.keDepan('');
        break;
      case 'dikeluarkan':
        // Dikeluarkan pembuat ruang: kursinya sudah kosong, tokennya tidak berlaku lagi.
        if (this.kode) hapusToken(this.o.gudang, this.kode);
        this.keDepan(PESAN_DEPAN.dikeluarkan);
        break;
      case 'tolak':
        this.tolak(p.alasan);
        break;
    }
    this.saatUbah();
  }

  private tolak(alasan: string): void {
    if (alasan === PESAN_DEPAN.dibukaLain) {
      // Kursi ini dibuka di peramban lain. Jangan merebutnya kembali secara otomatis.
      return this.keDepan(alasan);
    }
    if (this.kembaliKe && (alasan === PESAN_DEPAN.tokenSalah || alasan === PESAN_DEPAN.tidakAda)) {
      hapusToken(this.o.gudang, this.kembaliKe);
      return this.keDepan(alasan);
    }
    if (this.layar === 'depan') {
      this.salah = alasan;
      return;
    }
    this.saatTolak(alasan);
  }
}
