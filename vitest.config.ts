// Konfigurasi tes terpisah dari vite.config.ts, supaya akar tes tetap folder proyek
// (vite.config.ts memakai akar src/tampilan/web/ untuk halaman).

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: '.',
    include: ['tes/**/*.test.ts'],
  },
});
