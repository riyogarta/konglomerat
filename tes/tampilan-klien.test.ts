// Tahap 4 bagian 2: logika klien tanpa peramban. Pesan server menjadi keadaan layar,
// token kursi per kode ruang, tombol Kembali, dan sambung ulang dengan jeda bertambah.

import { describe, expect, it } from 'vitest';
import { Klien, KUNCI_SESI, jedaSambung, type PenanganSoket } from '../src/tampilan/klien.js';
import { alamatWs, SumberServer } from '../src/tampilan/sumber-server.js';
import { ambilToken, daftarKursi, gudangMemori, hapusToken, KUNCI_TOKEN, MAKS_TOKEN, simpanToken } from '../src/tampilan/token.js';
import { PESAN_DEPAN, type PesanKlien, type PesanServer, type RuangTampil } from '../src/server/pesan.js';
import { siapkan } from './bantu.js';
import { pandangan } from '../src/bot/pandangan.js';
import { langkahSah } from '../src/aturan/sah.js';

/** Server tiruan: mencatat sambungan dan pesan, jam dan penunda diatur tes. */
function siapkanKlien(awal?: { gudang?: ReturnType<typeof gudangMemori>; sesi?: ReturnType<typeof gudangMemori> }) {
  const soket: { h: PenanganSoket; keluar: PesanKlien[]; tertutup: boolean }[] = [];
  const tunda: { fn: () => void; ms: number; batal: boolean }[] = [];
  let jam = 1000;
  const gudang = awal?.gudang ?? gudangMemori();
  const sesi = awal?.sesi ?? gudangMemori();
  const k = new Klien({
    sambung(h) {
      const s = { h, keluar: [] as PesanKlien[], tertutup: false };
      soket.push(s);
      return { kirim: (t) => s.keluar.push(JSON.parse(t)), tutup: () => (s.tertutup = true) };
    },
    gudang,
    sesi,
    jam: () => jam,
    tunda(fn, ms) {
      const x = { fn, ms, batal: false };
      tunda.push(x);
      return () => (x.batal = true);
    },
  });
  const akhir = () => soket[soket.length - 1];
  const dari = (p: PesanServer) => akhir().h.pesan(JSON.stringify(p));
  return { k, soket, tunda, gudang, sesi, akhir, dari, majukan: (ms: number) => (jam += ms) };
}

function ruang(tahap: RuangTampil['tahap'], kursiSaya = 0): RuangTampil {
  return {
    kode: 'KM7T', tahap, kursiSaya, pembuat: 0, berhenti: false, ronde: 0, jalanPertama: null, mintaKembali: false,
    opsi: { bebasGantiWarna: false, kartuTambahan: false, batasWaktu: 0 },
    kursi: [
      { jenis: 'manusia', nama: 'Riyo', siap: false, siapRonde: false, terhubung: true, diganti: false, pembuat: true },
      { jenis: 'bot', nama: 'Lari Pagi', siap: true, siapRonde: false, terhubung: true, diganti: false, pembuat: false },
    ],
  };
}

function pesanMeja(versi: number, sisaWaktu: number | null = null): PesanServer {
  const k = siapkan(2);
  return { t: 'meja', versi, pandangan: pandangan(k, 0), sah: langkahSah(k, 0), sisaWaktu, logAwal: 0 };
}

describe('jeda sambung ulang', () => {
  it('bertambah dua kali lipat dan berhenti di 10 detik', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 9].map(jedaSambung)).toEqual([500, 1000, 2000, 4000, 8000, 10000, 10000, 10000]);
  });

  it('putus: tanda putus muncul, sambung ulang setelah jedanya, lalu kembali dengan token', () => {
    const t = siapkanKlien();
    t.k.mulai();
    t.akhir().h.buka();
    t.k.buat('Riyo');
    expect(t.akhir().keluar).toEqual([{ t: 'buat', nama: 'Riyo' }]);
    t.dari({ t: 'masuk', kode: 'KM7T', kursi: 0, token: 'rahasia' });
    t.dari({ t: 'ruang', ruang: ruang('main') });
    expect(t.k.layar).toBe('main');

    t.akhir().h.tutup();
    expect(t.k.putus).toBe(true);
    expect(t.tunda.map((x) => x.ms)).toEqual([500]);
    t.tunda[0].fn();
    // Gagal lagi: jeda berikutnya lebih lama.
    t.akhir().h.tutup();
    expect(t.tunda.map((x) => x.ms)).toEqual([500, 1000]);
    t.tunda[1].fn();
    t.akhir().h.buka();
    expect(t.k.putus).toBe(false);
    expect(t.akhir().keluar).toEqual([{ t: 'kembali', kode: 'KM7T', token: 'rahasia' }]);
    // Setelah tersambung, hitungan jeda mulai dari awal lagi.
    t.akhir().h.tutup();
    expect(t.tunda.at(-1)!.ms).toBe(500);
  });

  it('pesan dari sambungan lama yang sudah diganti diabaikan', () => {
    const t = siapkanKlien();
    t.k.mulai();
    const lama = t.akhir();
    lama.h.buka();
    lama.h.tutup();
    t.tunda[0].fn();
    lama.h.pesan(JSON.stringify({ t: 'masuk', kode: 'ABCD', kursi: 1, token: 'x' }));
    expect(t.k.kode).toBeNull();
  });

  it('langkah saat putus tidak terkirim dan dilaporkan', () => {
    const t = siapkanKlien();
    t.k.mulai();
    const s = new SumberServer(t.k);
    const h = s.kirim({ jenis: 'selesai' });
    expect(h.ok).toBe(false);
  });
});

