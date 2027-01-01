// Vite untuk tampilan. Halaman ada di src/tampilan/web/, hasil bangun ke dist/web/.
// Saat pengembangan: npm run dev menjalankan server permainan (tsx watch, port 4174) dan Vite
// (port 5173) sekaligus, lihat alat/dev.mjs. Vite meneruskan WebSocket /ws ke server itu.
// Saat dipakai: npm run build, lalu npm start melayani dist/web dan /ws dari satu port.
// Semua port hanya di 127.0.0.1.

import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

/** Port server permainan saat pengembangan (npm run server:dev), supaya tidak bentrok dengan layanan di 4173. */
const PORT_SERVER_DEV = Number(process.env.PORT_SERVER ?? 4174);

export default defineConfig({
  root: fileURLToPath(new URL('./src/tampilan/web', import.meta.url)),
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/ws': { target: `ws://127.0.0.1:${PORT_SERVER_DEV}`, ws: true },
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
    allowedHosts: ['konglomerat.surelden.com'],
  },
  build: {
    outDir: fileURLToPath(new URL('./dist/web', import.meta.url)),
    emptyOutDir: true,
    target: 'es2022',
  },
});
