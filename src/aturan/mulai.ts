// Membuat permainan baru dan memulai giliran pertama (7.2, 7.3).

import { buatPermainan, type Keadaan, type Opsi } from './keadaan.js';
import { mulaiGiliran } from './giliran.js';

export function permainanBaru(nama: string[], opsi: Opsi, benih: number, pemainPertama: number): Keadaan {
  const k = buatPermainan(nama, opsi, benih, pemainPertama);
  mulaiGiliran(k);
  return k;
}
