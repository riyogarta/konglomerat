// terapkan(keadaan, kursi, langkah): keadaan baru, atau penolakan dengan alasan.
// Keadaan masukan tidak pernah diubah.

import { INFO_WARNA, WARNA } from './warna.js';
import { idAksi, isProperti, kartu, nilaiKartu, warnaBoleh } from './kartu.js';
import { MAKS_LETAK, MAKS_TANGAN, kursiDitanya, salin, type Fase, type Keadaan } from './keadaan.js';
import { Tolak, tolak, type Hasil, type Langkah } from './langkah.js';
import { bolehRespons, mulaiAksi, proses, sasaranSelesai, selesaiRantai } from './aksi.js';
import { beriUlangTahun, catat, catatBayar, inflasiTerbuang, propertiMeja } from './efek.js';
import { cekPilihanBayar, lakukanBayar, nilaiPilihan, rincianBayar } from './bayar.js';
import { cariKartu, lepasProperti, lepasSatu, periksaMenang, susunWarna, taruhKelompok, taruhProperti } from './meja.js';
import { akhiriPeletakan, pindahGiliran, setelahLunasi } from './giliran.js';
import { balasPK, lewatPK, mulaiPK } from './pk.js';

/** Kartu yang wajib masuk bank kalau diterima lewat pelunasan (7.6). */
const WAJIB_BANK = new Set(['extra_turn', 'rent_booster', 'block', 'rewind']);

export function terapkan(k0: Keadaan, s: number, l: Langkah): Hasil {
  const k = salin(k0);
  try {
    jalankan(k, s, l);
    return { ok: true, keadaan: k };
  } catch (e) {
    if (e instanceof Tolak) return { ok: false, alasan: e.message };
    throw e;
  }
}

function keluarkan(k: Keadaan, s: number, id: string): void {
  const t = k.pemain[s].tangan;
  const i = t.indexOf(id);
  if (i < 0) tolak('Kartu itu tidak ada di tanganmu.');
  t.splice(i, 1);
}

function cekGiliran(k: Keadaan, s: number, fase: Fase[] = ['main']): void {
  if (s !== k.giliran) tolak('Tunggu giliranmu.');
  if (k.tanya || k.aksi || k.pk) tolak('Tunggu sampai kartu yang sedang berjalan selesai.');
  if (!fase.includes(k.fase)) {
    if (k.fase === 'lunasi') tolak('Lunasi dulu Surat Utangmu.');
    if (k.fase === 'buang') tolak('Buang kartu dulu sampai tersisa 7.');
    tolak('Belum saatnya.');
  }
}

function cekLetak(k: Keadaan): void {
  if (k.diletakkan >= MAKS_LETAK) tolak('Kamu sudah meletakkan 3 kartu.');
}

