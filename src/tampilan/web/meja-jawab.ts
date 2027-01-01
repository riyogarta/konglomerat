/// <reference lib="dom" />
// Jendela keputusan di meja: menjawab pertanyaan (Tidak!, membayar, memilih, membagikan, memberi),
// membuang kartu, dan hasil akhir. Jendela ini wajib dijawab dan tidak bisa ditutup.

import { kartu } from '../../aturan/kartu.js';
import { INFO_WARNA } from '../../aturan/warna.js';
import { esc, htmlKartu } from '../kartu.js';
import { judulTanya, pilihanJawab } from '../pilihan.js';
import { jumlah, namaPilihan, namaWarna, nilai, nilaiAset, setBeda, teksCatat } from './meja-html.js';
import { buka, S, saya, tombol, tutup } from './meja-keadaan.js';

export function aturLembarWajib(): void {
  const v = S.v;
  if (!v) return;
  let kunci = '';
  if (v.tanya) kunci = `t:${JSON.stringify(v.tanya)}:${v.aksi?.nomor ?? ''}:${v.aksi?.i ?? ''}:${v.aksi?.tidak ?? ''}`;
  else if (v.fase === 'buang' && v.giliran === v.kursi && S.sah.length) kunci = `buang:${saya().tangan.length}`;
  else if (v.fase === 'selesai' && !S.ruang) kunci = 'selesai';
  // Tanpa langkah sah (kursi sedang dimainkan bot) tidak ada yang bisa dijawab.
  if (kunci.startsWith('t:') && !S.sah.length) kunci = '';
  if (!kunci) {
    if (S.lembarWajib) tutup(true);
    S.kunciWajib = '';
    S.wajibTertimpa = false;
    return;
  }
  if (kunci === S.kunciWajib) return;
  S.kunciWajib = kunci;
  S.dipilih = new Set();
  S.pilihProp = S.pilihBank = S.simpan = null;
  S.keBagi = {};
  bukaUlangWajib();
}

/** Buka (lagi) jendela keputusan, dengan pilihan yang sudah dibuat. */
export function bukaUlangWajib(): void {
  if (!S.v || !S.kunciWajib) return;
  if (S.kunciWajib === 'selesai') return lembarHasil();
  if (S.kunciWajib.startsWith('buang')) return lembarBuang();
  if (S.v.tanya) lembarTanya();
}

/** Judul jendela keputusan, dengan kartu yang sedang berjalan (kecuali saat membayar dan membagikan). */
export function kepalaTanya(): string {
  const v = S.v;
  const t = v.tanya!;
  // Kotak pemberitahuan yang belum di-OK saat kursi ini ditanya: teksnya di atas pertanyaan.
  const kotak = (v.kotak ?? []).filter((x) => x.kursi === v.kursi);
  let isi = kotak.length
    ? `<div id="kotakTanya" class="kotakTanya" role="status">${kotak.map((x) => `<p>${teksCatat(v, x.teks)}</p>`).join('')}</div>`
    : '';
  isi += `<h2>${esc(judulTanya(v))}</h2>`;
  const kartuAksi = t.jenis === 'balasPK' ? v.pk?.kartu.at(-1) : t.jenis === 'terima' ? t.kartu : v.aksi?.kartu;
  if (kartuAksi && t.jenis !== 'bayar' && t.jenis !== 'bagi') isi += `<div class="besar">${htmlKartu(kartuAksi)}</div>`;
  return isi;
}

function lembarTanya(): void {
  const t = S.v.tanya!;
  const isi = kepalaTanya();
  switch (t.jenis) {
    case 'bayar':
      return lembarBayar(isi);
    case 'pilih':
      return lembarPilih(isi);
    case 'bagi':
      return lembarBagi(isi);
    case 'beri': {
      const p = S.sah.flatMap((l) => (l.jenis === 'beri' ? [{ label: `Berikan ${kartu(l.kartu).nama} (${nilai(l.kartu)} Keping)`, langkah: l, utama: true }] : []));
      return buka(isi + tombol(p), true);
    }
    default:
      return buka(isi + tombol(pilihanJawab(S.v, S.sah)), true);
  }
}

