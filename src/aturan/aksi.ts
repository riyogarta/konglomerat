// Menyelesaikan kartu aksi dan sewa: satu sasaran demi satu sasaran, searah jarum jam
// mulai pemain sesudah penyerang (7.1), dengan rantai kartu Tidak! (7.10).

import { kartu, idAksi } from './kartu.js';
import { INFO_WARNA } from './warna.js';
import { MAKS_LETAK, keluarkanKotak, urutanLawan, type AksiBerjalan, type Keadaan } from './keadaan.js';
import {
  adaSasaran,
  beriUlangTahun,
  bisaDitolak,
  butuhPilih,
  isTagihan,
  inflasiTerjadi,
  jalankanEfek,
  propertiMeja,
  sahOTT,
  tagihanUlangTahun,
} from './efek.js';
import { kelompokSewa, lengkap, periksaMenang, sewaKelompok } from './meja.js';
import { ambil } from './dek.js';
import { akhiriPeletakan, setelahLunasi } from './giliran.js';
import { tolak, type ParamAksi } from './langkah.js';

export function punya(k: Keadaan, s: number, aksi: string): string | null {
  return k.pemain[s].tangan.find((id) => idAksi(id) === aksi) ?? null;
}

/** Boleh memakai Tidak! atau PK sekarang. Pada giliran sendiri dihitung meletakkan kartu (7.3). */
export function bolehRespons(k: Keadaan, s: number): boolean {
  return s !== k.giliran || k.diletakkan < MAKS_LETAK;
}

/** Simpan keadaan sebelum kartu aksi dimainkan, untuk Peninjauan Kembali (7.13). */
export function simpanRiwayat(k: Keadaan, s: number, id: string, lunasan: boolean): void {
  // Kotak pemberitahuan tidak ikut disimpan, supaya PK tidak memunculkan kotak lama lagi.
  const keadaan = JSON.stringify({ ...k, riwayat: [], log: [], kotak: [] });
  k.riwayat.push({ nomor: k.nomorAksi + 1, pelaku: s, kartu: id, lunasan, keadaan });
}