function jalankan(k: Keadaan, s: number, l: Langkah): void {
  if (k.fase === 'selesai') tolak('Permainan sudah selesai.');
  if (!Number.isInteger(s) || s < 0 || s >= k.pemain.length) tolak('Kursi tidak dikenal.');
  const p = k.pemain[s];
  const tanya = k.tanya && kursiDitanya(k).includes(s) ? k.tanya : null;
  const harusTanya = (jenis: string, pesan: string) => {
    if (!tanya || tanya.jenis !== jenis) tolak(pesan);
  };

  switch (l.jenis) {
    case 'bank': {
      cekGiliran(k, s);
      cekLetak(k);
      if (!p.tangan.includes(l.kartu)) tolak('Kartu itu tidak ada di tanganmu.');
      if (isProperti(l.kartu)) tolak('Properti tidak pernah masuk bank.');
      if (kartu(l.kartu).nilai === null) tolak('Inflasi tidak bisa disimpan di bank.');
      keluarkan(k, s, l.kartu);
      p.bank.push(l.kartu);
      k.diletakkan++;
      const cb = kartu(l.kartu);
      k.log.push(cb.jenis === 'uang' ? `@${s} menyimpan ${cb.nama} di bank.` : `@${s} menyimpan ${cb.nama} di bank sebagai ${cb.nilai} Keping.`);
      return;
    }
    case 'properti': {
      cekGiliran(k, s);
      cekLetak(k);
      if (!p.tangan.includes(l.kartu)) tolak('Kartu itu tidak ada di tanganmu.');
      if (!isProperti(l.kartu)) tolak('Kartu ini bukan properti.');
      if (!warnaBoleh(l.kartu, WARNA).includes(l.warna)) tolak('Warna itu tidak bisa dipilih untuk kartu ini.');
      keluarkan(k, s, l.kartu);
      taruhProperti(k, s, l.kartu, l.warna);
      k.diletakkan++;
      const cp = kartu(l.kartu);
      k.log.push(cp.jenis === 'properti' ? `@${s} meletakkan ${cp.nama}.` : `@${s} meletakkan ${cp.nama} sebagai ${INFO_WARNA[l.warna].nama}.`);
      periksaMenang(k);
      return;
    }
    case 'main': {
      cekGiliran(k, s);
      cekLetak(k);
      if (!p.tangan.includes(l.kartu)) tolak('Kartu itu tidak ada di tanganmu.');
      const { jenis: _j, kartu: id, ...param } = l;
      mulaiAksi(k, s, id, param, false);
      return;
    }
    case 'renovasi': {
      cekGiliran(k, s);
      cekLetak(k);
      if (!p.tangan.includes(l.kartu) || idAksi(l.kartu) !== 'rent_booster') tolak('Pilih kartu Renovasi di tanganmu.');
      const g = p.meja.find((m) => m.id === l.kelompok);
      if (!g) tolak('Pilih salah satu kelompok propertimu.');
      if (p.meja.some((m) => m.warna === g.warna && m.renovasi)) tolak('Kamu sudah punya Renovasi di warna ini.');
      keluarkan(k, s, l.kartu);
      g.renovasi = l.kartu;
      susunWarna(k, s, g.warna);
      k.diletakkan++;
      k.log.push(`@${s} memasang Renovasi di ${INFO_WARNA[g.warna].nama}.`);
      return;
    }
    case 'gantiWarna': {
      if (!k.opsi.bebasGantiWarna) tolak('Warna kartu ini sudah terkunci.');
      cekGiliran(k, s, ['main', 'lunasi']);
      const g = cariKartu(p, l.kartu);
      if (!g) tolak('Kartu itu tidak ada di mejamu.');
      const c = kartu(l.kartu);
      if (c.jenis !== 'dwiwarna' && c.jenis !== 'bebas') tolak('Hanya kartu serbaguna yang bisa diganti warnanya.');
      if (l.warna === g.warna || !warnaBoleh(l.kartu, WARNA).includes(l.warna)) tolak('Pilih warna lain yang ada di kartu ini.');
      const r = lepasSatu(k, s, l.kartu);
      taruhKelompok(k, s, l.warna, [l.kartu], r.renovasi);
      periksaMenang(k);
      return;
    }
    case 'lunasi': {
      cekGiliran(k, s, ['lunasi']);
      cekLetak(k);
      const u = k.surat.find((x) => x.pemilik === s && x.pemegang === l.penerima);
      if (!u) tolak('Kamu tidak berutang kepada pemain itu.');
      if (!p.tangan.includes(l.kartu)) tolak('Kartu itu tidak ada di tanganmu.');
      if (idAksi(l.kartu) === 'inflation') tolak('Inflasi tidak bisa dipakai melunasi Surat Utang.');
      keluarkan(k, s, l.kartu);
      k.diletakkan++;
      u.pemegang = null;
      k.transit.push(l.kartu);
      k.tanya = { kursi: l.penerima, jenis: 'terima', kartu: l.kartu, dari: s };
      k.log.push(`@${s} melunasi satu Surat Utang kepada @${l.penerima} dengan ${kartu(l.kartu).nama}.`);
      return;
    }
    case 'terima': {
      harusTanya('terima', 'Tidak ada kartu pelunasan untukmu.');
      const id = tanya!.kartu!;
      const c = kartu(id);
      if (l.cara === 'main') {
        if (c.jenis !== 'aksi' && c.jenis !== 'sewa') tolak('Kartu ini tidak bisa dipakai efeknya.');
        if (c.jenis === 'aksi' && WAJIB_BANK.has(c.aksi)) tolak('Kartu ini wajib masuk bank.');
        k.tanya = null;
        const { jenis: _j, cara: _c, ...param } = l;
        mulaiAksi(k, s, id, param, true);
        return;
      }
      if (l.cara === 'bank') {
        if (isProperti(id)) tolak('Properti tidak pernah masuk bank.');
        k.transit = k.transit.filter((x) => x !== id);
        p.bank.push(id);
      } else {
        if (!isProperti(id)) tolak('Kartu ini bukan properti.');
        if (!l.warna || !warnaBoleh(id, WARNA).includes(l.warna)) tolak('Pilih warna untuk kartu ini.');
        k.transit = k.transit.filter((x) => x !== id);
        taruhProperti(k, s, id, l.warna);
      }
      k.tanya = null;
      periksaMenang(k);
      setelahLunasi(k);
      return;
    }
    case 'pk':
      cekGiliran(k, s, ['main', 'lunasi']);
      mulaiPK(k, s, l.kartu, l.nomor);
      return;
    case 'selesai':
      cekGiliran(k, s);
      akhiriPeletakan(k, false);
      return;
    case 'buang': {
      if (s !== k.giliran || k.fase !== 'buang') tolak('Belum saatnya membuang kartu.');
      const perlu = p.tangan.length - MAKS_TANGAN;
      if (l.kartu.length !== perlu || new Set(l.kartu).size !== perlu) tolak(`Buang tepat ${perlu} kartu.`);
      for (const id of l.kartu) keluarkan(k, s, id);
      for (const id of l.kartu) {
        if (idAksi(id) === 'inflation') inflasiTerbuang(k, id);
        else k.buangan.push(id);
      }
      pindahGiliran(k, k.lagi);
      return;
    }
    case 'tidak': {
      // Untuk tagihan, tombol Tidak! sasaran ada di layar pembayaran (7.10).
      const diBayar = tanya?.jenis === 'bayar';
      if (!diBayar) harusTanya('tidak', 'Belum saatnya memakai Tidak!.');
      if (idAksi(l.kartu) !== 'block') tolak('Pilih kartu Tidak! di tanganmu.');
      if (!bolehRespons(k, s)) tolak('Kamu sudah meletakkan 3 kartu.');
      keluarkan(k, s, l.kartu);
      k.buangan.push(l.kartu);
      if (s === k.giliran) k.diletakkan++;
      k.aksi!.tidak++;
      k.aksi!.tahap = 'tidak';
      k.tanya = null;
      proses(k);
      return;
    }
    case 'balasPK':
      harusTanya('balasPK', 'Belum saatnya membalas Peninjauan Kembali.');
      balasPK(k, s, l.kartu);
      return;
    case 'lewat':
      if (tanya?.jenis === 'tidak') {
        selesaiRantai(k, k.aksi!);
        proses(k);
        return;
      }
      if (tanya?.jenis === 'balasPK') {
        lewatPK(k, s);
        return;
      }
      tolak('Tidak ada yang bisa dilewati.');
    case 'pilih': {
      harusTanya('pilih', 'Belum saatnya memilih.');
      const x = k.aksi!;
      const t = x.sasaran[x.i];
      const prop = propertiMeja(k, t);
      const bank = k.pemain[t].bank;
      const mauProp = x.jenis === 'steal_one_each' || x.jenis === 'inflation';
      const mauBank = x.jenis === 'steal_bank_each' || x.jenis === 'inflation';
      if (mauProp && prop.length && (!l.properti || !prop.includes(l.properti))) tolak('Pilih satu properti milik lawan itu.');
      if (mauBank && bank.length && (!l.bank || !bank.includes(l.bank))) tolak('Pilih satu kartu dari bank lawan itu.');
      if (!mauProp && l.properti) tolak('Kartu ini hanya mengambil kartu dari bank.');
      if (!mauBank && l.bank) tolak('Kartu ini hanya mengambil properti.');
      x.pilihProperti = mauProp && prop.length ? l.properti : null;
      x.pilihBank = mauBank && bank.length ? l.bank : null;
      x.tahap = 'tidak';
      k.tanya = null;
      proses(k);
      return;
    }
    case 'bayar': {
      harusTanya('bayar', 'Tidak ada tagihan untukmu.');
      const x = k.aksi!;
      const tagihan = x.tagihan[String(s)] ?? 0;
      const alasan = cekPilihanBayar(k, s, tagihan, l.kartu);
      if (alasan) tolak(alasan);
      const dibayar = nilaiPilihan(k, s, l.kartu);
      const rincian = rincianBayar(k, s, l.kartu);
      catatBayar(x, s, dibayar, lakukanBayar(k, s, x.pelaku, tagihan, l.kartu), rincian);
      k.tanya = null;
      if (x.jenis === 'birthday' && beriUlangTahun(k, x, s) === 'tunggu') {
        periksaMenang(k);
        return;
      }
      sasaranSelesai(k);
      return;
    }
    case 'bagi': {
      harusTanya('bagi', 'Belum saatnya membagikan kartu.');
      const x = k.aksi!;
      const cekTujuan = (lepas: string[]) => {
        for (const id of lepas) {
          const ke = l.ke[id];
          if (!Number.isInteger(ke) || ke === s || ke < 0 || ke >= k.pemain.length) tolak('Bagikan setiap kartu ke pemain lain.');
        }
        if (Object.keys(l.ke).some((id) => !lepas.includes(id))) tolak('Ada kartu yang tidak perlu dibagikan.');
      };
      if (x.jenis === 'strip_bank') {
        if (!p.bank.includes(l.simpan)) tolak('Pilih satu kartu bank yang kamu simpan.');
        const lepas = p.bank.filter((b) => b !== l.simpan);
        cekTujuan(lepas);
        p.bank = [l.simpan];
        for (const id of lepas) k.pemain[l.ke[id]].bank.push(id);
        catat(x, `@${s} menyimpan ${nilaiKartu(l.simpan)} Keping`);
        for (const id of lepas) catat(x, `${nilaiKartu(id)} Keping ke @${l.ke[id]}`);
      } else {
        const prop = propertiMeja(k, s);
        if (!prop.includes(l.simpan)) tolak('Pilih satu properti yang kamu simpan.');
        const lepas = prop.filter((id) => id !== l.simpan);
        cekTujuan(lepas);
        // Renovasi ikut salah satu properti yang dilepas dari kelompoknya, korban memilih (7.9).
        const ikut = new Map<string, string>();
        for (const g of p.meja) {
          if (!g.renovasi) continue;
          const dilepas = g.kartu.filter((id) => id !== l.simpan);
          if (!dilepas.length) {
            if (l.renovasi?.[g.renovasi]) tolak('Renovasi ini tetap di kelompoknya karena tidak ada properti yang dilepas.');
            continue;
          }
          const pilih = l.renovasi?.[g.renovasi] ?? dilepas[0];
          if (!dilepas.includes(pilih)) tolak('Renovasi hanya bisa ikut properti dari kelompoknya.');
          ikut.set(pilih, g.renovasi);
          g.renovasi = null;
        }
        for (const r of lepasProperti(k, s, lepas)) taruhKelompok(k, l.ke[r.id], r.warna, [r.id], ikut.get(r.id) ?? r.renovasi);
        catat(x, `@${s} menyimpan ${kartu(l.simpan).nama}`);
        for (const id of lepas) catat(x, `${kartu(id).nama} ke @${l.ke[id]}`);
      }
      sasaranSelesai(k);
      return;
    }
    case 'beri': {
      harusTanya('beri', 'Belum saatnya memberi kartu.');
      const i = p.bank.indexOf(l.kartu);
      if (i < 0) tolak('Pilih satu kartu dari bankmu.');
      p.bank.splice(i, 1);
      k.pemain[k.aksi!.pelaku].bank.push(l.kartu);
      catat(k.aksi!, `kado ${nilaiKartu(l.kartu)} Keping dari @${s}`);
      sasaranSelesai(k);
      return;
    }
  }
}