export function lembarBayar(judul: string): void {
  const v = S.v;
  const tagihan = v.aksi?.tagihan[String(v.kursi)] ?? 0;
  const daftarBayar = S.sah.flatMap((l) => (l.jenis === 'bayar' ? [l.kartu] : []));
  const aset = daftarBayar.reduce((a, b) => (b.length > a.length ? b : a), [] as string[]);
  if (!S.dipilih.size && daftarBayar[0]) S.dipilih = new Set(daftarBayar[0]);
  const tidak = pilihanJawab(v, S.sah).filter((p) => p.langkah.jenis === 'tidak');
  const total = [...S.dipilih].reduce((a, id) => a + nilaiAset(id), 0);
  const letak = (id: string) => (saya().bank.includes(id) ? 'bank' : 'meja');
  const habisSurat = !v.surat.some((u) => u.pemilik === v.kursi && u.pemegang === null);
  // Dasar sewa: kelompok penagih saat kartu sewa dimainkan, supaya jelas dari mana tagihannya.
  // Data lama tanpa aksi.dasar: dihitung dari meja penagih sekarang.
  const x = v.aksi;
  let dasar = x?.jenis === 'sewa' ? x.dasar : undefined;
  if (x?.jenis === 'sewa' && !dasar) {
    const g = v.pemain[x.pelaku]?.meja.find((m) => m.id === x.kelompok);
    if (g) dasar = { warna: g.warna, jumlah: g.kartu.length, ukuran: INFO_WARNA[g.warna].ukuranSet, renovasi: !!g.renovasi };
  }
  const ketDasar = dasar
    ? `<p class="sub">Dasar sewa: ${esc(namaWarna(dasar.warna))} milik ${esc(v.pemain[x!.pelaku].nama)}, ${dasar.jumlah} dari ${dasar.ukuran} kartu${dasar.renovasi ? ', dengan Renovasi' : ''}${x!.ganda ? ', sewa ganda' : ''}.</p>`
    : '';
  const isi = ketDasar + (aset.length
    ? `<p class="sub">Pilih yang kamu bayarkan. Tidak ada kembalian. Kartu di tangan tidak bisa dipakai.</p>` +
      aset
        .sort((a, b) => letak(a).localeCompare(letak(b)) || nilaiAset(b) - nilaiAset(a))
        .map((id) => `<button class="cek" data-aset="${esc(id)}" aria-pressed="${S.dipilih.has(id)}">${namaPilihan(v, v.kursi, id)}<span>${letak(id) === 'bank' ? 'Bank' : 'Meja'}, ${nilaiAset(id)} Keping</span></button>`)
        .join('') +
      `<p class="jumlah">Dipilih ${total} dari ${tagihan} Keping</p>` +
      // Peringatan selalu ada dan hanya disembunyikan, supaya baris lain tidak bergeser saat pilihan berubah.
      `<p class="sub ingat${total < tagihan ? '' : ' sembunyi'}" id="kurang"${total < tagihan ? '' : ' aria-hidden="true"'}>Kurang dari tagihan hanya boleh kalau semua hartamu diserahkan; sisanya menjadi Surat Utang.</p>`
    : habisSurat
      ? '<p>Kamu tidak punya apa-apa untuk membayar, dan ketiga Surat Utangmu sudah dipegang lawan. Tagihan ini hangus.</p>'
      : '<p>Kamu tidak punya apa-apa untuk membayar. Kekurangannya menjadi satu Surat Utang.</p>');
  // Tanpa harta: tombolnya menerbitkan Surat Utang, atau sekadar lanjut kalau ketiganya sudah dipegang lawan (Revisi 2 nomor 23).
  const label = aset.length ? 'Bayar' : habisSurat ? 'Lanjut' : 'Terbitkan Surat Utang';
  buka(judul + isi + `<div class="tetap"><button class="t p" id="bayar">${label}</button>${tombol(tidak)}</div>`, true);
}

export function lembarPilih(judul: string): void {
  const v = S.v;
  const pasang = S.sah.flatMap((l) => (l.jenis === 'pilih' ? [l] : []));
  const prop = [...new Set(pasang.map((l) => l.properti).filter((x): x is string => !!x))];
  const bank = [...new Set(pasang.map((l) => l.bank).filter((x): x is string => !!x))];
  const lawan = v.aksi ? v.aksi.sasaran[v.aksi.i] : v.kursi;
  const baris = (ids: string[], jenis: string, kini: string | null) =>
    ids.map((id) => `<button class="cek" data-${jenis}="${esc(id)}" aria-pressed="${kini === id}">${namaPilihan(v, lawan, id)}<span>${nilai(id)} Keping</span></button>`).join('');
  let isi = judul;
  if (prop.length) isi += `<h2>Properti</h2>${baris(prop, 'prop', S.pilihProp)}`;
  if (bank.length) isi += `<h2>Bank</h2>${baris(bank, 'bank', S.pilihBank)}`;
  if (!prop.length && !bank.length) isi += '<p>Tidak ada yang bisa diambil.</p>';
  buka(isi + '<div class="tetap"><button class="t p" id="ambil">Ambil</button></div>', true);
}

