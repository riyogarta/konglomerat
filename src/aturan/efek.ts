// Efek kartu aksi dan sewa terhadap satu sasaran (kartu-dan-aturan.md 6, 7.7, 7.9, 7.11, 7.13).
// Dipanggil setelah rantai kartu Tidak! untuk sasaran itu selesai dan aksinya tetap jalan.

import { kartu, idAksi, isProperti, nilaiKartu, type IdAksi } from './kartu.js';
import { INFO_WARNA, type Warna } from './warna.js';
import { kembalikanKeDek } from './dek.js';
import { MAKS_LETAK, beriKotak, type AksiBerjalan, type JenisTangan, type Keadaan } from './keadaan.js';
import { cariKartu, lengkap, lepasKelompok, lepasSatu, taruhKelompok, type Lepas } from './meja.js';
import { asetBayar, lakukanBayar } from './bayar.js';

/** Jenis kartu di tangan untuk Razia: sewa, Tidak!, Renovasi, dan kartu tambahan dihitung aksi (7.11, 7.13). */
export function jenisTangan(id: string): JenisTangan {
  const j = kartu(id).jenis;
  if (j === 'uang') return 'uang';
  if (j === 'properti' || j === 'dwiwarna' || j === 'bebas') return 'properti';
  return 'aksi';
}

/** Kartu aksi yang bisa ditangkis kartu Tidak!. Inflasi dan PK tidak (7.13). */
export function bisaDitolak(jenis: string): boolean {
  return jenis !== 'inflation' && jenis !== 'rewind';
}

/** Aksi berupa tagihan. Tombol Tidak! untuk sasarannya ada di layar pembayaran (7.10). */
export function isTagihan(jenis: string): boolean {
  return jenis === 'sewa' || jenis === 'charge_ten' || jenis === 'birthday';
}

/** Kursi s punya kartu Tidak! dan boleh memakainya sekarang (7.3, 7.10). */
export function bisaTangkis(k: Keadaan, s: number): boolean {
  return k.pemain[s].tangan.some((id) => idAksi(id) === 'block') && (s !== k.giliran || k.diletakkan < MAKS_LETAK);
}

/** Aksi yang meminta pelaku memilih kartu per sasaran sebelum efeknya jalan. */
export function butuhPilih(jenis: string): boolean {
  return jenis === 'steal_one_each' || jenis === 'steal_bank_each' || jenis === 'inflation';
}

/** Semua properti di meja pemain. */
export function propertiMeja(k: Keadaan, s: number): string[] {
  return k.pemain[s].meja.flatMap((g) => g.kartu);
}

/** Kartu serbaguna berwarna lain yang ikut terambil Akuisisi Warna kalau Bebas Ganti Warna aktif (7.7). */
function lepasGantiWarna(k: Keadaan, s: number, w: Warna): string[] {
  if (!k.opsi.bebasGantiWarna) return [];
  const lepas: string[] = [];
  for (const g of k.pemain[s].meja) {
    if (g.warna === w) continue;
    for (const id of g.kartu) {
      const c = kartu(id);
      if (c.jenis === 'bebas' || (c.jenis === 'dwiwarna' && c.warna.includes(w))) lepas.push(id);
    }
  }
  return lepas;
}

/** Apakah sasaran punya yang diincar. Sasaran tanpa itu dilewati, tanpa Surat Utang (7.7). */
export function adaSasaran(k: Keadaan, x: AksiBerjalan, s: number): boolean {
  const p = k.pemain[s];
  switch (x.jenis) {
    case 'steal_set':
      return p.meja.some((g) => g.id === x.kelompok);
    case 'steal_color':
      return p.meja.some((g) => g.warna === x.warna) || lepasGantiWarna(k, s, x.warna!).length > 0;
    case 'steal_one_each':
    case 'strip_properties':
      return propertiMeja(k, s).length > 0;
    case 'steal_bank_each':
    case 'strip_bank':
      return p.bank.length > 0;
    case 'force_debt':
      return k.surat.some((u) => u.pemilik === s && u.pemegang === null);
    case 'inflation':
      return propertiMeja(k, s).length > 0 || p.bank.length > 0;
    // Razia tetap berjalan walaupun jenis yang dipilih ternyata tidak ada: hasilnya kosong (7.11).
    default:
      return true;
  }
}

