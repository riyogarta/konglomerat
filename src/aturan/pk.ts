// Peninjauan Kembali (kartu-dan-aturan.md 7.13).

import { idAksi } from './kartu.js';
import { beriKotak, urutanLawan, type Keadaan, type Simpanan } from './keadaan.js';
import { bolehRespons, punya } from './aksi.js';
import { wajibLunasi } from './giliran.js';
import { tolak } from './langkah.js';

/**
 * Aksi yang bisa dipilih PK: kartu aksi atau sewa milik lawan yang dimainkan sejak
 * giliran pemakai PK sebelumnya berakhir, sesudah Inflasi terakhir. Kartu Tidak! tidak termasuk.
 * Termasuk kartu aksi yang dimainkan penerima pelunasan Surat Utang.
 */
export function pilihanPK(k: Keadaan, s: number): Simpanan[] {
  const akhir = k.pemain[s].akhirGiliran;
  return k.riwayat.filter(
    (r) => r.nomor > k.batasPK && r.nomor > akhir && r.pelaku !== s && idAksi(r.kartu) !== 'block',
  );
}

/** PK hanya pada giliran sendiri, setelah mengambil kartu, sebagai peletakan pertama. */
export function bolehPK(k: Keadaan, s: number): boolean {
  return (
    k.opsi.kartuTambahan &&
    s === k.giliran &&
    (k.fase === 'main' || k.fase === 'lunasi') &&
    k.diletakkan === 0 &&
    !k.aksi &&
    !k.pk &&
    !k.tanya &&
    k.pemenang === null &&
    punya(k, s, 'rewind') !== null &&
    pilihanPK(k, s).length > 0
  );
}

function keluarkan(k: Keadaan, s: number, id: string): void {
  const t = k.pemain[s].tangan;
  const i = t.indexOf(id);
  if (i < 0 || idAksi(id) !== 'rewind') tolak('Pilih kartu Peninjauan Kembali di tanganmu.');
  t.splice(i, 1);
  k.transit.push(id);
}

export function mulaiPK(k: Keadaan, s: number, id: string, nomor: number): void {
  if (!bolehPK(k, s)) tolak('Peninjauan Kembali hanya bisa dimainkan sebagai kartu pertama yang kamu letakkan.');
  if (!pilihanPK(k, s).some((r) => r.nomor === nomor)) tolak('Aksi itu tidak bisa dipilih.');
  keluarkan(k, s, id);
  k.diletakkan++;
  k.pk = { pemakai: s, nomor, kartu: [id], antre: pemegangPK(k, s) };
  k.log.push(`@${s} memainkan Peninjauan Kembali.`);
  lanjutPK(k);
}

/**
 * Pemain lain yang punya PK dan boleh memakainya sekarang. Mereka ditanya bersamaan;
 * yang tidak punya tidak ditanya apa-apa (7.13). Batas 15 detik diatur server.
 */
export function pemegangPK(k: Keadaan, s: number): number[] {
  return urutanLawan(k, s).filter((c) => punya(k, c, 'rewind') !== null && bolehRespons(k, c));
}

/** Kalau masih ada pemegang PK yang belum menjawab, tunggu. Kalau tidak, PK selesai. */
function lanjutPK(k: Keadaan): void {
  const pk = k.pk!;
  if (pk.antre.length) {
    k.tanya = { kursi: pk.antre[0], jenis: 'balasPK', kartu: null, dari: null };
    return;
  }
  selesaiPK(k);
}

export function balasPK(k: Keadaan, s: number, id: string): void {
  if (!bolehRespons(k, s)) tolak('Kamu sudah meletakkan 3 kartu.');
  keluarkan(k, s, id);
  if (s === k.giliran) k.diletakkan++;
  const pk = k.pk!;
  pk.kartu.push(id);
  pk.antre = pemegangPK(k, s);
  k.tanya = null;
  k.log.push(`@${s} membalas dengan Peninjauan Kembali.`);
  lanjutPK(k);
}

