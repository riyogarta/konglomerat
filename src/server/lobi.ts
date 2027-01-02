// Pengelola semua ruang: menerima pesan klien, menjalankan bot dan Batas Waktu, lalu mengirim
// data ke tiap kursi. Tanpa jaringan: sambungan hanya objek dengan kirim(). Jam, token, dan
// benih acak diberikan dari luar, supaya bisa dites. Dipakai server.ts.

import type { PesanKlien, PesanServer } from './pesan.js';
import { PESAN_DEPAN } from './pesan.js';
import {
  aturSepi, buatKode, rapikanKode, rapikanNama, ruangHarusDihapus, ruangSepi, TENGGANG_SEPI, type HasilRuang, type Kabar, type Ruang,
} from './ruang.js';
import { aturJumlahKursi, aturOpsi, aturSiap, aturWaktu, buatRuang, gabung, isiBot, keluar, keRuangTunggu, kosongkan, mulai, tendang } from './tunggu.js';
import {
  ambilKembali, botDitunggu, cekPutus, gantiBot, langkahBot, langkahPemain, putus, rondeBaru, sambung, tenggangBerikut,
} from './permainan.js';
import { cekTenggat } from './tenggat.js';
import { tenggatBerikut } from './waktu.js';
import { cekKotak, okBasi, okKotak } from './kotak.js';
import { geserWaktu } from './waktu.js';
import { mejaTampil, ruangTampil } from './tampil.js';
import { hapusRuang, muatSemua, simpanRuang } from './simpan.js';

export interface Sambungan {
  kirim(p: PesanServer): void;
}

export interface OpsiLobi {
  /** Jam dalam milidetik. */
  jam: () => number;
  /** Pembuat token rahasia. */
  token: () => string;
  /** Benih acak untuk kode ruang dan ruang baru. */
  benih: number;
  /** Jeda antara dua langkah bot (milidetik). */
  jedaBot: number;
  /** Folder data untuk menyimpan ruang, null kalau tidak disimpan. */
  data: string | null;
  /** Batas jumlah ruang, bawaan MAKS_RUANG. */
  maksRuang?: number;
}

/** Paling banyak langkah bot dan waktu habis per ruang dalam satu detak, supaya server tidak macet. */
const MAKS_LANGKAH_DETAK = 400;

/** Paling banyak ruang di server sekaligus (keputusan pemilik gim 2 Januari 2027). */
export const MAKS_RUANG = 50;

interface Duduk {
  kode: string;
  kursi: number;
}

export class Lobi {
  readonly ruang = new Map<string, Ruang>();
  private duduk = new Map<Sambungan, Duduk>();
  private acak: number;

  constructor(private o: OpsiLobi) {
    this.acak = o.benih >>> 0;
    if (o.data) this.muat(o.data);
  }

  private muat(data: string): void {
    for (const { ruang: r, disimpan } of muatSemua(data)) {
      if (ruangHarusDihapus(r)) {
        hapusRuang(data, r.kode);
        continue;
      }
      for (const k of r.kursi) {
        if (k.jenis !== 'manusia') continue;
        k.terhubung = false;
        // Permainan: dimainkan bot sementara. Layar pemenang: tanpa bot, tenggang putus mulai dari sekarang.
        if (r.tahap === 'main') k.diganti = true;
        else if (r.tahap === 'selesai') {
          k.diganti = false;
          k.putusSejak = this.o.jam();
        }
      }
      // Belum ada yang tersambung: berhenti sementara sejak disimpan (8).
      // Kotak pemberitahuan dibuang: semua kursi manusia sekarang dimainkan bot.
      // Data lama (rancangan sebelumnya) menahan semua jam selama gelombang kotak: geser sampai saat disimpan.
      const lama = r.waktu as { tenggatKotak?: number | null; kotakSejak?: number | null };
      if ((lama.tenggatKotak ?? null) !== null) geserWaktu(r, Math.max(0, disimpan - (lama.kotakSejak ?? disimpan)));
      delete lama.tenggatKotak;
      delete lama.kotakSejak;
      r.waktu.jamKotak = {};
      if (r.keadaan) {
        r.keadaan.kotak = [];
        if (r.keadaan.aksi) delete (r.keadaan.aksi as { kotak?: unknown }).kotak;
      }
      if (r.tahap === 'main' && r.waktu.berhentiSejak === null) r.waktu.berhentiSejak = disimpan;
      r.botBoleh = 0;
      // Setelah server hidup lagi, ruang diberi 5 menit penuh sebelum dihapus karena sepi.
      r.sepiSejak = this.o.jam();
      this.ruang.set(r.kode, r);
    }
  }