/** Periksa kartu dan pilihannya, lalu bentuk aksi yang akan diselesaikan. */
export function bentukAksi(k: Keadaan, s: number, id: string, p: ParamAksi, lunasan: boolean): AksiBerjalan {
  const c = kartu(id);
  const lawan = urutanLawan(k, s);
  const x: AksiBerjalan = {
    nomor: 0, kartu: id, pelaku: s, jenis: '', warna: null, kelompok: null, jenisTangan: null,
    ganda: false, tagihan: {}, sasaran: [], i: 0, tahap: 'pilih', tidak: 0,
    pilihProperti: null, pilihBank: null, kumpul: [], lunasan, hasil: [],
  };
  const satuLawan = (): number => {
    if (p.sasaran === undefined || !lawan.includes(p.sasaran)) tolak('Pilih satu lawan.');
    x.sasaran = [p.sasaran];
    return p.sasaran;
  };
  if (c.jenis === 'sewa') {
    if (!p.warna) tolak('Pilih warna yang ditagih sewanya.');
    if (c.warna && !c.warna.includes(p.warna)) tolak('Warna itu tidak ada di kartu ini.');
    const g = kelompokSewa(k.pemain[s], p.warna);
    if (!g) tolak('Kamu belum punya properti warna itu.');
    const sewa = sewaKelompok(g);
    if (sewa <= 0) tolak('Kelompok ini belum bisa ditagih sewanya.');
    x.jenis = 'sewa';
    x.warna = g.warna;
    x.kelompok = g.id;
    x.dasar = { warna: g.warna, jumlah: g.kartu.length, ukuran: INFO_WARNA[g.warna].ukuranSet, renovasi: !!g.renovasi };
    x.ganda = c.ganda;
    for (const l of lawan) x.tagihan[String(l)] = sewa * (c.ganda ? 2 : 1);
    x.sasaran = lawan;
    return x;
  }
  if (c.jenis !== 'aksi') tolak('Kartu ini tidak bisa dimainkan sebagai aksi.');
  x.jenis = c.aksi;
  switch (c.aksi) {
    case 'steal_set': {
      const t = satuLawan();
      const g = k.pemain[t].meja.find((m) => m.id === p.kelompok);
      if (!g || !lengkap(g)) tolak('Pilih satu set lengkap milik lawan itu.');
      x.kelompok = g.id;
      break;
    }
    case 'steal_color':
      if (!p.warna) tolak('Pilih satu warna.');
      x.warna = p.warna;
      if (!lawan.some((l) => adaSasaran(k, x, l))) tolak('Tidak ada lawan yang punya properti warna itu.');
      x.sasaran = lawan;
      break;
    case 'steal_one_each':
    case 'steal_bank_each':
    case 'inflation':
      x.sasaran = lawan;
      break;
    case 'birthday':
      x.sasaran = lawan;
      for (const l of lawan) x.tagihan[String(l)] = tagihanUlangTahun(k, l);
      break;
    case 'charge_ten':
      x.tagihan[String(satuLawan())] = 10;
      break;
    case 'strip_properties':
    case 'strip_bank':
    case 'jail':
      satuLawan();
      break;
    case 'swap_bank':
      if (k.pemain[s].bank.length === 0) tolak('Bankmu tidak boleh kosong.');
      satuLawan();
      break;
    case 'force_debt':
      if (!adaSasaran(k, x, satuLawan())) tolak('Lawan itu sudah tidak memegang Surat Utang miliknya.');
      break;
    case 'steal_hand_type':
      satuLawan();
      if (!p.jenisTangan) tolak('Pilih jenis kartu: properti, uang, atau aksi.');
      x.jenisTangan = p.jenisTangan;
      break;
    case 'sting':
      if (!sahOTT(k, satuLawan())) tolak('Lawan itu belum punya dua set lengkap dan uang di bank.');
      break;
    case 'draw_to_seven':
    case 'extra_turn':
      break;
    case 'block':
      tolak('Kartu Tidak! hanya dipakai untuk menangkis kartu lawan.');
    case 'rewind':
      tolak('Pilih aksi yang ditinjau untuk memakai Peninjauan Kembali.');
    case 'rent_booster':
      tolak('Renovasi dipasang pada salah satu kelompok propertimu.');
  }
  return x;
}

/**
 * Mainkan kartu aksi atau sewa. Untuk kartu dari pelunasan Surat Utang (lunasan),
 * kartunya sudah di transit dan tidak dihitung meletakkan kartu penerima.
 * Keduanya disimpan untuk PK (7.13): PK memilih kartu aksi atau sewa yang dimainkan lawan.
 */
export function mulaiAksi(k: Keadaan, s: number, id: string, p: ParamAksi, lunasan: boolean): void {
  const x = bentukAksi(k, s, id, p, lunasan);
  if (x.jenis !== 'inflation') simpanRiwayat(k, s, id, lunasan);
  if (!lunasan) {
    const t = k.pemain[s].tangan;
    t.splice(t.indexOf(id), 1);
    k.transit.push(id);
    k.diletakkan++;
  }
  k.nomorAksi++;
  x.nomor = k.nomorAksi;
  k.aksi = x;
  if (x.jenis === 'sewa') {
    const jml = Object.values(x.tagihan)[0] ?? 0;
    k.log.push(`@${s} menagih sewa ${INFO_WARNA[x.warna!].nama}${x.ganda ? ' ganda' : ''} ${jml} Keping.`);
  } else k.log.push(`@${s} memainkan ${kartu(id).nama}.`);
  proses(k);
}

function lanjut(x: AksiBerjalan): void {
  x.i++;
  x.tahap = 'pilih';
  x.tidak = 0;
  x.pilihProperti = null;
  x.pilihBank = null;
}

