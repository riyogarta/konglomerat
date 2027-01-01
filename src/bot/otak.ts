// Otak bot (tahap 2). Memilih satu langkah hanya dari pandangan kursinya (pandangan.ts)
// dan daftar langkah sah. Tidak pernah membaca keadaan penuh, jadi tidak bisa melihat
// isi tangan lawan atau urutan dek. Pilihan yang sama nilainya diundi dengan benih dari luar.
//
// Urutan pertimbangan (revisi 1 Januari 2027): menang sekarang, memecah atau merebut set lawan
// yang sudah punya dua set lengkap, melengkapi set sendiri, baru menagih dan menyimpan uang.

import type { Langkah } from '../aturan/langkah.js';
import type { Kelompok } from '../aturan/keadaan.js';
import { MAKS_LETAK, MAKS_TANGAN } from '../aturan/keadaan.js';
import { idAksi, kartu, nilaiKartu } from '../aturan/kartu.js';
import { INFO_WARNA, type Warna } from '../aturan/warna.js';
import { lengkap, sewaKelompok } from '../aturan/meja.js';
import { acakBulat } from '../aturan/acak.js';
import type { Pandangan, PandanganPemain } from './pandangan.js';

const MENANG = 5000;
/** Bonus memecah atau merebut set lawan yang sudah punya dua set lengkap. Di atas melengkapi set sendiri (150). */
const CEGAH = 400;
/** Jumlah kartu Operasi Tangkap Tangan di dek tambahan. */
const JUMLAH_OTT = 2;

/**
 * Ingatan satu bot antarlangkah. Hanya dipakai untuk undian menahan uang:
 * diundi sekali saat bot baru punya dua set lengkap, dipegang sampai jumlah setnya berubah.
 */
export interface IngatanBot {
  set?: number;
  tahan?: boolean;
}

/** Bot sedang sengaja menahan uang di tangan untuk menghindari Operasi Tangkap Tangan. Diisi pilihLangkah. */
let tahanUang = false;

const warnaSet = (meja: Kelompok[]) => new Set(meja.filter(lengkap).map((g) => g.warna));
const jumlahSet = (p: PandanganPemain) => warnaSet(p.meja).size;
/** Set lengkap apa pun warnanya: hitungan syarat Operasi Tangkap Tangan (7.13). */
const jumlahSetOTT = (p: PandanganPemain) => p.meja.filter(lengkap).length;
const nilaiBank = (p: PandanganPemain) => p.bank.reduce((t, id) => t + nilaiKartu(id), 0);
const bahaya = (v: Pandangan, t: number) => t !== v.kursi && !!v.pemain[t] && jumlahSet(v.pemain[t]) >= 2;
/** Sasaran masih punya Surat Utang yang bisa diterbitkan: tagihan yang tidak terbayar tetap menghasilkan. */
const punyaSurat = (v: Pandangan, t: number) => v.surat.some((u) => u.pemilik === t && u.pemegang === null);

/** Harta yang bisa dipakai membayar: bank, properti (kecuali Bebas), Renovasi. */
function aset(p: PandanganPemain): number {
  let t = nilaiBank(p);
  for (const g of p.meja) {
    t += g.kartu.reduce((a, id) => a + nilaiKartu(id), 0);
    if (g.renovasi) t += 3;
  }
  return t;
}

/** Nilai tagihan sebesar n kepada t: yang bisa dibayar, ditambah nilai Surat Utang kalau hartanya kurang. */
function hasilTagih(v: Pandangan, t: number, n: number): number {
  const a = aset(v.pemain[t]);
  if (a >= n) return n;
  return a + (punyaSurat(v, t) ? 4 : 0);
}

function kelompokDari(p: PandanganPemain, id: string): Kelompok | undefined {
  return p.meja.find((g) => g.kartu.includes(id));
}

/**
 * Kartu Operasi Tangkap Tangan yang sudah aman: di buangan, di bank siapa pun, atau di tangan sendiri.
 * Semua itu terlihat oleh bot. Saat buangan dikocok jadi dek baru, kartu itu ikut kembali ke dek
 * dan otomatis dihitung belum aman lagi.
 */