/** Inflasi terjadi: hitungan naik, kartu kembali ke dek atau keluar setelah yang ketiga (7.13). */
export function inflasiTerjadi(k: Keadaan, idKartu: string, kumpul: string[]): void {
  k.inflasi++;
  k.nomorAksi++;
  k.batasPK = k.nomorAksi;
  if (k.inflasi >= 3) {
    k.keluar.push(idKartu);
    kembalikanKeDek(k, kumpul);
  } else {
    kembalikanKeDek(k, [...kumpul, idKartu]);
  }
}

/** Inflasi terbuang (tangan lebih dari 7, atau Operasi Tangkap Tangan): dihitung terjadi, tanpa menarik kartu lawan. */
export function inflasiTerbuang(k: Keadaan, idKartu: string): void {
  inflasiTerjadi(k, idKartu, []);
  k.log.push('Inflasi terjadi, lalu segera diatasi.');
}

function pindahKelompok(k: Keadaan, dari: number, ke: number, idKelompok: number): void {
  const g = lepasKelompok(k, dari, idKelompok);
  taruhKelompok(k, ke, g.warna, g.kartu, g.renovasi);
}

function pindahSatu(k: Keadaan, dari: number, ke: number, id: string, warna?: Warna): Lepas {
  const r = lepasSatu(k, dari, id);
  taruhKelompok(k, ke, warna ?? r.warna, [id], r.renovasi);
  return r;
}

export type HasilEfek = 'selesai' | 'tunggu';

const nw = (w: Warna) => INFO_WARNA[w].nama;
const keping = (ids: string[]) => ids.reduce((a, id) => a + nilaiKartu(id), 0);
/** "A", "A dan B", "A, B, dan C" untuk teks kotak pemberitahuan. */
const daftar = (a: string[]) => (a.length > 2 ? `${a.slice(0, -1).join(', ')}, dan ${a.at(-1)}` : a.join(' dan '));
const namaKartu = (ids: string[]) => daftar(ids.map((id) => kartu(id).nama));
/** Nama properti dengan warnanya, misalnya "Jalan Braga (Cokelat)". */
const namaProp = (id: string, w: Warna) => `${kartu(id).nama} (${nw(w)})`;

/** Tambah satu hasil untuk catatan langkah. */
export function catat(x: AksiBerjalan, t: string): void {
  x.hasil.push(t);
}

/** Hasil satu pembayaran tagihan. */
export function catatBayar(x: AksiBerjalan, s: number, nilai: number, surat: boolean, rincian = ''): void {
  if (nilai > 0) catat(x, `${rincian || `${nilai} Keping`} dari @${s}`);
  if (surat) catat(x, `Surat Utang dari @${s}`);
  if (nilai <= 0 && !surat) catat(x, `@${s} tidak bisa membayar`);
}

/**
 * Jalankan efek untuk sasaran `s`. 'tunggu' berarti ada pertanyaan untuk sasaran
 * (k.tanya sudah diisi) dan efeknya dilanjutkan oleh jawabannya.
 */
