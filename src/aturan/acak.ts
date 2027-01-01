// Pengacak dengan benih (mulberry32). Keadaannya satu angka 32 bit,
// jadi bisa disimpan di keadaan permainan dan dikembalikan oleh
// Peninjauan Kembali (7.13) supaya kocokan berikutnya sama persis.

/** Mengambil angka acak 0 <= x < 1 dan keadaan pengacak berikutnya. */
export function acak(keadaan: number): [number, number] {
  const s = (keadaan + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const x = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [x, s];
}

/** Bilangan bulat 0 <= n < batas. */
export function acakBulat(keadaan: number, batas: number): [number, number] {
  const [x, s] = acak(keadaan);
  return [Math.floor(x * batas), s];
}

/** Kocok salinan larik (Fisher-Yates). Larik masukan tidak diubah. */
export function kocok<T>(keadaan: number, larik: readonly T[]): [T[], number] {
  const a = [...larik];
  let s = keadaan >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    let j: number;
    [j, s] = acakBulat(s, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return [a, s];
}
