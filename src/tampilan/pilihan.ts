// Mengubah langkah sah menjadi tombol untuk layar. Murni: tanpa DOM, supaya bisa dites.
// Layar tidak pernah membuat langkah sendiri untuk giliran biasa; tombol hanya muncul
// kalau langkahnya ada di daftar langkah sah (kartu-dan-aturan.md 8: layar hanya menawarkan langkah sah).
// Pengecualian: membayar, membagikan, dan membuang punya banyak kombinasi, jadi layar menyusun
// pilihannya sendiri dan server yang memeriksa.

import { kartu } from '../aturan/kartu.js';
import { INFO_WARNA, type Warna } from '../aturan/warna.js';
import { sewaKelompok } from '../aturan/meja.js';
import type { Langkah, ParamAksi } from '../aturan/langkah.js';
import type { Pandangan, PandanganAksi } from '../bot/pandangan.js';

export interface Pilihan {
  label: string;
  langkah: Langkah;
  /** Tombol utama (jingga). */
  utama: boolean;
}

const nw = (w: Warna) => INFO_WARNA[w].nama;
const JENIS_TANGAN: Record<string, string> = { properti: 'properti', uang: 'uang', aksi: 'kartu aksi' };

/** Sewa yang bisa ditagih kursi ini untuk warna w: kelompok dengan sewa tertinggi (7.9). */
export function sewaWarna(v: Pandangan, w: Warna): number {
  const grup = v.pemain[v.kursi].meja.filter((g) => g.warna === w);
  return grup.reduce((m, g) => Math.max(m, sewaKelompok(g)), 0);
}

function namaKelompok(v: Pandangan, pemilik: number, id: number): string {
  const g = v.pemain[pemilik].meja.find((x) => x.id === id);
  return g ? nw(g.warna) : 'kelompok';
}

