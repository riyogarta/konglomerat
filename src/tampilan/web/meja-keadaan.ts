/// <reference lib="dom" />
// Keadaan layar meja yang dipakai bersama web/meja.ts dan web/meja-jawab.ts,
// beserta lembar bawah (buka, tutup) dan pesan singkat.

import type { Langkah } from '../../aturan/langkah.js';
import type { Pandangan } from '../../bot/pandangan.js';
import type { RuangTampil } from '../../server/pesan.js';
import { esc } from '../kartu.js';
import type { Pilihan } from '../pilihan.js';
import type { SumberMeja } from '../sumber.js';
import { rapikanKartu } from './rapikan.js';

export const $ = (id: string) => document.getElementById(id)!;

export const S = {
  sumber: null as SumberMeja | null,
  v: null as unknown as Pandangan,
  sah: [] as Langkah[],
  ruang: null as RuangTampil | null,
  /** Saat server memilihkan langkah (jam peramban), null kalau tidak dibatasi. */
  tenggat: null as number | null,
  pilihanAktif: [] as Pilihan[],
  /** Lembar yang wajib dijawab (tidak bisa ditutup), dan kuncinya supaya tidak dibuka ulang terus. */
  lembarWajib: false,
  kunciWajib: '',
  /** Jendela keputusan sedang tertutup oleh lembar lain (keterangan kartu). Dibuka lagi saat lembar itu ditutup. */
  wajibTertimpa: false,
  /** Penerima yang dipilih di jendela Sita Aset/Kena Pajak, supaya tidak hilang saat lembar digambar ulang. */
  keBagi: {} as Record<string, number>,
  /** Pilihan sementara di lembar jawaban. */
  dipilih: new Set<string>(),
  pilihProp: null as string | null,
  pilihBank: null as string | null,
  simpan: null as string | null,
  /** Sorotan sebentar untuk kelompok dasar tagihan sewa. */
  sorotMulai: { nomor: -1, t: 0 },
  /** Kotak pemberitahuan (harta diambil): saat di-OK otomatis, nomor kotak terakhir yang sudah di-OK,
   *  dan tenggat buatan layar untuk sumber tanpa server (nomor kotak terakhir dan saat habisnya). */
  tenggatKotak: null as number | null,
  okKotak: 0,
  /** Ronde tempat okKotak berlaku; nomor kotak mulai dari 1 lagi di ronde baru. */
  rondeKotak: -1,
  kotakLokal: { nomor: -1, t: 0 },
  /** Dipanggil saat lembar keterangan ditutup dan jendela keputusan perlu dibuka lagi. */
  bukaUlang: () => {},
};

let jamPesan = 0;

export const saya = () => S.v.pemain[S.v.kursi];

export function pesan(t: string): void {
  const p = document.getElementById('pesan');
  if (!p) return;
  p.textContent = t;
  // Di meja kabar tampil di bagian tengah (properti dan bank sendiri), tidak menutupi catatan permainan,
  // baris lawan, atau tombol giliran (Revisi 2 nomor 16). Kabar tidak menangkap ketukan (pointer-events: none).
  const tengah = document.getElementById('tengah');
  p.style.top = tengah ? Math.max(8, tengah.getBoundingClientRect().top + 8) + 'px' : '';
  p.classList.add('b');
  clearTimeout(jamPesan);
  jamPesan = window.setTimeout(() => p.classList.remove('b'), 3200);
}

/** Kursi ini dimainkan komputer: bot, atau manusia yang sedang digantikan bot. Tanpa data ruang: semua lawan. */
export function kursiKomputer(i: number): boolean {
  const k = S.ruang?.kursi[i];
  if (!k) return i !== S.v.kursi;
  return k.jenis === 'bot' || k.diganti;
}

/** Kelompok dasar sewa yang sedang ditagih, disorot sebentar setelah kartunya dimainkan. */
export function kelompokSorot(): number | null {
  const x = S.v.aksi;
  if (!x || x.jenis !== 'sewa' || x.kelompok === null) return null;
  if (S.sorotMulai.nomor !== x.nomor) S.sorotMulai = { nomor: x.nomor, t: Date.now() };
  return Date.now() - S.sorotMulai.t < 2600 ? x.kelompok : null;
}

export function buka(html: string, wajib = false): void {
  if (wajib) S.wajibTertimpa = false;
  else if (S.lembarWajib) S.wajibTertimpa = true;
  S.lembarWajib = wajib;
  // Jendela keputusan bisa dikecilkan sementara untuk melihat meja di belakangnya.
  const kecilkan = wajib ? '<button class="kecilkan" data-kecilkan aria-label="Kecilkan jendela untuk melihat meja">Lihat meja</button>' : '';
  $('lembar').innerHTML = kecilkan + html + (wajib ? '' : '<button class="t" data-tutup>Tutup</button>');
  $('tirai').classList.add('b');
  pulihkan(false);
  $('lembar').scrollTop = 0;
  rapikanKartu($('lembar'));
}

export function tutup(paksa = false): void {
  if (S.lembarWajib && !paksa) return;
  S.lembarWajib = false;
  document.getElementById('tirai')?.classList.remove('b');
  pulihkan(false);
  const ulang = S.wajibTertimpa && !paksa;
  S.wajibTertimpa = false;
  if (ulang) S.bukaUlang();
}

/** Kecilkan jendela keputusan: meja terlihat, tombol Kembali ke pilihan muncul. */
export function kecilkan(): void {
  if (!S.lembarWajib) return;
  document.getElementById('tirai')?.classList.remove('b');
  pulihkan(true);
}

/** Buka lagi jendela keputusan yang dikecilkan. */
export function besarkan(): void {
  document.getElementById('tirai')?.classList.add('b');
  pulihkan(false);
}

function pulihkan(tampil: boolean): void {
  const b = document.getElementById('pulih');
  if (b) b.hidden = !tampil;
}

export const tombol = (p: Pilihan[]) => {
  S.pilihanAktif = p;
  return p.map((x, i) => `<button class="t ${x.utama ? 'p' : ''}" data-o="${i}">${esc(x.label)}</button>`).join('');
};
