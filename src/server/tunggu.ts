// Aksi ruang sebelum dan sesudah permainan (kartu-dan-aturan.md 8): membuat ruang, bergabung,
// kursi, opsi, Siap Bermain, keluar, pembuat ruang, dan penghapusan ruang.
// Murni: token dan kode dibuat pemanggil, jam tidak dipakai di sini.

import {
  MAKS_KURSI, MIN_KURSI, aturPembuat, alasanBelumMulai, berhasil, gagal, kursiBot, kursiKosong,
  langkahWaktu, namaUnik, rapikanNama, waktuAwal, type HasilRuang, type Kabar, type Ruang,
} from './ruang.js';
import { PESAN_DEPAN } from './pesan.js';
import { mulaiPermainan } from './permainan.js';

/** Jumlah kursi bawaan ruang baru. */
export const KURSI_AWAL = 4;

/** Ruang baru. Pembuat duduk di kursi 0, kursi lain kosong. */
export function buatRuang(kode: string, acak: number, nama: string, token: string): Ruang {
  const r: Ruang = {
    kode, tahap: 'tunggu', kursi: [], pembuat: 0, urutanPembuat: 0,
    opsi: { bebasGantiWarna: false, kartuTambahan: false, batasWaktu: 0, menangBank: false },
    keadaan: null, versi: 0, ronde: 0, pemenangLalu: null, acak: acak >>> 0, nomorUrut: 0, botBoleh: 0, waktu: waktuAwal(),
  };
  for (let i = 0; i < KURSI_AWAL; i++) r.kursi.push(kursiKosong());
  r.kursi[0] = { ...kursiKosong(r.nomorUrut++), jenis: 'manusia', nama, token, terhubung: true };
  return r;
}

/** Bergabung dengan kode. Hanya di ruang tunggu dan kalau ada kursi kosong. Mengembalikan nomor kursi. */
export function gabung(r: Ruang, namaMentah: string, token: string): { ok: true; kursi: number; kabar: Kabar[] } | { ok: false; alasan: string } {
  const nama = rapikanNama(namaMentah);
  if (!nama) return { ok: false, alasan: PESAN_DEPAN.namaKosong };
  if (r.tahap !== 'tunggu') return { ok: false, alasan: PESAN_DEPAN.sudahMulai };
  const i = r.kursi.findIndex((k) => k.jenis === 'kosong');
  if (i < 0) return { ok: false, alasan: PESAN_DEPAN.penuh };
  const n = namaUnik(r, nama);
  r.kursi[i] = { ...kursiKosong(r.nomorUrut++), jenis: 'manusia', nama: n, token, terhubung: true };
  aturPembuat(r);
  return { ok: true, kursi: i, kabar: [{ untuk: null, teks: `${n} bergabung.` }] };
}

function cekPembuat(r: Ruang, s: number, tahap: Ruang['tahap'][] = ['tunggu']): string | null {
  if (r.pembuat !== s) return 'Hanya pembuat ruang yang bisa mengatur ini.';
  if (!tahap.includes(r.tahap)) return r.tahap === 'main' ? 'Permainan sedang berjalan.' : 'Kembali dulu ke ruang tunggu.';
  return null;
}

export function aturJumlahKursi(r: Ruang, s: number, jumlah: number): HasilRuang {
  const salah = cekPembuat(r, s);
  if (salah) return gagal(salah);
  if (!Number.isInteger(jumlah) || jumlah < MIN_KURSI || jumlah > MAKS_KURSI) return gagal('Jumlah kursi 2 sampai 5.');
  while (r.kursi.length < jumlah) r.kursi.push(kursiKosong());
  while (r.kursi.length > jumlah) {
    if (r.kursi[r.kursi.length - 1].jenis === 'manusia') return gagal('Kursi terakhir masih diisi pemain.');
    r.kursi.pop();
  }
  return berhasil();
}

export function isiBot(r: Ruang, s: number, kursi: number): HasilRuang {
  const salah = cekPembuat(r, s);
  if (salah) return gagal(salah);
  if (r.kursi[kursi]?.jenis !== 'kosong') return gagal('Kursi itu tidak kosong.');
  r.kursi[kursi] = kursiBot(r);
  return berhasil();
}

export function kosongkan(r: Ruang, s: number, kursi: number): HasilRuang {
  const salah = cekPembuat(r, s);
  if (salah) return gagal(salah);
  if (r.kursi[kursi]?.jenis !== 'bot') return gagal('Hanya kursi yang dimainkan komputer yang bisa dikosongkan.');
  r.kursi[kursi] = kursiKosong();
  return berhasil();
}

/**
 * Pembuat ruang mengeluarkan pemain manusia lain, hanya di ruang tunggu (keputusan pemilik gim
 * 2 Januari 2027). Kursinya menjadi kosong dan tokennya tidak berlaku lagi. Pemain itu boleh masuk
 * lagi dengan kode ruang yang sama (8).
 */
