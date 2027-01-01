// langkahSah(keadaan, kursi): daftar langkah yang boleh diambil kursi itu sekarang.
// Calon langkah disusun dulu, lalu disaring dengan terapkan(), jadi daftar ini
// selalu sama dengan yang diterima server.
// Untuk pilihan yang kombinasinya sangat banyak (membayar, membagikan, membuang),
// daftar ini hanya berisi beberapa contoh yang sah; server tetap menerima pilihan sah lain.

import { WARNA } from './warna.js';
import { idAksi, isProperti, kartu, warnaBoleh } from './kartu.js';
import { MAKS_TANGAN, kursiDitanya, urutanLawan, type Keadaan } from './keadaan.js';
import type { Langkah, ParamAksi } from './langkah.js';
import { terapkan } from './terapkan.js';
import { asetBayar, pilihanOtomatis } from './bayar.js';
import { propertiMeja } from './efek.js';
import { pilihanPK } from './pk.js';
import { suratTerutang } from './giliran.js';

const JENIS_TANGAN = ['properti', 'uang', 'aksi'] as const;

/** Calon pilihan untuk kartu aksi atau sewa yang dimainkan kursi s. */
function paramAksi(k: Keadaan, s: number, id: string): ParamAksi[] {
  const c = kartu(id);
  const lawan = urutanLawan(k, s);
  if (c.jenis === 'sewa') return [...new Set(k.pemain[s].meja.map((g) => g.warna))].map((warna) => ({ warna }));
  if (c.jenis !== 'aksi') return [];
  switch (c.aksi) {
    case 'steal_set':
      return lawan.flatMap((t) => k.pemain[t].meja.map((g) => ({ sasaran: t, kelompok: g.id })));
    case 'steal_color':
      return WARNA.map((warna) => ({ warna }));
    case 'steal_hand_type':
      return lawan.flatMap((t) => JENIS_TANGAN.map((jenisTangan) => ({ sasaran: t, jenisTangan })));
    case 'charge_ten':
    case 'strip_properties':
    case 'strip_bank':
    case 'swap_bank':
    case 'force_debt':
    case 'jail':
    case 'sting':
      return lawan.map((sasaran) => ({ sasaran }));
    case 'block':
    case 'rewind':
    case 'rent_booster':
      return [];
    default:
      return [{}];
  }
}

function calonGiliran(k: Keadaan, s: number): Langkah[] {
  const p = k.pemain[s];
  const a: Langkah[] = [];
  if (k.fase === 'buang') {
    const n = p.tangan.length - MAKS_TANGAN;
    a.push({ jenis: 'buang', kartu: p.tangan.slice(0, n) });
    a.push({ jenis: 'buang', kartu: p.tangan.slice(-n) });
    return a;
  }
  for (const id of p.tangan) if (idAksi(id) === 'rewind') for (const r of pilihanPK(k, s)) a.push({ jenis: 'pk', kartu: id, nomor: r.nomor });
  if (k.fase === 'lunasi') {
    const penerima = [...new Set(suratTerutang(k, s).map((u) => u.pemegang!))];
    for (const id of p.tangan) for (const q of penerima) a.push({ jenis: 'lunasi', kartu: id, penerima: q });
    return a;
  }
  a.push({ jenis: 'selesai' });
  for (const id of p.tangan) {
    if (isProperti(id)) {
      for (const warna of warnaBoleh(id, WARNA)) a.push({ jenis: 'properti', kartu: id, warna });
      continue;
    }
    a.push({ jenis: 'bank', kartu: id });
    if (idAksi(id) === 'rent_booster') for (const g of p.meja) a.push({ jenis: 'renovasi', kartu: id, kelompok: g.id });
    for (const prm of paramAksi(k, s, id)) a.push({ jenis: 'main', kartu: id, ...prm });
  }
  if (k.opsi.bebasGantiWarna)
    for (const g of p.meja)
      for (const id of g.kartu) for (const warna of warnaBoleh(id, WARNA)) if (warna !== g.warna) a.push({ jenis: 'gantiWarna', kartu: id, warna });
  return a;
}

function calonJawab(k: Keadaan, s: number): Langkah[] {
  const t = k.tanya!;
  const p = k.pemain[s];
  const a: Langkah[] = [];
  switch (t.jenis) {
    case 'tidak':
      for (const id of p.tangan) if (idAksi(id) === 'block') a.push({ jenis: 'tidak', kartu: id });
      a.push({ jenis: 'lewat' });
      break;
    case 'balasPK':
      for (const id of p.tangan) if (idAksi(id) === 'rewind') a.push({ jenis: 'balasPK', kartu: id });
      a.push({ jenis: 'lewat' });
      break;
    case 'pilih': {
      const x = k.aksi!;
      const sasaran = x.sasaran[x.i];
      // Akuisisi Properti hanya properti, Rampok hanya kartu bank, Inflasi keduanya.
      const prop: (string | null)[] = x.jenis === 'steal_bank_each' ? [null] : [...propertiMeja(k, sasaran), null];
      const bank: (string | null)[] = x.jenis === 'steal_one_each' ? [null] : [...k.pemain[sasaran].bank, null];
      for (const pr of prop) for (const b of bank) a.push({ jenis: 'pilih', properti: pr, bank: b });
      break;
    }
    case 'bayar': {
      const tagihan = k.aksi!.tagihan[String(s)] ?? 0;
      for (const id of p.tangan) if (idAksi(id) === 'block') a.push({ jenis: 'tidak', kartu: id });
      a.push({ jenis: 'bayar', kartu: pilihanOtomatis(k, s, tagihan) });
      a.push({ jenis: 'bayar', kartu: asetBayar(k, s).map((x) => x.id) });
      for (const x of asetBayar(k, s)) a.push({ jenis: 'bayar', kartu: [x.id] });
      break;
    }
    case 'bagi': {
      const lain = k.pemain.map((_, i) => i).filter((i) => i !== s);
      const isi = k.aksi!.jenis === 'strip_bank' ? p.bank : propertiMeja(k, s);
      for (const simpan of isi)
        for (const q of lain) {
          const ke: Record<string, number> = {};
          for (const id of isi) if (id !== simpan) ke[id] = q;
          a.push({ jenis: 'bagi', simpan, ke });
        }
      break;
    }
    case 'beri':
      for (const id of p.bank) a.push({ jenis: 'beri', kartu: id });
      break;
    case 'terima': {
      const id = t.kartu!;
      a.push({ jenis: 'terima', cara: 'bank' });
      for (const warna of warnaBoleh(id, WARNA)) a.push({ jenis: 'terima', cara: 'properti', warna });
      for (const prm of paramAksi(k, s, id)) a.push({ jenis: 'terima', cara: 'main', ...prm });
      break;
    }
  }
  return a;
}

export function langkahSah(k: Keadaan, s: number): Langkah[] {
  if (k.fase === 'selesai') return [];
  let calon: Langkah[];
  if (k.tanya) calon = kursiDitanya(k).includes(s) ? calonJawab(k, s) : [];
  else if (s === k.giliran && !k.aksi && !k.pk) calon = calonGiliran(k, s);
  else calon = [];
  return calon.filter((l) => terapkan(k, s, l).ok);
}

/** Kursi yang sedang ditunggu langkahnya. */
export function kursiAktif(k: Keadaan): number | null {
  if (k.fase === 'selesai') return null;
  return k.tanya ? k.tanya.kursi : k.giliran;
}
