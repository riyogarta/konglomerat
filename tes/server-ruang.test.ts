// Tahap 4: logika ruang tanpa jaringan (kartu-dan-aturan.md 8).

import { describe, expect, it } from 'vitest';
import {
  HURUF_KODE, NAMA_BOT, aturPembuat, buatKode, langkahWaktu, namaUnik, rapikanNama, ruangHarusDihapus,
} from '../src/server/ruang.js';
import { aturJumlahKursi, aturOpsi, aturSiap, aturWaktu, buatRuang, gabung, isiBot, keluar, kosongkan, mulai } from '../src/server/tunggu.js';
import { putus, sambung } from '../src/server/permainan.js';

function ruangPenuh(nama: string[], bot = 0) {
  const r = buatRuang('ABCD', 5, nama[0], 'tok0');
  aturJumlahKursi(r, 0, nama.length + bot);
  for (let i = 1; i < nama.length; i++) {
    const h = gabung(r, nama[i], `tok${i}`);
    if (!h.ok) throw new Error(h.alasan);
  }
  for (let i = nama.length; i < nama.length + bot; i++) isiBot(r, 0, i);
  return r;
}

describe('kode ruang', () => {
  it('4 karakter tanpa O, 0, I, dan 1', () => {
    expect(HURUF_KODE).not.toMatch(/[O0I1]/);
    let a = 1;
    for (let i = 0; i < 500; i++) {
      const [kode, b] = buatKode(a, () => false);
      a = b;
      expect(kode).toMatch(/^[A-Z2-9]{4}$/);
      expect(kode).not.toMatch(/[O0I1]/);
    }
  });

  it('tidak sama dengan kode ruang yang masih aktif', () => {
    const aktif = new Set<string>();
    let a = 7;
    // Tolak separuh kode supaya jalur "kode sudah dipakai" ikut teruji.
    for (let i = 0; i < 300; i++) {
      let ditolak = 0;
      const [kode, b] = buatKode(a, (x) => aktif.has(x) || (ditolak++ === 0 && i % 2 === 0));
      a = b;
      expect(aktif.has(kode)).toBe(false);
      aktif.add(kode);
    }
    expect(aktif.size).toBe(300);
  });
});

describe('nama', () => {
  it('nama kembar diberi pembeda', () => {
    const r = ruangPenuh(['Rani', 'rani', 'Rani', 'Dimas']);
    expect(r.kursi.map((k) => k.nama)).toEqual(['Rani', 'rani 2', 'Rani 3', 'Dimas']);
    expect(namaUnik(r, 'Dimas')).toBe('Dimas 2');
  });

  it('nama dirapikan, kosong ditolak', () => {
    expect(rapikanNama('  Rani   Putri  ')).toBe('Rani Putri');
    expect(rapikanNama('Abcdefghijklmnop')).toBe('Abcdefghijkl');
    const r = buatRuang('ABCD', 1, 'Riyo', 't');
    expect(gabung(r, '   ', 'x')).toEqual({ ok: false, alasan: 'Nama belum diisi.' });
  });

  it('nama bot diambil dari daftar, tanpa kembar, tanpa kata Bot', () => {
    for (let b = 0; b < 30; b++) {
      const r = buatRuang('ABCD', b, 'Riyo', 't');
      aturJumlahKursi(r, 0, 5);
      for (let i = 1; i < 5; i++) isiBot(r, 0, i);
      const bot = r.kursi.slice(1).map((k) => k.nama);
      expect(new Set(bot).size).toBe(4);
      for (const n of bot) {
        expect(NAMA_BOT).toContain(n);
        expect(n).not.toMatch(/bot/i);
      }
    }
  });
});

