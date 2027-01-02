/// <reference lib="dom" />
// Baris kartu tangan bisa digeser dengan mouse (laporan pemilik gim 2 Januari 2027): roda mouse
// menggeser baris ke samping, dan tekan-seret menggulirnya. Klik tanpa seretan tetap membuka kartu.
// Sentuhan dan keyboard tidak diubah.

/** Jarak gerak (piksel) sebelum tekanan mouse dianggap seretan, bukan klik. */
export const AMBANG_SERET = 6;

function baris(e: Event, id: string): HTMLElement | null {
  const k = (e.target as Element | null)?.closest?.(`#${id}`) as HTMLElement | null;
  return k && k.scrollWidth > k.clientWidth ? k : null;
}

export function pasangGeserMouse(akar: HTMLElement, id = 'kartu'): void {
  akar.addEventListener('wheel', (e) => {
    const k = baris(e, id);
    if (!k) return;
    // Trackpad yang sudah menggeser ke samping dibiarkan.
    if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    const satuan = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? k.clientWidth : 1;
    k.scrollLeft += e.deltaY * satuan;
    e.preventDefault();
  }, { passive: false });

  let seret: { k: HTMLElement; x: number; kiri: number; jalan: boolean; id: number } | null = null;
  let abaikanKlik = false;
  akar.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const k = baris(e, id);
    if (k) seret = { k, x: e.clientX, kiri: k.scrollLeft, jalan: false, id: e.pointerId };
  });
  akar.addEventListener('pointermove', (e) => {
    if (!seret || e.pointerId !== seret.id) return;
    const dx = e.clientX - seret.x;
    if (!seret.jalan) {
      if (Math.abs(dx) < AMBANG_SERET) return;
      seret.jalan = true;
      seret.k.classList.add('diseret');
      seret.k.setPointerCapture?.(e.pointerId);
    }
    seret.k.scrollLeft = seret.kiri - dx;
    e.preventDefault();
  });
  const selesai = (e: PointerEvent) => {
    if (!seret || e.pointerId !== seret.id) return;
    if (seret.jalan) {
      seret.k.classList.remove('diseret');
      // Klik yang menyusul akhir seretan jangan membuka kartu.
      abaikanKlik = true;
      setTimeout(() => (abaikanKlik = false), 0);
    }
    seret = null;
  };
  akar.addEventListener('pointerup', selesai);
  akar.addEventListener('pointercancel', selesai);
  akar.addEventListener('click', (e) => {
    if (!abaikanKlik) return;
    abaikanKlik = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);
  // Gambar kartu jangan ikut terseret sebagai gambar.
  akar.addEventListener('dragstart', (e) => {
    if ((e.target as Element | null)?.closest?.(`#${id}`)) e.preventDefault();
  });
}