function ottAman(v: Pandangan): boolean {
  const lihat = [...v.buangan, ...v.pemain.flatMap((p) => p.bank), ...v.pemain[v.kursi].tangan];
  return lihat.filter((id) => idAksi(id) === 'sting').length >= JUMLAH_OTT;
}

/** Nilai menaruh satu properti berwarna w di meja sendiri. */
function nilaiTaruh(v: Pandangan, w: Warna): number {
  const me = v.pemain[v.kursi];
  const set = warnaSet(me.meja);
  if (set.has(w)) return 4;
  const ada = me.meja.filter((g) => g.warna === w).reduce((n, g) => n + g.kartu.length, 0);
  const jadi = ada + 1;
  if (jadi >= INFO_WARNA[w].ukuranSet) return set.size >= 2 ? MENANG : 150;
  return 20 + (30 * jadi) / INFO_WARNA[w].ukuranSet;
}

/** Jenis kartu untuk mengenali kartu kembar di tangan. */
function jenisSama(id: string): string {
  const c = kartu(id);
  if (c.jenis === 'aksi') return c.aksi;
  if (c.jenis === 'sewa') return c.tipe + (c.warna ? c.warna.join() : '');
  return id;
}

/** Kartu sewa ini bisa ditagihkan sekarang: ada warnanya di meja sendiri dengan sewa di atas nol. */
function sewaBisa(v: Pandangan, id: string): boolean {
  const c = kartu(id);
  if (c.jenis !== 'sewa') return false;
  return v.pemain[v.kursi].meja.some((g) => (!c.warna || c.warna.includes(g.warna)) && sewaKelompok(g) > 0);
}

/**
 * Seberapa berharga kartu di tangan untuk ditahan (makin kecil makin rela dilepas).
 * Dipakai untuk memilih kartu yang dibuang, disimpan di bank, dan pelunas Surat Utang.
 */
function nilaiPegang(v: Pandangan, id: string): number {
  const c = kartu(id);
  const a = idAksi(id);
  const me = v.pemain[v.kursi];
  if (c.jenis === 'uang') return c.nilai;
  if (c.jenis === 'properti' || c.jenis === 'dwiwarna' || c.jenis === 'bebas') {
    const warna = c.jenis === 'properti' ? [c.warna] : c.jenis === 'dwiwarna' ? c.warna : [];
    const lanjut = me.meja.some((g) => warna.includes(g.warna) && !lengkap(g));
    return 8 + c.nilai + (lanjut ? 4 : 0);
  }
  if (a === 'block') return 15;
  if (a === 'rewind') return 12;
  if (a === 'inflation') return 6;
  let n = (c.nilai ?? 0) + 4;
  if (c.jenis === 'sewa' && !sewaBisa(v, id)) n -= 3;
  if (a === 'draw_to_seven' && me.tangan.length >= MAKS_TANGAN) n -= 2;
  if (me.tangan.some((x) => x !== id && jenisSama(x) === jenisSama(id))) n -= 2;
  return Math.max(n, 1);
}

/**
 * Bank kosong, tidak ada uang di tangan, tetapi ada properti di meja: simpan satu kartu aksi
 * supaya tagihan kecil tidak dibayar dengan properti. Tidak berlaku saat sengaja menahan uang.
 */
function perluCadangan(v: Pandangan): boolean {
  const me = v.pemain[v.kursi];
  return !tahanUang && me.meja.length > 0 && me.bank.length === 0 && !me.tangan.some((id) => kartu(id).jenis === 'uang');
}

/**
 * Nilai meletakkan kartu di bank pada giliran sendiri. Uang disimpan seperti biasa.
 * Kartu aksi dan sewa ditahan di tangan; disimpan hanya kalau tangan lebih dari 7,
 * atau sebagai cadangan saat bank kosong. Yang dipilih kartu yang paling rela dilepas.
 */
