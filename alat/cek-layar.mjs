// Pemeriksaan meja di peramban ukuran ponsel (revisi tampilan 1 Januari 2027, tahap 4 bagian 2).
// Membuat ruang 5 kursi (1 manusia dan 4 bot, Kartu Tambahan aktif) lewat server, lalu memeriksa
// meja di 360x640 dan 390x710: semua bagian tetap terlihat, tulisan minimal 13 piksel,
// tombol minimal 44 piksel tinggi.
// Pakai: jalankan npm run dev, lalu node alat/cek-layar.mjs [alamat] (bawaan http://127.0.0.1:5173/)

import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';

const alamat = process.argv[2] ?? 'http://127.0.0.1:5173/';
const akar = `${homedir()}/.cache/ms-playwright`;
const versi = readdirSync(akar).find((d) => d.startsWith('chromium-'));
const browser = await chromium.launch({ executablePath: `${akar}/${versi}/chrome-linux/chrome` });
let gagal = 0;

for (const [w, h] of [[360, 640], [390, 710]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await page.goto(alamat);
  await page.fill('#nama', 'Riyo');
  await page.click('#buat');
  await page.waitForSelector('#tunggu');
  await page.click('[data-jumlah="5"]');
  for (let i = 1; i < 5; i++) {
    await page.waitForSelector(`[data-isibot="${i}"]`);
    await page.click(`[data-isibot="${i}"]`);
  }
  await page.waitForSelector('[data-kosongkan="4"]');
  await page.click('#op-tambahan');
  await page.waitForSelector('#aktif');
  await page.click('#mulai');
  await page.waitForSelector('#kartu');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const hasil = await page.evaluate(() => {
    const masalah = [];
    const vh = innerHeight;
    for (const id of ['lawan', 'atas', 'jalan', 'tangan']) {
      const r = document.getElementById(id).getBoundingClientRect();
      if (r.top < 0 || r.bottom > vh + 0.5 || r.height === 0) masalah.push(`#${id} di luar layar (${r.top.toFixed(0)}-${r.bottom.toFixed(0)})`);
    }
    const tengah = document.getElementById('tengah').getBoundingClientRect();
    if (tengah.height < 80) masalah.push(`#tengah terlalu pendek: ${tengah.height.toFixed(0)}`);
    // Tulisan: semua elemen berisi teks yang terlihat.
    const kecil = new Set();
    for (const el of document.querySelectorAll('#app *')) {
      if (el.closest('#tirai') || el.closest('svg')) continue;
      const ada = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!ada) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const f = parseFloat(getComputedStyle(el).fontSize);
      if (f < 13 - 0.01) kecil.add(`${el.tagName.toLowerCase()}.${el.className} ${f}px "${el.textContent.trim().slice(0, 20)}"`);
    }
    for (const k of kecil) masalah.push(`tulisan kecil: ${k}`);
    for (const b of document.querySelectorAll('#app button')) {
      if (b.closest('#tirai')) continue;
      const r = b.getBoundingClientRect();
      if (!r.width) continue;
      if (b.closest('#kartu') || b.closest('.cip')) continue;
      if (r.height < 44 - 0.5) masalah.push(`tombol pendek: #${b.id}.${b.className} ${r.height.toFixed(0)}px`);
    }
    // Papan lawan: nama dan kotak warna tidak keluar dari papannya.
    for (const l of document.querySelectorAll('#lawan .l')) {
      const r = l.getBoundingClientRect();
      for (const c of l.querySelectorAll('*')) {
        const q = c.getBoundingClientRect();
        if (q.width && (q.right > r.right + 1 || q.bottom > r.bottom + 1)) {
          masalah.push(`papan lawan meluap: ${c.className}`);
          break;
        }
      }
    }
    return { masalah, lawan: document.querySelectorAll('#lawan .l').length };
  });
  await page.screenshot({ path: `/home/syne/syne/workspace/outputs/meja-${w}x${h}.png` });
  console.log(`${w}x${h}: ${hasil.lawan} lawan, ${hasil.masalah.length ? hasil.masalah.length + ' masalah' : 'bersih'}`);
  for (const m of hasil.masalah) console.log('  - ' + m);
  gagal += hasil.masalah.length;
  await page.close();
}
await browser.close();
process.exit(gagal ? 1 : 0);