const lawanDari = (v: Pandangan) => v.pemain.map((_, i) => i).filter((i) => i !== v.kursi);
const gabung = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} dan ${a[a.length - 1]}` : a[0] ?? '');

/** Jumlah properti warna w milik kursi s yang ikut terambil Akuisisi Warna (serbaguna ikut kalau Bebas Ganti Warna aktif, 7.7). */
function jumlahWarna(v: Pandangan, s: number, w: Warna): number {
  let n = 0;
  for (const g of v.pemain[s].meja) {
    if (g.warna === w) n += g.kartu.length;
    else if (v.opsi.bebasGantiWarna)
      n += g.kartu.filter((id) => {
        const c = kartu(id);
        return c.jenis === 'bebas' || (c.jenis === 'dwiwarna' && c.warna.includes(w));
      }).length;
  }
  return n;
}

/** Pemilik properti warna w di antara lawan beserta jumlahnya, misalnya "Rani 2, Dimas 1" (Revisi 2 nomor 12). */
export function pemilikWarna(v: Pandangan, w: Warna): string {
  return lawanDari(v)
    .map((t) => ({ t, n: jumlahWarna(v, t, w) }))
    .filter((x) => x.n > 0)
    .map((x) => `${v.pemain[x.t].nama} ${x.n}`)
    .join(', ');
}

/** Properti warna w di meja sendiri, misalnya " (punyamu 2 dari 3)". Kosong kalau belum punya. */
function punyaku(v: Pandangan, w: Warna): string {
  const n = v.pemain[v.kursi].meja.filter((g) => g.warna === w).reduce((a, g) => a + g.kartu.length, 0);
  return n ? ` (punyamu ${n} dari ${INFO_WARNA[w].ukuranSet})` : '';
}

/** Lawan bisa ditagih: punya harta untuk membayar, atau Surat Utang yang masih bisa diterbitkan. */
export function bisaDitagih(v: Pandangan, t: number): boolean {
  const p = v.pemain[t];
  return p.bank.length > 0 ||
    p.meja.some((g) => !!g.renovasi || g.kartu.some((id) => kartu(id).jenis !== 'bebas')) ||
    v.surat.some((u) => u.pemilik === t && u.pemegang === null);
}

const jumlahProperti = (v: Pandangan, t: number) => v.pemain[t].meja.reduce((a, g) => a + g.kartu.length, 0);

/**
 * Pilihan yang pasti sia-sia menurut yang terlihat semua orang (Revisi 2 nomor 11), misalnya Razia
 * ke lawan yang tangannya kosong. Hanya untuk layar; modul aturan tetap menerimanya.
 * Razia ke jenis kartu yang ternyata tidak ada tetap ditawarkan, karena isi tangan tidak terlihat.
 */
export function siaSia(v: Pandangan, id: string, p: ParamAksi): boolean {
  const c = kartu(id);
  const lawan = lawanDari(v);
  if (c.jenis === 'sewa') return !lawan.some((t) => bisaDitagih(v, t));
  if (c.jenis !== 'aksi') return false;
  const t = p.sasaran;
  const q = t === undefined ? null : v.pemain[t];
  switch (c.aksi) {
    case 'steal_hand_type':
      return !!q && q.jumlahTangan === 0;
    case 'charge_ten':
      return t !== undefined && !bisaDitagih(v, t);
    case 'birthday':
      return !lawan.some((x) => bisaDitagih(v, x));
    case 'strip_properties':
      return t !== undefined && jumlahProperti(v, t) <= 1;
    case 'strip_bank':
      return !!q && q.bank.length <= 1;
    case 'swap_bank':
      return !!q && q.bank.length === 0;
    case 'steal_one_each':
      return !lawan.some((x) => jumlahProperti(v, x) > 0);
    case 'steal_bank_each':
      return !lawan.some((x) => v.pemain[x].bank.length > 0);
    case 'draw_to_seven':
      return v.pemain[v.kursi].tangan.filter((x) => x !== id).length >= 7;
    default:
      return false;
  }
}

/**
 * Alasan kartu aksi atau sewa tidak bisa dimainkan efeknya pada giliran sendiri (Revisi 2 nomor 15).
 * Dipakai setelah alasan umum (bukan giliranmu, sudah 3 kartu, dan sebagainya) diperiksa layar.
 */
export function alasanKartu(v: Pandangan, id: string): string {
  const c = kartu(id);
  const aku = v.pemain[v.kursi];
  if (c.jenis === 'sewa') {
    const w = c.warna;
    if (w && !aku.meja.some((g) => w.includes(g.warna) && sewaKelompok(g) > 0))
      return `Kamu belum punya properti ${nw(w[0])} atau ${nw(w[1])} yang bisa ditagih sewanya.`;
    if (!w && !aku.meja.some((g) => sewaKelompok(g) > 0)) return 'Kamu belum punya properti yang bisa ditagih sewanya.';
    return 'Tidak ada lawan yang bisa membayar: hartanya kosong dan semua Surat Utangnya sudah dipegang pemain lain.';
  }
  if (c.jenis !== 'aksi') return 'Kartu ini belum bisa dipakai sekarang.';
  switch (c.aksi) {
    case 'steal_set':
      return 'Belum ada lawan dengan set lengkap.';
    case 'steal_color':
    case 'steal_one_each':
      return 'Belum ada lawan yang punya properti.';
    case 'steal_bank_each':
      return 'Bank semua lawan masih kosong.';
    case 'strip_properties':
      return 'Belum ada lawan dengan lebih dari satu properti.';
    case 'strip_bank':
      return 'Belum ada lawan dengan lebih dari satu kartu di bank.';
    case 'swap_bank':
      return aku.bank.length ? 'Bank semua lawan masih kosong.' : 'Bankmu masih kosong. Tukar Paksa hanya bisa dimainkan kalau bankmu berisi.';
    case 'charge_ten':
    case 'birthday':
      return 'Tidak ada lawan yang bisa membayar: hartanya kosong dan semua Surat Utangnya sudah dipegang pemain lain.';
    case 'force_debt':
      return 'Semua Surat Utang lawan sudah dipegang pemain lain.';
    case 'steal_hand_type':
      return 'Tangan semua lawan kosong.';
    case 'rent_booster':
      return aku.meja.length ? 'Semua warna propertimu sudah punya Renovasi.' : 'Belum ada kelompok properti di mejamu untuk dipasangi Renovasi.';
    case 'sting':
      return 'Belum ada lawan dengan dua set lengkap dan uang di bank.';
    case 'draw_to_seven':
      return 'Tanganmu masih 7 kartu atau lebih setelah kartu ini dimainkan.';
    case 'rewind':
      return v.diletakkan > 0
        ? 'Peninjauan Kembali hanya bisa menjadi kartu pertama yang kamu letakkan di giliranmu.'
        : 'Belum ada aksi lawan yang bisa ditinjau.';
    case 'inflation':
      return 'Inflasi tidak bisa dimainkan atau disimpan di bank.';
    case 'block':
      return 'Tidak! dipakai saat lawan mengenaimu.';
    default:
      return 'Kartu ini belum bisa dipakai sekarang.';
  }
}

/** Label satu langkah. Kartu yang dimaksud diketahui dari langkahnya. */
export function labelLangkah(v: Pandangan, l: Langkah): string {
  const nama = (s: number) => v.pemain[s]?.nama ?? '?';
  switch (l.jenis) {
    case 'bank': {
      const c = kartu(l.kartu);
      return `Simpan ke bank, ${c.nilai ?? 0} Keping`;
    }
    case 'properti': {
      const c = kartu(l.kartu);
      return c.jenis === 'properti' ? 'Letakkan di meja' : `Letakkan sebagai ${nw(l.warna)}${punyaku(v, l.warna)}`;
    }
    case 'gantiWarna':
      return `Ganti warna menjadi ${nw(l.warna)}${punyaku(v, l.warna)}`;
    case 'renovasi':
      return `Pasang di ${namaKelompok(v, v.kursi, l.kelompok)}`;
    case 'lunasi':
      return `Tebus Surat Utang kepada ${nama(l.penerima)}`;
    case 'pk': {
      const r = v.riwayat.find((x) => x.nomor === l.nomor);
      return r ? `Tinjau ${kartu(r.kartu).nama} dari ${nama(r.pelaku)}` : 'Tinjau aksi ini';
    }
    case 'selesai':
      return 'Selesai';
    case 'tidak':
      return 'Pakai Tidak!';
    case 'balasPK':
      return 'Batalkan dengan Peninjauan Kembali';
    case 'lewat':
      return v.tanya?.jenis === 'balasPK' ? 'Biarkan' : 'Terima saja';
    case 'beri':
      return `Berikan ${kartu(l.kartu).nama}`;
    case 'terima':
      if (l.cara === 'bank') return 'Simpan ke bank';
      if (l.cara === 'properti') {
        const c = kartu(v.tanya?.kartu ?? '');
        return c.jenis === 'properti' ? 'Letakkan di meja' : `Letakkan sebagai ${nw(l.warna!)}${punyaku(v, l.warna!)}`;
      }
      return labelAksi(v, v.tanya?.kartu ?? '', l);
    case 'main':
      return labelAksi(v, l.kartu, l);
    case 'pilih':
    case 'bayar':
    case 'bagi':
    case 'buang':
      return 'Kirim';
  }
}

function labelAksi(v: Pandangan, id: string, p: { sasaran?: number; warna?: Warna; kelompok?: number; jenisTangan?: string }): string {
  const c = kartu(id);
  const nama = (s: number) => v.pemain[s]?.nama ?? '?';
  if (c.jenis === 'sewa' && p.warna) {
    const n = sewaWarna(v, p.warna) * (c.ganda ? 2 : 1);
    return `Tagih ${nw(p.warna)}${punyaku(v, p.warna)}: ${n} Keping`;
  }
  if (p.kelompok !== undefined && p.sasaran !== undefined) {
    const g = v.pemain[p.sasaran]?.meja.find((x) => x.id === p.kelompok);
    return `Ambil set ${namaKelompok(v, p.sasaran, p.kelompok)} milik ${nama(p.sasaran)}${g ? `, ${g.kartu.length} kartu` : ''}`;
  }
  if (p.jenisTangan && p.sasaran !== undefined) return `Cari ${JENIS_TANGAN[p.jenisTangan]} di tangan ${nama(p.sasaran)}`;
  if (p.warna) {
    const siapa = pemilikWarna(v, p.warna);
    return `Ambil semua ${nw(p.warna)}${siapa ? `: ${siapa}` : ''}`;
  }
  if (p.sasaran !== undefined) return `${c.nama}: ${nama(p.sasaran)}`;
  return 'Pakai kartu ini';
}

/** Kartu yang disentuh sebuah langkah, untuk mengelompokkan tombol per kartu. */
export function kartuLangkah(l: Langkah): string | null {
  return 'kartu' in l && typeof l.kartu === 'string' ? l.kartu : null;
}

/** Urutan tombol dalam satu lembar kartu: yang memakai efek dulu, bank terakhir. */
const URUT: Partial<Record<Langkah['jenis'], number>> = {
  lunasi: 0, pk: 1, properti: 2, gantiWarna: 2, main: 3, renovasi: 3, bank: 9,
};

/** Tombol untuk satu kartu di tangan (atau di meja, untuk Bebas Ganti Warna) pada giliran sendiri. */
export function pilihanKartu(v: Pandangan, sah: Langkah[], id: string): Pilihan[] {
  const milik = sah.filter((l) => kartuLangkah(l) === id && l.jenis !== 'buang' && l.jenis !== 'tidak' && l.jenis !== 'balasPK' && l.jenis !== 'beri' &&
    !(l.jenis === 'main' && siaSia(v, l.kartu, l)));
  milik.sort((a, b) => (URUT[a.jenis] ?? 5) - (URUT[b.jenis] ?? 5));
  const c = kartu(id);
  return milik.map((l) => ({
    label: labelLangkah(v, l),
    langkah: l,
    // Uang: tombol bank yang utama. Kartu lain: tombol bank abu-abu, seperti mockup-meja.html.
    utama: l.jenis !== 'bank' || c.jenis === 'uang',
  }));
}

/** Tombol untuk pertanyaan yang tidak butuh memilih kartu (Tidak!, PK, menerima pelunasan). */
export function pilihanJawab(v: Pandangan, sah: Langkah[]): Pilihan[] {
  const t = v.tanya;
  if (!t) return [];
  const a = sah.filter((l) => ['tidak', 'balasPK', 'lewat', 'terima'].includes(l.jenis) &&
    !(l.jenis === 'terima' && l.cara === 'main' && t.kartu && siaSia(v, t.kartu, l)));
  // Satu tombol Tidak! cukup walaupun punya beberapa kartu Tidak!.
  const unik: Langkah[] = [];
  for (const l of a) if (!unik.some((x) => x.jenis === l.jenis && (l.jenis === 'tidak' || l.jenis === 'balasPK'))) unik.push(l);
  return unik.map((l) => ({ label: labelLangkah(v, l), langkah: l, utama: l.jenis !== 'lewat' }));
}

/**
 * Yang diincar kartu yang sedang berjalan, dari sisi kursi ini (Revisi 2 nomor 9). Hanya memakai data
 * yang terlihat semua orang: warna, set, jenis kartu, tagihan, isi bank dan meja. Isi tangan tidak pernah disebut.
 * Untuk sasaran: "Jeff Besok mengincar properti Merah milikmu." Untuk pelaku yang ditanya membalas: "Kamu mengincar ...".
 */
export function incaran(v: Pandangan, x: PandanganAksi): string {
  const t = x.sasaran[x.i];
  const aku = t === v.kursi;
  const namaT = v.pemain[t]?.nama ?? '?';
  const siapa = aku ? v.pemain[x.pelaku]?.nama ?? '?' : 'Kamu';
  /** Kata benda milik sasaran: "bankmu" atau "bank Rani". */
  const punya = (benda: string) => (aku ? `${benda}mu` : `${benda} ${namaT}`);
  const korban = aku ? 'kamu' : namaT;
  const q = v.pemain[t];
  const keping = (ids: string[]) => ids.reduce((a, id) => a + (kartu(id).nilai ?? 0), 0);
  switch (x.jenis) {
    case 'sewa':
      return `${siapa} menagih sewa ${nw(x.warna!)}${x.ganda ? ' ganda' : ''} ${x.tagihan[String(t)] ?? 0} Keping.`;
    case 'charge_ten':
      return `${siapa} menagih 10 Keping.`;
    case 'birthday':
      return `${siapa} menagih ${x.tagihan[String(t)] ?? 0} Keping dan satu kartu dari bank.`;
    case 'steal_color': {
      const n = q ? q.meja.filter((g) => g.warna === x.warna).reduce((a, g) => a + g.kartu.length, 0) : 0;
      return `${siapa} mengincar properti ${nw(x.warna!)} ${aku ? 'milikmu' : `milik ${namaT}`}${n ? ` (${n} kartu)` : ''}.`;
    }
    case 'steal_set': {
      const g = q?.meja.find((m) => m.id === x.kelompok);
      const isi = g ? `, ${g.kartu.length} kartu${g.renovasi ? ' beserta Renovasinya' : ''}` : '';
      return `${siapa} mengincar set ${g ? nw(g.warna) : 'lengkap'} ${aku ? 'milikmu' : `milik ${namaT}`}${isi}.`;
    }
    case 'steal_one_each':
      return x.pilihProperti ? `${siapa} mengincar ${kartu(x.pilihProperti).nama} ${aku ? 'milikmu' : `milik ${namaT}`}.` : `${siapa} mengincar satu properti ${aku ? 'milikmu' : `milik ${namaT}`}.`;
    case 'steal_bank_each':
      return x.pilihBank ? `${siapa} mengincar ${kartu(x.pilihBank).nilai ?? 0} Keping dari ${punya('bank')}.` : `${siapa} mengincar satu kartu dari ${punya('bank')}.`;
    case 'steal_hand_type':
      return `${siapa} mengincar semua kartu ${JENIS_TANGAN[x.jenisTangan ?? ''] ?? x.jenisTangan} di ${punya('tangan')}.`;
    case 'strip_properties':
      return `${siapa} menyita ${punya('properti')}: hanya satu yang boleh disimpan, sisanya dibagikan.`;
    case 'strip_bank':
      return `${siapa} memajaki ${punya('bank')}: hanya satu kartu yang boleh disimpan, sisanya dibagikan.`;
    case 'swap_bank': {
      const a = v.pemain[x.pelaku];
      return `${siapa} ingin menukar ${punya('bank')} (${keping(q?.bank ?? [])} Keping) dengan ${aku ? `bank ${a?.nama ?? '?'}` : 'bankmu'} (${keping(a?.bank ?? [])} Keping).`;
    }
    case 'force_debt':
      return `${siapa} mengincar satu Surat Utang ${aku ? 'milikmu' : `milik ${namaT}`}.`;
    case 'jail':
      return `${siapa} ingin memasukkan ${korban} ke penjara: satu giliran dilewati.`;
    case 'sting':
      return `${siapa} mengincar semua ${punya('harta')}: properti, bank, dan kartu di tangan dibuang, lalu masuk penjara.`;
    default:
      return '';
  }
}

/** Kalimat penjelasan pertanyaan yang sedang menunggu kursi ini. */
export function judulTanya(v: Pandangan): string {
  const t = v.tanya;
  if (!t) return '';
  const x = v.aksi;
  const nama = (s: number | null | undefined) => (s === null || s === undefined ? '?' : v.pemain[s]?.nama ?? '?');
  const namaKartu = x ? kartu(x.kartu).nama : '';
  switch (t.jenis) {
    case 'tidak': {
      if (!x) return 'Kartu Tidak! dimainkan.';
      // Pelaku ditanya membalas: sasarannya baru saja menangkis.
      if (x.pelaku === v.kursi) return `${nama(x.sasaran[x.i])} memakai Tidak! untuk menangkis ${namaKartu}. ${incaran(v, x)}`.trim();
      return `${nama(x.pelaku)} memainkan ${namaKartu} kepadamu. ${incaran(v, x)}`.trim();
    }
    case 'balasPK':
      return v.pk ? `${nama(v.pk.pemakai)} memainkan Peninjauan Kembali.` : 'Peninjauan Kembali dimainkan.';
    case 'bayar': {
      const n = x?.tagihan[String(v.kursi)] ?? 0;
      const sewa = x?.jenis === 'sewa' && x.warna ? `, sewa ${nw(x.warna)}${x.ganda ? ' ganda' : ''},` : '';
      return `${nama(x?.pelaku)} menagihmu ${n} Keping${sewa} lewat ${namaKartu}.`;
    }
    case 'pilih':
      return x?.jenis === 'inflation'
        ? `Pilih yang ditarik dari ${nama(x.sasaran[x.i])}.`
        : `Pilih yang kamu ambil dari ${nama(x?.sasaran[x.i])}.`;
    case 'bagi':
      return x?.jenis === 'strip_bank'
        ? `${nama(x.pelaku)} memainkan Kena Pajak. Simpan satu kartu bank, bagikan sisanya.`
        : `${nama(x?.pelaku)} memainkan Sita Aset. Simpan satu properti, bagikan sisanya.`;
    case 'beri':
      return `Ulang Tahun ${nama(x?.pelaku)}. Berikan satu kartu dari bankmu.`;
    case 'terima':
      return `${nama(t.dari)} menebus Surat Utang dengan kartu ini. Mau diapakan?`;
  }
}