function nilaiBankGiliran(v: Pandangan, id: string): number {
  const c = kartu(id);
  const a = idAksi(id);
  if (c.jenis === 'uang' || a === 'block' || a === 'rewind' || tahanUang) return nilaiSimpan(v, id);
  if (v.pemain[v.kursi].tangan.length > MAKS_TANGAN) return 2 - nilaiPegang(v, id) / 100;
  if (perluCadangan(v)) return 2.5 - nilaiPegang(v, id) / 100;
  return -1;
}

function nilaiSimpan(v: Pandangan, id: string): number {
  const c = kartu(id);
  const a = idAksi(id);
  if (a === 'block' || a === 'rewind') return -5;
  if (tahanUang) return -1;
  const n = c.nilai ?? 0;
  let s = c.jenis === 'uang' ? 3 + n * 1.5 : n * 0.8;
  if (nilaiBank(v.pemain[v.kursi]) < 6) s += 3;
  return s;
}

/** Kerugian sasaran t kalau aksi yang sedang berjalan mengenainya. */
function ancaman(v: Pandangan, t: number): number {
  const x = v.aksi!;
  const p = v.pemain[t];
  switch (x.jenis) {
    case 'sewa':
    case 'charge_ten':
    case 'birthday':
      return Math.min(x.tagihan[String(t)] ?? 0, aset(p)) + (x.jenis === 'birthday' ? 2 : 0);
    case 'steal_set':
      return 60;
    case 'steal_color':
      return p.meja.filter((g) => g.warna === x.warna).reduce((n, g) => n + g.kartu.length * (lengkap(g) ? 10 : 4), 0);
    case 'steal_one_each': {
      if (!x.pilihProperti) return 4;
      const g = kelompokDari(p, x.pilihProperti);
      return g && lengkap(g) ? 30 : nilaiKartu(x.pilihProperti) * 2 + 4;
    }
    case 'steal_bank_each':
      return x.pilihBank ? nilaiKartu(x.pilihBank) : 0;
    case 'strip_properties':
      return p.meja.reduce((n, g) => n + g.kartu.length, 0) * 4;
    case 'strip_bank':
      return nilaiBank(p);
    case 'swap_bank':
      return nilaiBank(p) - nilaiBank(v.pemain[x.pelaku]);
    case 'force_debt':
      return 6;
    case 'steal_hand_type':
      return p.jumlahTangan * 2;
    case 'jail':
      return 12;
    case 'sting':
      return 100;
  }
  return 0;
}