  /** Sambungan ini sedang duduk di kursi mana, kalau ada. */
  posisi(s: Sambungan): Duduk | null {
    return this.duduk.get(s) ?? null;
  }

  private sambunganKursi(kode: string, kursi: number): Sambungan | null {
    for (const [s, d] of this.duduk) if (d.kode === kode && d.kursi === kursi) return s;
    return null;
  }

  /** Kirim keadaan terbaru ke semua kursi yang tersambung, dan kabar ke yang dituju. */
  private siarkan(r: Ruang, kabar: Kabar[] = []): void {
    const jam = this.o.jam();
    for (const [s, d] of this.duduk) {
      if (d.kode !== r.kode) continue;
      s.kirim({ t: 'ruang', ruang: ruangTampil(r, d.kursi) });
      const m = mejaTampil(r, d.kursi, jam);
      if (m) s.kirim(m);
      for (const x of kabar) if (x.untuk === null || x.untuk === d.kursi) s.kirim({ t: 'kabar', teks: x.teks });
    }
  }

  /** Simpan, atau hapus kalau sudah tidak ada pemain manusia (keputusan pemilik gim 1 Januari 2027). */
  private simpan(r: Ruang): void {
    if (ruangHarusDihapus(r)) return this.hapus(r);
    if (this.o.data) simpanRuang(this.o.data, r, this.o.jam());
  }

  /** Hapus ruang dari memori dan dari folder data. */
  private hapus(r: Ruang): void {
      this.ruang.delete(r.kode);
      for (const [s, d] of this.duduk) if (d.kode === r.kode) this.duduk.delete(s);
      if (this.o.data) hapusRuang(this.o.data, r.kode);
  }

  private berubah(r: Ruang, kabar: Kabar[]): void {
    aturSepi(r, this.o.jam());
    this.simpan(r);
    if (this.ruang.has(r.kode)) this.siarkan(r, kabar);
  }

  private duduki(s: Sambungan, kode: string, kursi: number): void {
    const lama = this.sambunganKursi(kode, kursi);
    if (lama && lama !== s) {
      this.duduk.delete(lama);
      lama.kirim({ t: 'tolak', alasan: PESAN_DEPAN.dibukaLain });
    }
    const d = this.duduk.get(s);
    if (d && (d.kode !== kode || d.kursi !== kursi)) this.lepas(s);
    this.duduk.set(s, { kode, kursi });
  }

