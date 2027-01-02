// Opsi Menang Bank 60 (keputusan pemilik gim 2 Januari 2027, 7.1 dan Opsi permainan).

import { describe, expect, it } from 'vitest';
import { permainanBaru } from '../src/aturan/mulai.js';
import { BATAS_MENANG_BANK, cekMenang, menangLewatBank, periksaMenang, totalBank } from '../src/aturan/meja.js';
import { nilaiKartu, idDek } from '../src/aturan/kartu.js';
import type { Keadaan } from '../src/aturan/keadaan.js';
import { buatRuang, aturOpsi, gabung } from '../src/server/tunggu.js';

/** Isi bank kursi s dengan kartu bernilai dari dek sampai totalnya minimal target. */
function isiBank(k: Keadaan, s: number, target: number): void {
  const uang = idDek(false).filter((id) => nilaiKartu(id) > 0).sort((a, b) => nilaiKartu(b) - nilaiKartu(a));
  k.pemain[s].bank = [];
  for (const id of uang) {
    if (totalBank(k.pemain[s]) >= target) break;
    k.pemain[s].bank.push(id);
  }
}

const baru = (menangBank: boolean) => permainanBaru(['A', 'B', 'C'], { kartuTambahan: false, bebasGantiWarna: false, menangBank }, 7, 0);

describe('Menang Bank 60 di aturan', () => {
  it('opsi mati: bank 60 tidak membuat menang', () => {
    const k = baru(false);
    isiBank(k, 1, BATAS_MENANG_BANK);
    expect(totalBank(k.pemain[1])).toBeGreaterThanOrEqual(BATAS_MENANG_BANK);
    expect(menangLewatBank(k, 1)).toBe(false);
    expect(cekMenang(k)).toBeNull();
  });

  it('opsi nyala: bank minimal 60 menang, juga di giliran pemain lain', () => {
    const k = baru(true);
    isiBank(k, 1, BATAS_MENANG_BANK);
    periksaMenang(k);
    expect(k.pemenang).toBe(1);
    expect(k.fase).toBe('selesai');
  });

  it('opsi nyala: bank di bawah 60 belum menang', () => {
    const k = baru(true);
    k.pemain[1].bank = [];
    expect(cekMenang(k)).toBeNull();
  });

  it('dua pemain memenuhi syarat: yang sedang giliran menang dulu', () => {
    const k = baru(true);
    isiBank(k, 2, BATAS_MENANG_BANK);
    const sisa = idDek(false).filter((id) => nilaiKartu(id) > 0 && !k.pemain[2].bank.includes(id));
    k.pemain[1].bank = sisa.slice(0, 40);
    expect(totalBank(k.pemain[1])).toBeGreaterThanOrEqual(BATAS_MENANG_BANK);
    k.giliran = 2;
    expect(cekMenang(k)).toBe(2);
  });
});

describe('Menang Bank 60 di ruang tunggu', () => {
  it('bawaan mati, hanya pembuat ruang yang bisa menyalakan', () => {
    const r = buatRuang('ABCD', 1, 'Riyo', 't0');
    gabung(r, 'Rani', 't1');
    expect(r.opsi.menangBank).toBe(false);
    expect(aturOpsi(r, 1, 'menangBank', true).ok).toBe(false);
    expect(aturOpsi(r, 0, 'menangBank', true).ok).toBe(true);
    expect(r.opsi.menangBank).toBe(true);
  });
});