/** Nilai memainkan kartu aksi atau sewa id dengan pilihan tertentu. */
function nilaiMain(v: Pandangan, id: string, l: { sasaran?: number; warna?: Warna; kelompok?: number; jenisTangan?: string }): number {
  const me = v.pemain[v.kursi];
  const c = kartu(id);
  const lawan = v.pemain.map((_, i) => i).filter((i) => i !== v.kursi);
  const pemimpin = (t: number) => jumlahSet(v.pemain[t]) * 5;
  if (c.jenis === 'sewa') {
    const grup = me.meja.filter((g) => g.warna === l.warna);
    if (!grup.length) return -1;
    const sewa = Math.max(...grup.map(sewaKelompok)) * (c.ganda ? 2 : 1);
    if (sewa <= 0) return -1;
    const total = lawan.reduce((t, i) => t + hasilTagih(v, i, sewa), 0);
    // Menagih di bawah melengkapi set sendiri (150).
    return Math.min(total >= 3 ? total * 3 : total, 140);
  }
  if (c.jenis !== 'aksi') return -1;
  const t = l.sasaran ?? -1;
  switch (c.aksi) {
    case 'steal_set': {
      const g = v.pemain[t]?.meja.find((m) => m.id === l.kelompok);
      if (!g || !lengkap(g)) return -1;
      const set = warnaSet(me.meja);
      if (!set.has(g.warna) && set.size >= 2) return MENANG;
      const dasar = set.has(g.warna) ? 50 : 200;
      return dasar + (bahaya(v, t) ? CEGAH : 0);
    }
    case 'steal_color': {
      const w = l.warna!;
      let ambil = 0;
      let rusak = 0;
      let cegah = 0;
      for (const i of lawan)
        for (const g of v.pemain[i].meja)
          if (g.warna === w) {
            ambil += g.kartu.length;
            if (lengkap(g)) {
              rusak++;
              if (bahaya(v, i)) cegah = CEGAH;
            }
          }
      if (!ambil) return -1;
      const set = warnaSet(me.meja);
      const punya = me.meja.filter((g) => g.warna === w).reduce((n, g) => n + g.kartu.length, 0);
      if (!set.has(w) && punya + ambil >= INFO_WARNA[w].ukuranSet) return set.size >= 2 ? MENANG : 150 + rusak * 20 + cegah;
      return ambil * 8 + rusak * 20 + cegah;
    }
    case 'steal_one_each': {
      const ada = lawan.filter((i) => v.pemain[i].meja.length).length;
      if (!ada) return -1;
      const cegah = lawan.some((i) => bahaya(v, i) && v.pemain[i].meja.some(lengkap)) ? CEGAH - 50 : 0;
      return 30 + ada * 10 + cegah;
    }
    case 'steal_bank_each':
      if (!lawan.some((i) => v.pemain[i].bank.length)) return -1;
      return lawan.reduce((s, i) => s + Math.max(0, ...v.pemain[i].bank.map(nilaiKartu)), 0) * 2;
    case 'strip_properties': {
      const n = v.pemain[t].meja.reduce((a, g) => a + g.kartu.length, 0);
      if (n <= 1) return -1;
      return (n - 1) * 10 + pemimpin(t) + (bahaya(v, t) ? CEGAH : 0);
    }
    case 'strip_bank': {
      const n = v.pemain[t].bank.length;
      return n > 1 ? (nilaiBank(v.pemain[t]) - 1) * 2 + pemimpin(t) : -1;
    }
    case 'swap_bank': {
      const beda = nilaiBank(v.pemain[t]) - nilaiBank(me);
      return beda > 3 ? beda * 2 : -1;
    }
    case 'charge_ten': {
      const h = hasilTagih(v, t, 10);
      return h > 0 ? h * 2.5 + pemimpin(t) : -1;
    }
    case 'force_debt':
      return 15 + pemimpin(t);
    case 'steal_hand_type': {
      const n = v.pemain[t].jumlahTangan;
      const bobot = l.jenisTangan === 'properti' ? 5 : l.jenisTangan === 'aksi' ? 4 : 2;
      return n * bobot;
    }
    case 'draw_to_seven': {
      const dapat = 7 - (me.tangan.length - 1);
      return dapat >= 2 ? dapat * 8 : -1;
    }
    case 'extra_turn':
      // Dimainkan paling akhir: begitu dimainkan, sisa peletakan giliran ini hangus.
      return 0.5;
    case 'jail':
      return 25 + pemimpin(t) * 2 + (bahaya(v, t) ? 60 : 0);
    case 'sting':
      return 300 + (bahaya(v, t) ? CEGAH : 0);
    case 'birthday':
      return lawan.reduce((s, i) => s + hasilTagih(v, i, 3 + 3 * Math.min(jumlahSet(v.pemain[i]), 2)), 0) * 2;
    case 'inflation':
      return lawan.some((i) => v.pemain[i].meja.length || v.pemain[i].bank.length) ? 40 : -1;
  }
  return -1;
}

/** Kerugian membayar dengan kartu-kartu ini. */
function rugiBayar(v: Pandangan, ids: string[]): number {
  const me = v.pemain[v.kursi];
  let r = 0;
  for (const id of ids) {
    if (me.bank.includes(id)) {
      r += nilaiKartu(id);
      continue;
    }
    const reno = me.meja.find((g) => g.renovasi === id);
    if (reno) {
      r += 8;
      continue;
    }
    const g = kelompokDari(me, id);
    r += nilaiKartu(id) + 3 + (g && lengkap(g) ? 25 : 0);
  }
  return r;
}

