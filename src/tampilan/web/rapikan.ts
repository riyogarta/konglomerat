/// <reference lib="dom" />
// Kartu kecil: keterangan yang tidak muat disembunyikan, cukup gambar dan nama.
// Kartu besar (.besar) tingginya mengikuti isi, jadi keterangannya selalu tampil utuh.

export function rapikanKartu(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('.k').forEach((c) => {
    if (c.closest('.besar')) return;
    const isi = c.querySelector<HTMLElement>(':scope > div > p, :scope > div > .s');
    if (!isi) return;
    isi.classList.remove('lbh');
    const kartu = c.getBoundingClientRect();
    if (!kartu.height) return;
    const r = isi.getBoundingClientRect();
    if (r.bottom > kartu.bottom + 0.5 || isi.scrollHeight > isi.clientHeight + 1) isi.classList.add('lbh');
  });
}