export function lembarBagi(judul: string): void {
  const v = S.v;
  const pasang = S.sah.flatMap((l) => (l.jenis === 'bagi' ? [l] : []));
  const isiKartu = [...new Set(pasang.map((l) => l.simpan))];
  const lain = v.pemain.map((_, i) => i).filter((i) => i !== v.kursi);
  // Tanpa penerima dan tanpa simpanan bawaan (Revisi 2 nomor 8): pemain memilih sendiri.
  // Dengan satu lawan tidak ada yang bisa dipilih, jadi penerimanya langsung dia.
  let isi = judul + '<p class="sub">Pilih satu yang kamu simpan. Untuk kartu lainnya, pilih siapa yang menerima.</p>';
  for (const id of isiKartu) {
    const simpanIni = id === S.simpan;
    const penerima = lain.length === 1
      ? `<span class="ke">ke ${esc(v.pemain[lain[0]].nama)}</span>`
      : `<select data-ke="${esc(id)}" aria-label="Penerima ${esc(kartu(id).nama)}"><option value=""${S.keBagi[id] === undefined ? ' selected' : ''}>Pilih penerima</option>` +
        `${lain.map((i) => `<option value="${i}"${S.keBagi[id] === i ? ' selected' : ''}>${esc(v.pemain[i].nama)}</option>`).join('')}</select>`;
    isi += `<div class="baris"><button class="cek" style="flex:1" data-simpan="${esc(id)}" aria-pressed="${simpanIni}">${namaPilihan(v, v.kursi, id)}<span>${simpanIni ? 'Disimpan' : `${nilai(id)} Keping`}</span></button>` +
      (simpanIni ? '' : penerima) + '</div>';
  }
  const ke = tujuanBagi();
  buka(isi + `<div class="tetap"><button class="t p" id="bagikan" ${ke ? '' : 'disabled'}>Bagikan</button></div>`, true);
  // Pilihan yang sudah dibuat disetel langsung, tidak hanya lewat atribut selected.
  document.querySelectorAll<HTMLSelectElement>('#lembar select[data-ke]').forEach((s) => {
    const q = S.keBagi[s.dataset.ke!];
    s.value = q === undefined ? '' : String(q);
  });
}

/**
 * Penerima tiap kartu yang dibagikan, atau null kalau belum lengkap: belum ada kartu yang disimpan,
 * atau masih ada kartu tanpa penerima.
 */
export function tujuanBagi(): Record<string, number> | null {
  const v = S.v;
  if (!S.simpan) return null;
  const lain = v.pemain.map((_, i) => i).filter((i) => i !== v.kursi);
  const isiKartu = [...new Set(S.sah.flatMap((l) => (l.jenis === 'bagi' ? [l.simpan] : [])))];
  const ke: Record<string, number> = {};
  for (const id of isiKartu) {
    if (id === S.simpan) continue;
    const q = lain.length === 1 ? lain[0] : S.keBagi[id];
    if (q === undefined || !lain.includes(q)) return null;
    ke[id] = q;
  }
  return ke;
}

export function lembarBuang(): void {
  const tangan = saya().tangan;
  const n = tangan.length - 7;
  buka(`<h2>Buang ${n} kartu</h2><p class="sub">Tanganmu ${tangan.length} kartu. Sisakan 7.</p>` +
    `<div class="deret">${tangan.map((id) => {
      const buang = S.dipilih.has(id);
      return htmlKartu(id, { kelas: buang ? 'pilih' : '', ditekan: buang, tanda: buang ? 'Dibuang' : undefined }).replace('data-kartu=', 'data-buang=');
    }).join('')}</div>` +
    `<div class="tetap"><button class="t p" id="buang" ${S.dipilih.size === n ? '' : 'disabled'}>Buang ${S.dipilih.size} dari ${n}</button></div>`, true);
}

/** Hasil akhir di meja. Permainan dari server memakai layar pemenang (web/pemenang.ts). */
export function lembarHasil(): void {
  const v = S.v;
  const urut = v.pemain
    .map((p, i) => ({ p, i, set: setBeda(p.meja), bank: jumlah(p.bank) }))
    .sort((a, b) => b.set - a.set || b.bank - a.bank);
  const judul = v.pemenang === null ? 'Permainan selesai' : v.pemenang === v.kursi ? 'Kamu menang!' : `${esc(v.pemain[v.pemenang].nama)} menang`;
  buka(`<h2>${judul}</h2>` +
    urut.map((x) => `<div class="baris"><span><b>${esc(x.p.nama)}</b></span><span>${x.set} set, bank ${x.bank}</span></div>`).join('') +
    '<button class="t" id="lihatMeja">Lihat meja</button>', true);
}