  /** Pesan dari klien. Pesan yang bentuknya salah ditolak tanpa mengubah apa pun. */
  terima(s: Sambungan, p: PesanKlien): void {
    if (!p || typeof p !== 'object' || typeof (p as { t?: unknown }).t !== 'string') {
      s.kirim({ t: 'tolak', alasan: PESAN_DEPAN.pesanSalah });
      return;
    }
    const jam = this.o.jam();
    switch (p.t) {
      case 'buat': {
        const nama = rapikanNama(p.nama);
        if (!nama) return s.kirim({ t: 'tolak', alasan: PESAN_DEPAN.namaKosong });
        // Paling banyak MAKS_RUANG ruang sekaligus (keputusan pemilik gim 2 Januari 2027).
        if (this.ruang.size >= (this.o.maksRuang ?? MAKS_RUANG)) return s.kirim({ t: 'tolak', alasan: PESAN_DEPAN.ruangHabis });
        const [kode, a] = buatKode(this.acak, (x) => this.ruang.has(x));
        this.acak = a;
        const token = this.o.token();
        const r = buatRuang(kode, this.acak ^ 0x9e3779b9, nama, token);
        this.ruang.set(kode, r);
        this.duduki(s, kode, 0);
        s.kirim({ t: 'masuk', kode, kursi: 0, token });
        return this.berubah(r, []);
      }
      case 'gabung': {
        const kode = rapikanKode(p.kode);
        if (!rapikanNama(p.nama)) return s.kirim({ t: 'tolak', alasan: PESAN_DEPAN.namaKosong });
        if (kode.length !== 4) return s.kirim({ t: 'tolak', alasan: PESAN_DEPAN.kodeKurang });
        const r = this.ruang.get(kode);
        if (!r) return s.kirim({ t: 'tolak', alasan: PESAN_DEPAN.tidakAda });
        const token = this.o.token();
        const h = gabung(r, p.nama, token);
        if (!h.ok) return s.kirim({ t: 'tolak', alasan: h.alasan });
        this.duduki(s, kode, h.kursi);
        s.kirim({ t: 'masuk', kode, kursi: h.kursi, token });
        return this.berubah(r, h.kabar);
      }
      case 'kembali':
      case 'periksa': {
        const r = this.ruang.get(rapikanKode(p.kode));
        const i = r && typeof p.token === 'string' && p.token ? r.kursi.findIndex((k) => k.jenis === 'manusia' && k.token === p.token) : -1;
        if (p.t === 'periksa') {
          const k = r && i >= 0 ? r.kursi[i] : null;
          return s.kirim({ t: 'kursi', kode: rapikanKode(p.kode), ada: !!k, tahap: k ? r!.tahap : null, dimainkanBot: !!k && k.diganti });
        }
        if (!r) return s.kirim({ t: 'tolak', alasan: PESAN_DEPAN.tidakAda });
        if (i < 0) return s.kirim({ t: 'tolak', alasan: PESAN_DEPAN.tokenSalah });
        this.duduki(s, r.kode, i);
        s.kirim({ t: 'masuk', kode: r.kode, kursi: i, token: p.token });
        const kabar = sambung(r, i, jam);
        r.versi++;
        return this.berubah(r, kabar);
      }
      default:
        return this.diRuang(s, p, jam);
    }
  }