/** Nilai satu langkah bagi kursi ini. Makin besar makin baik. */
function nilai(v: Pandangan, l: Langkah): number {
  const me = v.pemain[v.kursi];
  const x = v.aksi;
  switch (l.jenis) {
    case 'selesai':
      return 0;
    case 'bank':
      return nilaiBankGiliran(v, l.kartu);
    case 'properti':
      return nilaiTaruh(v, l.warna);
    case 'main': {
      const n = nilaiMain(v, l.kartu, l);
      return n > 0 ? n : -1;
    }
    case 'renovasi': {
      const g = me.meja.find((m) => m.id === l.kelompok);
      return g && lengkap(g) ? 35 : 12;
    }
    case 'gantiWarna':
      return -1;
    case 'lunasi':
      return 100 - nilaiTebus(v, l.kartu, l.penerima);
    case 'pk': {
      const r = v.riwayat.find((h) => h.nomor === l.nomor);
      if (!r || r.pelaku === v.kursi) return -1;
      const c = kartu(r.kartu);
      if (c.jenis === 'sewa') return 15;
      const besar: Record<string, number> = { steal_set: 80, sting: 120, steal_color: 40, strip_properties: 40 };
      return c.jenis === 'aksi' ? (besar[c.aksi] ?? 5) : -1;
    }
    case 'buang':
      return -l.kartu.reduce((t, id) => t + nilaiPegang(v, id), 0);
    case 'tidak': {
      if (!x) return -1;
      const t = x.sasaran[x.i];
      const ancam = ancaman(v, t);
      const pakai = t === v.kursi ? ancam >= 7 : ancam >= 10;
      return pakai ? 1000 : -1000;
    }
    case 'lewat':
      return 0;
    case 'balasPK': {
      const r = v.pk && v.riwayat.find((h) => h.nomor === v.pk!.nomor);
      return r && r.pelaku === v.kursi ? 60 : -1;
    }
    case 'bayar':
      return -rugiBayar(v, l.kartu);
    case 'pilih': {
      if (!x) return 0;
      const ti = x.sasaran[x.i];
      const t = v.pemain[ti];
      let s = 0;
      if (l.properti) {
        const g = kelompokDari(t, l.properti);
        const rusak = g && lengkap(g) ? 30 + (bahaya(v, ti) ? CEGAH : 0) : 0;
        s += x.jenis === 'inflation' ? rusak + nilaiKartu(l.properti) : (g ? nilaiTaruh(v, g.warna) : 0) + rusak;
      }
      if (l.bank) s += nilaiKartu(l.bank);
      return s;
    }
    case 'bagi': {
      const g = kelompokDari(me, l.simpan);
      let s = nilaiKartu(l.simpan) + (g && lengkap(g) ? 20 : 0);
      for (const q of new Set(Object.values(l.ke))) s -= jumlahSet(v.pemain[q]) * 10 + aset(v.pemain[q]) * 0.1;
      return s;
    }
    case 'beri':
      return -nilaiKartu(l.kartu);
    case 'terima': {
      const id = v.tanya?.kartu;
      if (!id) return 0;
      if (l.cara === 'bank') return nilaiSimpan(v, id) + 0.5;
      if (l.cara === 'properti') return l.warna ? nilaiTaruh(v, l.warna) : 0;
      return nilaiMain(v, id, l);
    }
  }
}

/** Kartu aksi yang bisa langsung dipakai penerima pelunasan untuk menyerang atau menagih. */
const AKSI_RUGI = new Set<string>([
  'steal_set', 'steal_color', 'steal_one_each', 'strip_properties', 'steal_bank_each', 'strip_bank',
  'swap_bank', 'charge_ten', 'force_debt', 'steal_hand_type', 'jail', 'sting', 'birthday',
]);
/** Kartu pelunasan yang wajib masuk bank penerima (7.6). */
const WAJIB_BANK = new Set<string>(['extra_turn', 'rent_booster', 'block', 'rewind']);

/** Jumlah kartu warna w milik p di luar set lengkap. */
function sisaWarna(p: PandanganPemain, w: Warna): number {
  return p.meja.filter((g) => g.warna === w && !lengkap(g)).reduce((n, g) => n + g.kartu.length, 0);
}