describe('token kursi', () => {
  it('disimpan per kode ruang, terbaru di depan, paling banyak 5', () => {
    const g = gudangMemori();
    for (let i = 0; i < 7; i++) simpanToken(g, `K${i}AA`, `t${i}`, i);
    const d = daftarKursi(g);
    expect(d).toHaveLength(MAKS_TOKEN);
    expect(d[0].kode).toBe('K6AA');
    expect(ambilToken(g, 'K0AA')).toBeNull();
    simpanToken(g, 'K3AA', 'baru', 99);
    expect(ambilToken(g, 'K3AA')).toBe('baru');
    expect(daftarKursi(g).filter((x) => x.kode === 'K3AA')).toHaveLength(1);
    hapusToken(g, 'K3AA');
    expect(ambilToken(g, 'K3AA')).toBeNull();
  });

  it('isi yang rusak diabaikan', () => {
    const g = gudangMemori();
    g.setItem(KUNCI_TOKEN, '{rusak');
    expect(daftarKursi(g)).toEqual([]);
    g.setItem(KUNCI_TOKEN, JSON.stringify([{ kode: 'AB' }, { kode: 'KM7T', token: 'x', waktu: 1 }]));
    expect(daftarKursi(g).map((x) => x.kode)).toEqual(['KM7T']);
  });

  it('pesan masuk menyimpan token; sudahKeluar menghapusnya', () => {
    const t = siapkanKlien();
    t.k.mulai();
    t.akhir().h.buka();
    t.dari({ t: 'masuk', kode: 'KM7T', kursi: 2, token: 'rahasia' });
    expect(ambilToken(t.gudang, 'KM7T')).toBe('rahasia');
    expect(t.sesi.getItem(KUNCI_SESI)).toBe('KM7T');
    t.dari({ t: 'sudahKeluar' });
    expect(ambilToken(t.gudang, 'KM7T')).toBeNull();
    expect(t.k.layar).toBe('depan');
    expect(t.sesi.getItem(KUNCI_SESI)).toBeNull();
  });
});

describe('layar depan', () => {
  it('nama kosong dan kode kurang ditolak tanpa mengirim apa-apa', () => {
    const t = siapkanKlien();
    t.k.mulai();
    t.akhir().h.buka();
    t.k.buat('  ');
    expect(t.k.salah).toBe(PESAN_DEPAN.namaKosong);
    t.k.gabung('KM7', 'Rani');
    expect(t.k.salah).toBe(PESAN_DEPAN.kodeKurang);
    expect(t.akhir().keluar).toEqual([]);
  });

  it('penolakan server di layar depan menjadi teks salah', () => {
    const t = siapkanKlien();
    t.k.mulai();
    t.akhir().h.buka();
    t.k.gabung('BT9Z', 'Rani');
    t.dari({ t: 'tolak', alasan: PESAN_DEPAN.sudahMulai });
    expect(t.k.salah).toBe(PESAN_DEPAN.sudahMulai);
    expect(t.k.layar).toBe('depan');
  });

  it('pesan sebelum tersambung dikirim begitu sambungan terbuka', () => {
    const t = siapkanKlien();
    t.k.mulai();
    t.k.buat('Riyo');
    expect(t.akhir().keluar).toEqual([]);
    t.akhir().h.buka();
    expect(t.akhir().keluar).toEqual([{ t: 'buat', nama: 'Riyo' }]);
  });

  it('tombol Kembali: periksa semua token, kursi yang tidak ada dibuang', () => {
    const gudang = gudangMemori();
    simpanToken(gudang, 'BT4X', 'a', 2);
    simpanToken(gudang, 'HILG', 'b', 1);
    const t = siapkanKlien({ gudang });
    t.k.mulai();
    t.akhir().h.buka();
    expect(t.akhir().keluar).toEqual([
      { t: 'periksa', kode: 'BT4X', token: 'a' },
      { t: 'periksa', kode: 'HILG', token: 'b' },
    ]);
    t.dari({ t: 'kursi', kode: 'BT4X', ada: true, tahap: 'main', dimainkanBot: true });
    t.dari({ t: 'kursi', kode: 'HILG', ada: false, tahap: null, dimainkanBot: false });
    expect(t.k.balik).toEqual([{ kode: 'BT4X', tahap: 'main', dimainkanBot: true }]);
    expect(ambilToken(gudang, 'HILG')).toBeNull();
    t.k.kembali('BT4X');
    expect(t.akhir().keluar.at(-1)).toEqual({ t: 'kembali', kode: 'BT4X', token: 'a' });
  });

  it('muat ulang halaman di tengah permainan langsung kembali ke ruang yang sama', () => {
    const gudang = gudangMemori();
    const sesi = gudangMemori();
    simpanToken(gudang, 'KM7T', 'rahasia', 1);
    sesi.setItem(KUNCI_SESI, 'KM7T');
    const t = siapkanKlien({ gudang, sesi });
    t.k.mulai();
    t.akhir().h.buka();
    expect(t.akhir().keluar).toEqual([{ t: 'kembali', kode: 'KM7T', token: 'rahasia' }]);
  });

  it('kembali dengan token yang sudah tidak berlaku: token dibuang, layar depan', () => {
    const gudang = gudangMemori();
    const sesi = gudangMemori();
    simpanToken(gudang, 'KM7T', 'lama', 1);
    sesi.setItem(KUNCI_SESI, 'KM7T');
    const t = siapkanKlien({ gudang, sesi });
    t.k.mulai();
    t.akhir().h.buka();
    t.dari({ t: 'tolak', alasan: PESAN_DEPAN.tidakAda });
    expect(t.k.layar).toBe('depan');
    expect(t.k.salah).toBe(PESAN_DEPAN.tidakAda);
    expect(ambilToken(gudang, 'KM7T')).toBeNull();
  });

  it('kursi dibuka di tempat lain: layar depan, tidak merebut kembali otomatis', () => {
    const t = siapkanKlien();
    t.k.mulai();
    t.akhir().h.buka();
    t.dari({ t: 'masuk', kode: 'KM7T', kursi: 0, token: 'rahasia' });
    t.dari({ t: 'ruang', ruang: ruang('main') });
    t.dari({ t: 'tolak', alasan: PESAN_DEPAN.dibukaLain });
    expect(t.k.layar).toBe('depan');
    expect(t.k.salah).toBe(PESAN_DEPAN.dibukaLain);
    expect(ambilToken(t.gudang, 'KM7T')).toBe('rahasia');
  });
});