  private diRuang(s: Sambungan, p: PesanKlien, jam: number): void {
    const d = this.duduk.get(s);
    const r = d ? this.ruang.get(d.kode) : undefined;
    if (!d || !r) return s.kirim({ t: 'tolak', alasan: PESAN_DEPAN.belumMasuk });
    const i = d.kursi;
    let h: HasilRuang;
    switch (p.t) {
      case 'jumlahKursi': h = aturJumlahKursi(r, i, p.jumlah); break;
      case 'isiBot': h = isiBot(r, i, p.kursi); break;
      case 'kosongkan': h = kosongkan(r, i, p.kursi); break;
      case 'tendang': {
        // Sambungan pemain yang dikeluarkan dicari dulu, sebelum kursinya dikosongkan.
        const sasaran = typeof p.kursi === 'number' ? this.sambunganKursi(r.kode, p.kursi) : null;
        h = tendang(r, i, p.kursi);
        if (h.ok && sasaran) {
          this.duduk.delete(sasaran);
          sasaran.kirim({ t: 'dikeluarkan' });
        }
        break;
      }
      case 'opsi': h = aturOpsi(r, i, p.nama, p.nilai); break;
      case 'waktu': h = aturWaktu(r, i, p.arah); break;
      case 'siap': h = aturSiap(r, i, p.siap); break;
      case 'mulai': h = mulai(r, i, jam); break;
      case 'gantiBot': h = gantiBot(r, i, p.kursi, jam); break;
      case 'ok':
        if (okBasi(r, i, p.nomor)) return;
        h = okKotak(r, i, jam, p.nomor);
        break;
      case 'ambilKembali': h = ambilKembali(r, i); break;
      case 'rondeBaru': h = rondeBaru(r, i, jam); break;
      case 'ruangTunggu': h = keRuangTunggu(r, i); break;
      case 'catatan':
        return s.kirim({ t: 'catatan', log: r.keadaan ? [...r.keadaan.log] : [] });
      case 'langkah':
        if (typeof p.versi === 'number' && p.versi !== r.versi) h = { ok: false, alasan: PESAN_DEPAN.mejaBerubah };
        else h = langkahPemain(r, i, p.langkah, jam);
        if (h.ok) r.botBoleh = Math.max(r.botBoleh, jam + this.o.jedaBot);
        break;
      case 'keluar':
        h = keluar(r, i);
        if (h.ok) {
          this.duduk.delete(s);
          s.kirim({ t: 'sudahKeluar' });
        }
        break;
      default:
        return s.kirim({ t: 'tolak', alasan: PESAN_DEPAN.pesanSalah });
    }
    if (!h.ok) {
      s.kirim({ t: 'tolak', alasan: h.alasan });
      const m = mejaTampil(r, i, jam);
      if (m && p.t === 'langkah') s.kirim(m);
      return;
    }
    r.versi++;
    this.berubah(r, h.kabar);
  }

  /** Sambungan terputus. Kursinya dimainkan bot sementara selama permainan (8). */
  lepas(s: Sambungan): void {
    const d = this.duduk.get(s);
    if (!d) return;
    this.duduk.delete(s);
    const r = this.ruang.get(d.kode);
    if (!r) return;
    const kabar = putus(r, d.kursi, this.o.jam());
    r.versi++;
    this.berubah(r, kabar);
  }

  /** Jalankan bot dan waktu habis yang sudah waktunya. Dipanggil server secara berkala. */
  detak(): void {
    for (const r of [...this.ruang.values()]) {
      // Tidak ada pemain manusia tersambung selama 5 menit: ruang dihapus (keputusan pemilik gim 2 Januari 2027).
      if (ruangSepi(r, this.o.jam())) {
        this.hapus(r);
        continue;
      }
      const kabar: Kabar[] = cekPutus(r, this.o.jam());
      let ada = kabar.length > 0;
      if (ada) r.versi++;
      for (let n = 0; n < MAKS_LANGKAH_DETAK; n++) {
        const jam = this.o.jam();
        if (cekKotak(r, jam)) {
          ada = true;
          continue;
        }
        const t = cekTenggat(r, jam);
        if (t.jalan) {
          kabar.push(...t.kabar);
          ada = true;
          continue;
        }
        const b = langkahBot(r, jam, this.o.jedaBot);
        if (!b.jalan) break;
        kabar.push(...b.kabar);
        ada = true;
        if (this.o.jedaBot > 0) break;
      }
      if (ada) this.berubah(r, kabar);
    }
  }

  /** Saat terdekat detak berikutnya perlu dijalankan, atau null kalau tidak ada yang ditunggu. */
  detakBerikut(): number | null {
    let t: number | null = null;
    const min = (x: number | null) => {
      if (x !== null && (t === null || x < t)) t = x;
    };
    for (const r of this.ruang.values()) {
      if (r.sepiSejak != null) min(r.sepiSejak + TENGGANG_SEPI);
      min(tenggangBerikut(r));
      if (r.tahap !== 'main' || r.waktu.berhentiSejak !== null) continue;
      min(tenggatBerikut(r));
      if (botDitunggu(r) !== null) min(r.botBoleh);
    }
    return t;
  }
}
