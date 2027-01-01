// Data kartu (bagian 1 sampai 6).

import { describe, expect, it } from 'vitest';
import { DEK_DASAR, DEK_TAMBAHAN, TEKS, kartu } from '../src/aturan/kartu.js';
import { INFO_WARNA } from '../src/aturan/warna.js';

const hitung = (jenis: string) => DEK_DASAR.filter((k) => k.jenis === jenis).length;

describe('isi dek (bagian 1)', () => {
  it('115 kartu dasar dengan jumlah per kelompok', () => {
    expect(DEK_DASAR.length).toBe(115);
    expect(hitung('uang')).toBe(18);
    expect(hitung('properti')).toBe(28);
    expect(hitung('dwiwarna')).toBe(9);
    expect(hitung('bebas')).toBe(2);
    expect(hitung('sewa')).toBe(16);
    expect(hitung('aksi')).toBe(42);
  });

  it('10 kartu tambahan, terpisah dari dek dasar', () => {
    expect(DEK_TAMBAHAN.length).toBe(10);
    expect(DEK_DASAR.some((k) => k.jenis === 'aksi' && k.tambahan)).toBe(false);
  });

  it('id kartu unik', () => {
    const id = [...DEK_DASAR, ...DEK_TAMBAHAN].map((k) => k.id);
    expect(new Set(id).size).toBe(id.length);
  });
});

describe('nilai dan jumlah', () => {
  it('pecahan uang 4/4/3/3/2/1/1 (bagian 2)', () => {
    const n: Record<number, number> = {};
    for (const k of DEK_DASAR) if (k.jenis === 'uang') n[k.nilai] = (n[k.nilai] ?? 0) + 1;
    expect(n).toEqual({ 1: 4, 2: 4, 3: 3, 4: 3, 5: 2, 10: 1, 15: 1 });
  });

  it('properti per warna sesuai ukuran set, nilai mengikuti warna (bagian 3)', () => {
    for (const [w, info] of Object.entries(INFO_WARNA)) {
      const p = DEK_DASAR.filter((k) => k.jenis === 'properti' && k.warna === w);
      expect(p.length, w).toBe(info.ukuranSet);
      for (const k of p) expect(k.nilai).toBe(info.nilai);
    }
  });

  it('nama lokasi dan kota tercetak', () => {
    expect(kartu('p12')).toMatchObject({ nama: 'Jam Gadang', kota: 'Bukittinggi', warna: 'merah' });
    expect(kartu('p20')).toMatchObject({ nama: 'Raja Ampat', kota: 'Papua Barat Daya', warna: 'hijau' });
  });

  it('jumlah kartu aksi per jenis (bagian 6)', () => {
    const n: Record<string, number> = {};
    for (const k of DEK_DASAR) if (k.jenis === 'aksi') n[k.aksi] = (n[k.aksi] ?? 0) + 1;
    expect(n).toEqual({
      steal_set: 3, steal_color: 3, steal_one_each: 3, strip_properties: 2, steal_bank_each: 3,
      strip_bank: 2, swap_bank: 2, charge_ten: 3, force_debt: 3, steal_hand_type: 3,
      rent_booster: 3, draw_to_seven: 4, extra_turn: 3, block: 5,
    });
  });

  it('Properti Bebas bernilai 0, Inflasi tidak punya nilai bank', () => {
    expect(kartu('b01').nilai).toBe(0);
    expect(kartu('t10').nilai).toBeNull();
  });
});

describe('teks kartu', () => {
  it('teks persis tabel yang disetujui', () => {
    expect(kartu('a38').nama).toBe('Tidak!');
    expect(kartu('a38')).toMatchObject({ teks: TEKS.block });
    expect(TEKS.block).toBe(
      'Batalkan kartu lawan yang mengenaimu. Bisa dipakai kapan saja, juga untuk membalas Tidak! lawan. Kecuali Inflasi dan Peninjauan Kembali.',
    );
    expect(TEKS.extra_turn).toBe('Giliranmu lagi. Letakkan sampai 3 kartu.');
  });

  it('tidak ada tanda pisah panjang di teks kartu', () => {
    for (const t of Object.values(TEKS)) expect(/[\u2013\u2014]/.test(t)).toBe(false);
  });
});