/** Menambah `tambah` kartu warna w ke meja p melengkapi set warna baru. */
function melengkapi(p: PandanganPemain, w: Warna, tambah = 1): boolean {
  return !warnaSet(p.meja).has(w) && sisaWarna(p, w) + tambah >= INFO_WARNA[w].ukuranSet;
}

/**
 * Kerugian menyerahkan kartu id ke penerima q untuk melunasi Surat Utang (makin kecil makin baik).
 * Yang utama kerugian karena penerima menguat; nilai kartu bagi bot sendiri dihitung setengah.
 */
function nilaiTebus(v: Pandangan, id: string, q: number): number {
  const c = kartu(id);
  const a = idAksi(id);
  const p = v.pemain[q];
  if (a === 'inflation') return 1e6;
  const sendiri = nilaiPegang(v, id) * 0.5;
  if (c.jenis === 'uang') return c.nilai + sendiri;
  if (c.jenis === 'sewa') {
    const bisa = p.meja.some((g) => (!c.warna || c.warna.includes(g.warna)) && sewaKelompok(g) > 0);
    return (bisa ? 40 : 1) + c.nilai + sendiri;
  }
  if (c.jenis === 'aksi') {
    if (a && AKSI_RUGI.has(a)) return 40 + (c.nilai ?? 0) + sendiri;
    if (a && WAJIB_BANK.has(a)) return (c.nilai ?? 0) + sendiri;
    return 10 + (c.nilai ?? 0) + sendiri;
  }
  // Properti: penerima memilih warnanya.
  const warna: Warna[] = c.jenis === 'properti' ? [c.warna] : c.jenis === 'dwiwarna' ? [...c.warna] : p.meja.map((g) => g.warna);
  let rugi = c.nilai + 2;
  for (const w of warna) {
    if (melengkapi(p, w)) rugi = Math.max(rugi, jumlahSet(p) >= 2 ? MENANG : 80 + c.nilai);
    else if (sisaWarna(p, w)) rugi = Math.max(rugi, 15 + c.nilai);
  }
  return rugi + sendiri;
}

/** Nilai properti atau kartu bank id bagi bot saat memilih yang disimpan dari Sita Aset atau Kena Pajak. */
function nilaiSimpanBagi(v: Pandangan, id: string): number {
  const g = kelompokDari(v.pemain[v.kursi], id);
  if (!g) return nilaiKartu(id);
  return nilaiKartu(id) + (lengkap(g) ? 20 : 0) + g.kartu.length;
}

/**
 * Susun sendiri langkah bagi (Sita Aset, Kena Pajak): simpan kartu paling berharga, sisanya
 * dibagikan satu per satu, yang paling berharga dulu, ke pemain yang paling tertinggal.
 * Tidak memberi properti yang melengkapi set lawan yang sudah punya dua set lengkap.
 */
function susunBagi(v: Pandangan): Langkah | null {
  const me = v.pemain[v.kursi];
  const bankSaja = v.aksi?.jenis === 'strip_bank';
  const isi = bankSaja ? [...me.bank] : me.meja.flatMap((g) => g.kartu);
  if (!isi.length) return null;
  const urut = [...isi].sort((a, b) => nilaiSimpanBagi(v, b) - nilaiSimpanBagi(v, a) || (a < b ? -1 : 1));
  const simpan = urut[0];
  const lain = v.pemain.map((_, i) => i).filter((i) => i !== v.kursi);
  if (!lain.length) return null;
  const dapat = new Map<number, { n: number; nilai: number; warna: Map<Warna, number> }>();
  for (const q of lain) dapat.set(q, { n: 0, nilai: 0, warna: new Map() });
  const ke: Record<string, number> = {};
  for (const id of urut.slice(1)) {
    const w = bankSaja ? null : kelompokDari(me, id)!.warna;
    let terbaik = lain[0];
    let skorTerbaik = -Infinity;
    for (const q of lain) {
      const p = v.pemain[q];
      const d = dapat.get(q)!;
      let s = -(jumlahSet(p) * 10 + (aset(p) + d.nilai) * 0.5 + d.n * 6);
      if (w) {
        const tambah = (d.warna.get(w) ?? 0) + 1;
        if (melengkapi(p, w, tambah)) s -= jumlahSet(p) >= 2 ? MENANG : 40;
      }
      if (s > skorTerbaik) {
        skorTerbaik = s;
        terbaik = q;
      }
    }
    ke[id] = terbaik;
    const d = dapat.get(terbaik)!;
    d.n++;
    d.nilai += nilaiKartu(id);
    if (w) d.warna.set(w, (d.warna.get(w) ?? 0) + 1);
  }
  return { jenis: 'bagi', simpan, ke };
}