export function lewatPK(k: Keadaan, s: number): void {
  k.pk!.antre = k.pk!.antre.filter((c) => c !== s);
  k.tanya = null;
  lanjutPK(k);
}

/** Jumlah PK ganjil: permainan mundur. Genap: tidak terjadi apa-apa. Semua kartu PK dibuang. */
function selesaiPK(k: Keadaan): void {
  const pk = k.pk!;
  k.pk = null;
  k.tanya = null;
  k.transit = k.transit.filter((id) => !pk.kartu.includes(id));
  if (pk.kartu.length % 2 === 0) {
    k.buangan.push(...pk.kartu);
    return;
  }
  mundur(k, pk.nomor, pk.kartu, pk.pemakai);
}

/**
 * Seluruh permainan kembali ke keadaan tepat sebelum aksi itu. Kartu aksi yang dibatalkan
 * dan semua kartu PK masuk buangan. Dek tidak dikocok ulang.
 *
 * Aksi biasa: pelaku melanjutkan gilirannya tanpa mengambil kartu, dan aksi yang batal
 * tetap dihitung sebagai satu kartu yang diletakkan.
 *
 * Aksi dari pelunasan Surat Utang: keadaan sebelum aksi itu adalah giliran pemain yang
 * melunasi, dengan Surat Utang sudah lunas dan pelunasannya sudah dihitung meletakkan kartu.
 * Giliran itu dilanjutkan; tidak ada peletakan tambahan bagi siapa pun.
 */
function mundur(k: Keadaan, nomor: number, kartuPK: string[], pemakai: number): void {
  const r = k.riwayat.find((x) => x.nomor === nomor)!;
  const lama = JSON.parse(r.keadaan) as Keadaan;
  const buang = new Set([...kartuPK, r.kartu]);
  const saring = (a: string[]) => a.filter((id) => !buang.has(id));
  lama.dek = saring(lama.dek);
  lama.buangan = saring(lama.buangan);
  lama.transit = saring(lama.transit);
  for (const p of lama.pemain) {
    p.tangan = saring(p.tangan);
    p.bank = saring(p.bank);
  }
  lama.buangan.push(...buang);
  lama.riwayat = k.riwayat.filter((x) => x.nomor < nomor);
  lama.log = [...k.log, `Permainan mundur ke sebelum @${r.pelaku} memainkan kartunya.`];
  lama.nomorGiliran = k.nomorGiliran + 1;
  lama.aksi = null;
  lama.pk = null;
  lama.tanya = null;
  if (r.lunasan) {
    lama.fase = wajibLunasi(lama, lama.giliran) ? 'lunasi' : 'main';
  } else {
    lama.diletakkan++;
    lama.fase = 'main';
  }
  // Kotak pemberitahuan dari kejadian yang dibatalkan ikut hilang; kotak dari kejadian sebelum
  // kartu yang ditinjau tetap. Pemain yang gilirannya terhapus (sesudah giliran yang dilanjutkan
  // sampai giliran pemakai PK) diberi tahu.
  const batasKotak = lama.nomorKotak ?? 0;
  lama.kotak = (k.kotak ?? []).filter((x) => x.nomor <= batasKotak);
  lama.nomorKotak = k.nomorKotak ?? 0;
  const n = k.pemain.length;
  if (lama.giliran !== k.giliran)
    for (let i = (lama.giliran + 1) % n, j = 0; j < n; i = (i + 1) % n, j++) {
      // Pemain yang gilirannya hanya dilewati karena penjara tetap dilewati lagi, jadi tidak diberi tahu.
      if (i !== pemakai && i !== lama.giliran && lama.pemain[i].penjara === 0)
        beriKotak(lama, i, `@${pemakai} memainkan Peninjauan Kembali! Permainan mundur ke sebelum @${r.pelaku} memainkan kartunya, dan giliranmu terhapus.`);
      if (i === k.giliran) break;
    }
  Object.assign(k, lama);
}