describe('pesan server ke keadaan layar', () => {
  it('tahap ruang menentukan layar; meja memakai versi dan sisa waktu', () => {
    const t = siapkanKlien();
    t.k.mulai();
    t.akhir().h.buka();
    const diterima: number[] = [];
    const s = new SumberServer(t.k);
    s.dengar((x) => diterima.push(x.sah.length));
    t.k.saatMeja = (x) => s.kabari(x);
    t.dari({ t: 'masuk', kode: 'KM7T', kursi: 0, token: 'r' });
    t.dari({ t: 'ruang', ruang: ruang('tunggu') });
    expect(t.k.layar).toBe('tunggu');
    t.dari({ t: 'ruang', ruang: ruang('main') });
    t.dari(pesanMeja(7, 180_000));
    expect(t.k.layar).toBe('main');
    expect(t.k.versi).toBe(7);
    expect(t.k.meja!.tenggat).toBe(1000 + 180_000);
    expect(diterima).toHaveLength(1);
    s.kirim({ jenis: 'selesai' });
    expect(t.akhir().keluar.at(-1)).toEqual({ t: 'langkah', langkah: { jenis: 'selesai' }, versi: 7 });
    t.dari({ t: 'ruang', ruang: ruang('selesai') });
    expect(t.k.layar).toBe('selesai');
    t.dari({ t: 'ruang', ruang: ruang('tunggu') });
    expect(t.k.meja).toBeNull();
  });

  it('kabar dan penolakan di meja diteruskan ke layar', () => {
    const t = siapkanKlien();
    t.k.mulai();
    t.akhir().h.buka();
    const kabar: string[] = [];
    const tolak: string[] = [];
    t.k.saatKabar = (x) => kabar.push(x);
    t.k.saatTolak = (x) => tolak.push(x);
    t.dari({ t: 'masuk', kode: 'KM7T', kursi: 0, token: 'r' });
    t.dari({ t: 'ruang', ruang: ruang('main') });
    t.dari({ t: 'kabar', teks: 'Rani siap bermain.' });
    t.dari({ t: 'tolak', alasan: PESAN_DEPAN.mejaBerubah });
    expect(kabar).toEqual(['Rani siap bermain.']);
    expect(tolak).toEqual([PESAN_DEPAN.mejaBerubah]);
  });

  it('catatan lengkap sampai ke peminta', () => {
    const t = siapkanKlien();
    t.k.mulai();
    t.akhir().h.buka();
    let log: string[] = [];
    new SumberServer(t.k).mintaCatatan((x) => (log = x));
    expect(t.akhir().keluar).toEqual([{ t: 'catatan' }]);
    t.dari({ t: 'catatan', log: ['a', 'b'] });
    expect(log).toEqual(['a', 'b']);
  });

  it('alamat WebSocket mengikuti protokol halaman', () => {
    expect(alamatWs({ protocol: 'https:', host: 'konglomerat.surelden.com' })).toBe('wss://konglomerat.surelden.com/ws');
    expect(alamatWs({ protocol: 'http:', host: '127.0.0.1:5173' })).toBe('ws://127.0.0.1:5173/ws');
  });
});