/** Pemeriksaan yang sama dengan terapkan() case 'bagi', dari pandangan sendiri. */
function bagiSah(v: Pandangan, l: Langkah): boolean {
  if (l.jenis !== 'bagi') return false;
  const me = v.pemain[v.kursi];
  const isi = v.aksi?.jenis === 'strip_bank' ? me.bank : me.meja.flatMap((g) => g.kartu);
  if (!isi.includes(l.simpan)) return false;
  const lepas = isi.filter((id) => id !== l.simpan);
  for (const id of lepas) {
    const q = l.ke[id];
    if (!Number.isInteger(q) || q === v.kursi || q < 0 || q >= v.pemain.length) return false;
  }
  return Object.keys(l.ke).every((id) => lepas.includes(id));
}

/** Kartu yang dibuang saat tangan lebih dari 7: yang paling rela dilepas. */
function pilihBuang(v: Pandangan): Langkah {
  const tangan = v.pemain[v.kursi].tangan;
  const n = tangan.length - MAKS_TANGAN;
  const urut = [...tangan].sort((a, b) => nilaiPegang(v, a) - nilaiPegang(v, b) || (a < b ? -1 : 1));
  return { jenis: 'buang', kartu: urut.slice(0, n) };
}

/**
 * Undian menahan uang (Kartu Tambahan aktif, dua set lengkap, Operasi Tangkap Tangan belum aman semua).
 * Diundi 50:50 sekali saat jumlah set lengkap berubah, lalu dipegang di `ingat`.
 */
function aturTahan(v: Pandangan, ingat: IngatanBot, benih: number): [boolean, number] {
  const n = jumlahSetOTT(v.pemain[v.kursi]);
  if (ingat.set !== n) {
    ingat.set = n;
    ingat.tahan = undefined;
  }
  if (!v.opsi.kartuTambahan || n < 2 || ottAman(v)) return [false, benih];
  if (ingat.tahan === undefined) {
    const [r, lanjut] = acakBulat(benih, 2);
    ingat.tahan = r === 0;
    benih = lanjut;
  }
  return [ingat.tahan, benih];
}

/**
 * Pilih satu langkah. `sah` adalah daftar langkah sah untuk kursi ini (langkahSah).
 * `ingat` adalah ingatan bot ini antarlangkah (satu objek per kursi).
 * Mengembalikan langkah dan keadaan pengacak berikutnya.
 */
export function pilihLangkah(v: Pandangan, sah: Langkah[], benih: number, ingat: IngatanBot = {}): [Langkah, number] {
  if (!sah.length) throw new Error('Tidak ada langkah sah.');
  const [tahan, b] = aturTahan(v, ingat, benih);
  tahanUang = tahan;
  if (v.fase === 'buang' && !v.tanya && v.giliran === v.kursi && sah.every((l) => l.jenis === 'buang')) {
    return [pilihBuang(v), b];
  }
  if (v.tanya?.jenis === 'bagi' && sah.some((l) => l.jenis === 'bagi')) {
    const l = susunBagi(v);
    if (l && bagiSah(v, l)) return [l, b];
  }
  const skor = sah.map((l) => nilai(v, l));
  const maks = Math.max(...skor);
  const terbaik = sah.filter((_, i) => skor[i] >= maks - 1e-9);
  const [j, lanjut] = acakBulat(b, terbaik.length);
  return [terbaik[j], lanjut];
}