export function jalankanEfek(k: Keadaan, x: AksiBerjalan, s: number): HasilEfek {
  const a = x.pelaku;
  const P = k.pemain;
  switch (x.jenis as IdAksi | 'sewa') {
    case 'sewa':
    case 'charge_ten':
    case 'birthday': {
      const tagihan = x.tagihan[String(s)] ?? 0;
      // Tanpa harta dan tanpa Tidak!: langsung Surat Utang. Yang punya Tidak! tetap melihat layar bayar.
      if (asetBayar(k, s).length === 0 && !bisaTangkis(k, s)) {
        const surat = lakukanBayar(k, s, a, tagihan, []);
        catatBayar(x, s, 0, surat);
        // Korban tidak ditanya, jadi ia diberi tahu lewat kotak.
        if (surat) beriKotak(k, s, `@${a} menagihmu ${tagihan} Keping dengan ${kartu(x.kartu).nama}. Kamu tidak punya harta untuk membayar, jadi satu Surat Utangmu sekarang dipegang @${a}.`);
        return x.jenis === 'birthday' ? beriUlangTahun(k, x, s) : 'selesai';
      }
      x.tahap = 'jawab';
      k.tanya = { kursi: s, jenis: 'bayar', kartu: null, dari: null };
      return 'tunggu';
    }
    case 'steal_set': {
      const g = P[s].meja.find((m) => m.id === x.kelompok)!;
      catat(x, `set ${nw(g.warna)} dari @${s}`);
      beriKotak(k, s, `@${a} mengakuisisi set lengkap ${nw(g.warna)} milikmu dengan Akuisisi Paksa: ${namaKartu(g.kartu)}${g.renovasi ? ', beserta Renovasinya,' : ''} pindah ke @${a}.`);
      pindahKelompok(k, s, a, x.kelompok!);
      return 'selesai';
    }
    case 'steal_color': {
      const w = x.warna!;
      const serbaguna = lepasGantiWarna(k, s, w);
      for (const id of serbaguna) pindahSatu(k, s, a, id, w);
      // Semua kelompok warna itu pindah utuh, beserta Renovasinya (7.9).
      const grup = P[s].meja.filter((g) => g.warna === w);
      const diambil = [...grup.flatMap((g) => g.kartu), ...serbaguna];
      const jumlah = diambil.length;
      catat(x, `${jumlah} kartu ${nw(w)} dari @${s}`);
      if (jumlah > 0)
        beriKotak(k, s, `@${a} mengakuisisi semua properti ${nw(w)} milikmu dengan Akuisisi Warna: ${namaKartu(diambil)}${grup.some((g) => g.renovasi) ? ', beserta Renovasinya,' : ''} pindah ke @${a}.`);
      if (grup.length) {
        const isi = grup.flatMap((g) => g.kartu);
        const reno = grup.find((g) => g.renovasi)?.renovasi ?? null;
        P[s].meja = P[s].meja.filter((g) => g.warna !== w);
        taruhKelompok(k, a, w, isi, reno);
      }
      return 'selesai';
    }
    case 'steal_one_each': {
      const id = x.pilihProperti!;
      catat(x, `${kartu(id).nama} dari @${s}`);
      const r = pindahSatu(k, s, a, id);
      beriKotak(k, s, `@${a} mengakuisisi ${namaProp(id, r.warna)} milikmu dengan Akuisisi Properti${r.renovasi ? ', beserta Renovasinya' : ''}.`);
      return 'selesai';
    }
    case 'steal_bank_each': {
      const id = x.pilihBank!;
      catat(x, `${nilaiKartu(id)} Keping dari @${s}`);
      beriKotak(k, s, `@${a} merampok bankmu dengan Rampok: kartu ${nilaiKartu(id)} Keping pindah ke bank @${a}.`);
      P[s].bank = P[s].bank.filter((b) => b !== id);
      P[a].bank.push(id);
      return 'selesai';
    }
    case 'strip_properties':
    case 'strip_bank': {
      const banyak = x.jenis === 'strip_bank' ? P[s].bank.length : propertiMeja(k, s).length;
      if (banyak <= 1) {
        catat(x, `@${s} tetap menyimpan satu-satunya kartunya`);
        return 'selesai';
      }
      x.tahap = 'jawab';
      k.tanya = { kursi: s, jenis: 'bagi', kartu: null, dari: null };
      return 'tunggu';
    }
    case 'swap_bank': {
      catat(x, `${keping(P[a].bank)} Keping ditukar dengan ${keping(P[s].bank)} Keping milik @${s}`);
      if (P[s].bank.length) beriKotak(k, s, `@${a} menukar bankmu dengan Tukar Paksa: bankmu (${keping(P[s].bank)} Keping) pindah ke @${a}, kamu mendapat bank @${a} (${keping(P[a].bank)} Keping).`);
      const b = P[a].bank;
      P[a].bank = P[s].bank;
      P[s].bank = b;
      return 'selesai';
    }
    case 'force_debt': {
      const u = k.surat.find((v) => v.pemilik === s && v.pemegang === null);
      if (u) {
        u.pemegang = a;
        catat(x, `satu Surat Utang milik @${s}`);
        beriKotak(k, s, `@${a} mengambil satu Surat Utangmu dengan Utang Paksa: Surat Utang itu sekarang dipegang @${a}.`);
      }
      return 'selesai';
    }
    case 'steal_hand_type': {
      const ambil = P[s].tangan.filter((id) => jenisTangan(id) === x.jenisTangan);
      P[s].tangan = P[s].tangan.filter((id) => !ambil.includes(id));
      P[a].tangan.push(...ambil);
      // Hanya jumlahnya yang dicatat; isi tangan tidak pernah ditulis.
      catat(x, ambil.length ? `${ambil.length} kartu ${x.jenisTangan} dari tangan @${s}` : `tidak ada kartu ${x.jenisTangan} di tangan @${s}`);
      // Ke korban juga hanya jumlah dan jenisnya.
      if (ambil.length) beriKotak(k, s, `@${a} merazia tanganmu dengan Razia: ${ambil.length} kartu ${x.jenisTangan} di tanganmu pindah ke tangan @${a}.`);
      return 'selesai';
    }
    case 'jail':
      P[s].penjara++;
      catat(x, `@${s} masuk penjara`);
      beriKotak(k, s, `@${a} memasukkanmu ke penjara dengan Masuk Penjara: giliranmu berikutnya dilewati.`);
      return 'selesai';
    case 'sting': {
      const p = P[s];
      const rinci = daftar([
        `${propertiMeja(k, s).length} properti di meja`,
        `${keping(p.bank)} Keping di bank`,
        `${p.tangan.length} kartu di tangan`,
      ]);
      for (const g of p.meja) {
        k.buangan.push(...g.kartu);
        if (g.renovasi) k.buangan.push(g.renovasi);
      }
      k.buangan.push(...p.bank);
      const inflasi = p.tangan.filter((id) => idAksi(id) === 'inflation');
      k.buangan.push(...p.tangan.filter((id) => !inflasi.includes(id)));
      p.meja = [];
      p.bank = [];
      p.tangan = [];
      catat(x, `semua kartu @${s} dibuang dan @${s} masuk penjara`);
      beriKotak(k, s, `@${a} memainkan Operasi Tangkap Tangan kepadamu: semua kartumu dibuang (${rinci}) dan kamu masuk penjara.`);
      for (const id of inflasi) inflasiTerbuang(k, id);
      p.penjara++;
      return 'selesai';
    }
    case 'inflation': {
      const kena = [x.pilihProperti ? kartu(x.pilihProperti).nama : '', x.pilihBank ? `${nilaiKartu(x.pilihBank)} Keping` : ''].filter(Boolean);
      const w = x.pilihProperti ? cariKartu(P[s], x.pilihProperti)?.warna : undefined;
      const kenaKotak = [x.pilihProperti && w ? `${namaProp(x.pilihProperti, w)} milikmu` : '', x.pilihBank ? `kartu ${nilaiKartu(x.pilihBank)} Keping dari bankmu` : ''].filter(Boolean);
      if (kena.length) {
        catat(x, `${kena.join(' dan ')} dari @${s} kembali ke dek`);
        beriKotak(k, s, `@${a} memainkan Inflasi: ${kenaKotak.join(' dan ')} kembali ke dek.`);
      }
      if (x.pilihProperti) {
        const r = lepasSatu(k, s, x.pilihProperti);
        x.kumpul.push(x.pilihProperti);
        if (r.renovasi) x.kumpul.push(r.renovasi);
      }
      if (x.pilihBank) {
        P[s].bank = P[s].bank.filter((b) => b !== x.pilihBank);
        x.kumpul.push(x.pilihBank);
      }
      return 'selesai';
    }
    default:
      return 'selesai';
  }
}

/** Ulang Tahun: setelah membayar, sasaran memberi satu kartu bank pilihannya sendiri (7.13). */
export function beriUlangTahun(k: Keadaan, x: AksiBerjalan, s: number): HasilEfek {
  if (k.pemain[s].bank.length === 0) return 'selesai';
  x.tahap = 'beri';
  k.tanya = { kursi: s, jenis: 'beri', kartu: null, dari: null };
  return 'tunggu';
}

/** Tagihan Ulang Tahun menurut set lengkap sasaran saat kartu dimainkan (7.13). */
export function tagihanUlangTahun(k: Keadaan, s: number): number {
  const n = Math.min(2, k.pemain[s].meja.filter(lengkap).length);
  return 3 + 3 * n;
}

/** Sasaran yang memenuhi dua syarat Operasi Tangkap Tangan (7.13): dua set lengkap, warnanya boleh sama, dan uang di bank. */
export function sahOTT(k: Keadaan, s: number): boolean {
  const p = k.pemain[s];
  return p.meja.filter(lengkap).length >= 2 && p.bank.length > 0;
}

export { isProperti };