/** Lanjutkan aksi yang sedang berjalan sampai ada pertanyaan atau aksi selesai. */
export function proses(k: Keadaan): void {
  const x = k.aksi;
  if (!x) return;
  while (x.i < x.sasaran.length && k.fase !== 'selesai') {
    const t = x.sasaran[x.i];
    if (x.tahap === 'pilih') {
      if (!adaSasaran(k, x, t)) {
        lanjut(x);
        continue;
      }
      if (butuhPilih(x.jenis)) {
        k.tanya = { kursi: x.pelaku, jenis: 'pilih', kartu: null, dari: null };
        return;
      }
      x.tahap = 'tidak';
    }
    if (x.tahap === 'tidak') {
      const penjawab = x.tidak % 2 === 0 ? t : x.pelaku;
      // Tombol Tidak! hanya untuk yang punya kartunya. Untuk tagihan, tombol sasaran
      // ada di layar pembayaran, jadi sasaran langsung ditanya membayar (7.10).
      if (bisaDitolak(x.jenis) && isTagihan(x.jenis) && penjawab === t) {
        x.tahap = 'efek';
      } else if (bisaDitolak(x.jenis) && punya(k, penjawab, 'block') && bolehRespons(k, penjawab)) {
        k.tanya = { kursi: penjawab, jenis: 'tidak', kartu: null, dari: null };
        return;
      } else if (!selesaiRantai(k, x)) continue;
    }
    if (x.tahap === 'efek') {
      k.tanya = null;
      if (jalankanEfek(k, x, t) === 'tunggu') return;
      periksaMenang(k);
      lanjut(x);
      continue;
    }
    return;
  }
  selesaiAksi(k);
}

/** Rantai Tidak! selesai. Ganjil berarti batal untuk sasaran ini (7.10). Mengembalikan true kalau efek jalan. */
export function selesaiRantai(k: Keadaan, x: AksiBerjalan): boolean {
  k.tanya = null;
  if (x.tidak % 2 === 1) {
    x.hasil.push(`@${x.sasaran[x.i]} menangkis dengan Tidak!`);
    lanjut(x);
    return false;
  }
  x.tahap = 'efek';
  return true;
}

/** Setelah efek yang menunggu jawaban (bayar, bagi, beri) selesai untuk sasaran sekarang. */
export function sasaranSelesai(k: Keadaan): void {
  const x = k.aksi!;
  k.tanya = null;
  periksaMenang(k);
  lanjut(x);
  proses(k);
}

/** Awal kalimat ringkasan per jenis kartu. @a = pelaku. */
const JUDUL: Record<string, string> = {
  sewa: '@a menerima sewa',
  charge_ten: '@a memalak',
  birthday: '@a berulang tahun',
  steal_set: '@a mengakuisisi',
  steal_color: '@a mengakuisisi',
  steal_one_each: '@a mengakuisisi',
  steal_bank_each: '@a merampok',
  strip_properties: 'Sita Aset dari @a',
  strip_bank: 'Kena Pajak dari @a',
  swap_bank: '@a menukar bank',
  force_debt: '@a mengambil',
  steal_hand_type: '@a merazia',
  jail: 'Masuk Penjara dari @a',
  sting: 'Operasi Tangkap Tangan dari @a',
  inflation: 'Inflasi',
  draw_to_seven: '@a mencangkul',
};

/** Satu baris catatan: siapa kena apa dari kartu ini (8, catatan langkah). */
function ringkas(k: Keadaan, x: AksiBerjalan): void {
  if (!x.hasil.length) return;
  const judul = (JUDUL[x.jenis] ?? `${kartu(x.kartu).nama} dari @a`).replace('@a', `@${x.pelaku}`);
  k.log.push(`${judul}: ${x.hasil.join(', ')}.`);
}

function selesaiAksi(k: Keadaan): void {
  const x = k.aksi!;
  k.aksi = null;
  k.tanya = null;
  keluarkanKotak(k, x.kotak);
  k.transit = k.transit.filter((i) => i !== x.kartu);
  if (x.jenis === 'inflation') inflasiTerjadi(k, x.kartu, x.kumpul);
  else k.buangan.push(x.kartu);
  if (k.fase === 'selesai') {
    ringkas(k, x);
    return;
  }
  if (x.jenis === 'draw_to_seven') {
    const n = ambil(k, x.pelaku, Math.max(0, 7 - k.pemain[x.pelaku].tangan.length)).length;
    x.hasil.push(`${n} kartu`);
  }
  ringkas(k, x);
  if (x.lunasan) {
    setelahLunasi(k);
    return;
  }
  if (x.jenis === 'extra_turn') akhiriPeletakan(k, true);
}

export { beriUlangTahun, propertiMeja };