describe('ruang tunggu', () => {
  it('pembuat mengatur jumlah kursi 2 sampai 5 dan kursi bot', () => {
    const r = buatRuang('ABCD', 1, 'Riyo', 't');
    expect(r.kursi.length).toBe(4);
    expect(aturJumlahKursi(r, 0, 1).ok).toBe(false);
    expect(aturJumlahKursi(r, 0, 6).ok).toBe(false);
    expect(aturJumlahKursi(r, 0, 2).ok).toBe(true);
    expect(r.kursi.length).toBe(2);
    expect(isiBot(r, 0, 1).ok).toBe(true);
    expect(r.kursi[1].jenis).toBe('bot');
    expect(kosongkan(r, 0, 1).ok).toBe(true);
    expect(r.kursi[1].jenis).toBe('kosong');
    gabung(r, 'Rani', 't2');
    expect(aturJumlahKursi(r, 1, 3)).toEqual({ ok: false, alasan: 'Hanya pembuat ruang yang bisa mengatur ini.' });
    expect(aturJumlahKursi(r, 0, 5).ok).toBe(true);
    expect(isiBot(r, 0, 1).ok).toBe(false);
  });

  it('ruang penuh dan permainan sudah mulai', () => {
    const r = ruangPenuh(['Riyo', 'Rani']);
    expect(gabung(r, 'Dimas', 'x')).toEqual({ ok: false, alasan: 'Ruang sudah penuh.' });
    aturSiap(r, 1, true);
    expect(mulai(r, 0, 0).ok).toBe(true);
    expect(gabung(r, 'Dimas', 'x')).toEqual({ ok: false, alasan: 'Permainan sudah mulai.' });
  });

  it('mulai hanya kalau tidak ada kursi kosong dan semua siap', () => {
    const r = buatRuang('ABCD', 1, 'Riyo', 't');
    aturJumlahKursi(r, 0, 3);
    gabung(r, 'Rani', 't1');
    expect(mulai(r, 0, 0)).toEqual({ ok: false, alasan: 'Masih 1 kursi kosong.' });
    isiBot(r, 0, 2);
    expect(mulai(r, 0, 0)).toEqual({ ok: false, alasan: '1 pemain belum siap.' });
    expect(aturSiap(r, 0, true).ok).toBe(false);
    const h = aturSiap(r, 1, true);
    expect(h).toEqual({ ok: true, kabar: [{ untuk: null, teks: 'Rani siap bermain.' }] });
    aturSiap(r, 1, false);
    expect(mulai(r, 0, 0).ok).toBe(false);
    aturSiap(r, 1, true);
    expect(mulai(r, 1, 0).ok).toBe(false);
    expect(mulai(r, 0, 0).ok).toBe(true);
    expect(r.tahap).toBe('main');
    expect(r.keadaan!.pemain.map((p) => p.nama)).toEqual(r.kursi.map((k) => k.nama));
  });

  it('ubah opsi membatalkan siap pemain lain dan memberi tahu', () => {
    const r = ruangPenuh(['Riyo', 'Rani', 'Dimas']);
    aturSiap(r, 1, true);
    aturSiap(r, 2, true);
    const h = aturOpsi(r, 0, 'kartuTambahan', true);
    expect(h.ok).toBe(true);
    expect(r.opsi.kartuTambahan).toBe(true);
    expect(r.kursi[1].siap).toBe(false);
    expect(r.kursi[2].siap).toBe(false);
    if (!h.ok) return;
    expect(h.kabar.filter((k) => k.untuk === 1 || k.untuk === 2).length).toBe(2);
    aturSiap(r, 1, true);
    aturWaktu(r, 0, 1);
    expect(r.kursi[1].siap).toBe(false);
    aturSiap(r, 1, true);
    aturOpsi(r, 0, 'bebasGantiWarna', true);
    expect(r.kursi[1].siap).toBe(false);
    expect(aturOpsi(r, 1, 'bebasGantiWarna', false).ok).toBe(false);
  });

  it('Batas Waktu 0, 180, 240, 300, lalu +60', () => {
    const naik = [0];
    for (let i = 0; i < 5; i++) naik.push(langkahWaktu(naik[naik.length - 1], 1));
    expect(naik).toEqual([0, 180, 240, 300, 360, 420]);
    const turun = [420];
    for (let i = 0; i < 6; i++) turun.push(langkahWaktu(turun[turun.length - 1], -1));
    expect(turun).toEqual([420, 360, 300, 240, 180, 0, 0]);
  });
});

describe('pembuat ruang dan penghapusan ruang', () => {
  it('peran pindah ke manusia yang bergabung paling awal setelah pembuat', () => {
    const r = ruangPenuh(['Riyo', 'Rani', 'Dimas'], 1);
    aturSiap(r, 1, true);
    aturSiap(r, 2, true);
    mulai(r, 0, 0);
    putus(r, 0, 10);
    expect(r.pembuat).toBe(1);
    // Riyo kembali: mendapat kursinya lagi, tapi tidak lagi pembuat ruang.
    sambung(r, 0, 20);
    expect(r.pembuat).toBe(1);
    // Rani putus: peran pindah ke yang masuk paling awal setelah Rani, yaitu Dimas.
    putus(r, 1, 30);
    expect(r.pembuat).toBe(2);
  });

  it('pembuat yang keluar di ruang tunggu: peran pindah', () => {
    const r = ruangPenuh(['Riyo', 'Rani', 'Dimas']);
    keluar(r, 0);
    expect(r.kursi[0].jenis).toBe('kosong');
    expect(r.pembuat).toBe(1);
    expect(aturPembuat(r)).toBe(false);
  });

  it('ruang dihapus kalau tidak ada lagi pemain manusia; putus koneksi masih dihitung', () => {
    const r = ruangPenuh(['Riyo', 'Rani'], 1);
    aturSiap(r, 1, true);
    mulai(r, 0, 0);
    putus(r, 0, 1);
    putus(r, 1, 1);
    expect(ruangHarusDihapus(r)).toBe(false);
    keluar(r, 0);
    expect(ruangHarusDihapus(r)).toBe(false);
    keluar(r, 1);
    expect(ruangHarusDihapus(r)).toBe(true);
  });

  it('pemain yang keluar saat bermain diganti bot dengan nama yang sama sampai permainan selesai', () => {
    const r = ruangPenuh(['Riyo', 'Rani']);
    aturSiap(r, 1, true);
    mulai(r, 0, 0);
    keluar(r, 1);
    expect(r.kursi[1]).toMatchObject({ jenis: 'bot', nama: 'Rani', token: null, pengganti: true });
  });
});