export function tendang(r: Ruang, s: number, kursi: number): HasilRuang {
  const salah = cekPembuat(r, s);
  if (salah) return gagal(salah);
  if (kursi === s) return gagal('Untuk keluar sendiri, tekan Keluar dari ruang.');
  const k = r.kursi[kursi];
  if (k?.jenis !== 'manusia') return gagal('Hanya pemain yang bisa dikeluarkan.');
  r.kursi[kursi] = kursiKosong();
  aturPembuat(r);
  return berhasil({ untuk: null, teks: `${k.nama} dikeluarkan dari ruang.` });
}

/** Opsi berubah: siap pemain lain dibatalkan, dan mereka diberi tahu (8). */
function opsiBerubah(r: Ruang, s: number, teks: string): Kabar[] {
  const kabar: Kabar[] = [];
  r.kursi.forEach((k, i) => {
    if (i === s || k.jenis !== 'manusia') return;
    k.siap = false;
    kabar.push({ untuk: i, teks: `${teks} Baca lagi opsinya, lalu tekan Siap Bermain.` });
  });
  kabar.push({ untuk: s, teks: `${teks} Pemain lain perlu menekan siap lagi.` });
  return kabar;
}

export function aturOpsi(r: Ruang, s: number, nama: 'bebasGantiWarna' | 'kartuTambahan' | 'menangBank', nilai: boolean): HasilRuang {
  const salah = cekPembuat(r, s);
  if (salah) return gagal(salah);
  if (nama !== 'bebasGantiWarna' && nama !== 'kartuTambahan' && nama !== 'menangBank') return gagal('Opsi tidak dikenal.');
  if (!!r.opsi[nama] === !!nilai) return berhasil();
  r.opsi[nama] = !!nilai;
  const judul = nama === 'kartuTambahan' ? 'Kartu Tambahan' : nama === 'menangBank' ? 'Menang Bank 60' : 'Bebas Ganti Warna';
  return berhasil(...opsiBerubah(r, s, `${judul} ${nilai ? 'dinyalakan' : 'dimatikan'}.`));
}

export function aturWaktu(r: Ruang, s: number, arah: 1 | -1): HasilRuang {
  const salah = cekPembuat(r, s);
  if (salah) return gagal(salah);
  if (arah !== 1 && arah !== -1) return gagal('Arah tidak dikenal.');
  const baru = langkahWaktu(r.opsi.batasWaktu, arah);
  if (baru === r.opsi.batasWaktu) return berhasil();
  r.opsi.batasWaktu = baru;
  return berhasil(...opsiBerubah(r, s, 'Batas Waktu berubah.'));
}

/** Siap Bermain atau pembatalannya. Pembuat ruang siap dengan menekan Mulai (8). */
export function aturSiap(r: Ruang, s: number, siap: boolean): HasilRuang {
  if (r.tahap !== 'tunggu') return gagal('Permainan sedang berjalan.');
  if (s === r.pembuat) return gagal('Pembuat ruang siap dengan menekan Mulai permainan.');
  const k = r.kursi[s];
  if (k?.jenis !== 'manusia') return gagal('Kursi tidak dikenal.');
  if (k.siap === !!siap) return berhasil();
  k.siap = !!siap;
  return berhasil({ untuk: null, teks: siap ? `${k.nama} siap bermain.` : `${k.nama} membatalkan siap.` });
}

/** Mulai permainan pertama (atau berikutnya) dari ruang tunggu. */
export function mulai(r: Ruang, s: number, jam: number): HasilRuang {
  const salah = cekPembuat(r, s);
  if (salah) return gagal(salah);
  const alasan = alasanBelumMulai(r);
  if (alasan) return gagal(alasan);
  mulaiPermainan(r, jam);
  return berhasil({ untuk: null, teks: 'Permainan dimulai.' });
}

/**
 * Pemain menekan Keluar. Di ruang tunggu kursinya menjadi kosong. Selama permainan dan di layar
 * pemenang kursinya diisi bot sampai permainan itu selesai (8). Kursi tidak bisa diambil kembali.
 */
export function keluar(r: Ruang, s: number): HasilRuang {
  const k = r.kursi[s];
  if (k?.jenis !== 'manusia') return gagal('Kursi tidak dikenal.');
  if (r.tahap === 'tunggu') r.kursi[s] = kursiKosong();
  else r.kursi[s] = { ...kursiBot(r), nama: k.nama, pengganti: true, ingat: k.ingat };
  aturPembuat(r);
  return berhasil({ untuk: null, teks: `${k.nama} keluar dari ruang.` });
}

/** Pembuat ruang membawa semua pemain kembali ke ruang tunggu dari layar pemenang. */
export function keRuangTunggu(r: Ruang, s: number): HasilRuang {
  const salah = cekPembuat(r, s, ['selesai']);
  if (salah) return gagal(salah);
  r.tahap = 'tunggu';
  r.keadaan = null;
  r.waktu = waktuAwal();
  for (const k of r.kursi) {
    if (k.jenis === 'bot' && k.pengganti) Object.assign(k, { ...kursiBot(r), urutan: k.urutan });
    k.siap = k.jenis === 'bot';
    k.siapRonde = false;
    k.diganti = false;
    k.mintaKembali = false;
    k.botGiliran = -1;
  }
  r.versi++;
  return berhasil({ untuk: null, teks: 'Kembali ke ruang tunggu.' });
}
