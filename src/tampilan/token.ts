// Token kursi yang disimpan peramban (kartu-dan-aturan.md 8): hanya pemain semula yang bisa
// mengambil kembali kursinya. Disimpan per kode ruang di satu kunci localStorage.
// Gudang diberikan pemanggil (localStorage di peramban, tiruan di tes).

export interface Gudang {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export interface KursiSimpan {
  kode: string;
  token: string;
  /** Jam peramban saat disimpan, untuk mengurutkan yang terbaru. */
  waktu: number;
}

export const KUNCI_TOKEN = 'konglomerat-kursi';
/** Paling banyak ruang yang diingat. Yang paling lama dibuang. */
export const MAKS_TOKEN = 5;

/** Semua kursi yang diingat, terbaru di depan. Isi yang rusak diabaikan. */
export function daftarKursi(g: Gudang): KursiSimpan[] {
  let isi: unknown;
  try {
    isi = JSON.parse(g.getItem(KUNCI_TOKEN) ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(isi)) return [];
  return isi
    .filter((x): x is KursiSimpan => !!x && typeof x.kode === 'string' && typeof x.token === 'string' && typeof x.waktu === 'number')
    .sort((a, b) => b.waktu - a.waktu);
}

function tulis(g: Gudang, daftar: KursiSimpan[]): void {
  try {
    if (daftar.length) g.setItem(KUNCI_TOKEN, JSON.stringify(daftar.slice(0, MAKS_TOKEN)));
    else g.removeItem(KUNCI_TOKEN);
  } catch {
    // Peramban menolak menyimpan (mode pribadi): kursi tidak bisa diambil kembali setelah halaman ditutup.
  }
}

export function simpanToken(g: Gudang, kode: string, token: string, waktu: number): void {
  tulis(g, [{ kode, token, waktu }, ...daftarKursi(g).filter((x) => x.kode !== kode)]);
}

export function ambilToken(g: Gudang, kode: string): string | null {
  return daftarKursi(g).find((x) => x.kode === kode)?.token ?? null;
}

export function hapusToken(g: Gudang, kode: string): void {
  const lama = daftarKursi(g);
  if (lama.some((x) => x.kode === kode)) tulis(g, lama.filter((x) => x.kode !== kode));
}

/** Gudang di memori, untuk peramban yang menolak localStorage dan untuk tes. */
export function gudangMemori(): Gudang & { isi: Map<string, string> } {
  const isi = new Map<string, string>();
  return {
    isi,
    getItem: (k) => isi.get(k) ?? null,
    setItem: (k, v) => void isi.set(k, v),
    removeItem: (k) => void isi.delete(k),
  };
}
