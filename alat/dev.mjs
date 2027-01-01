// npm run dev: server permainan (tsx watch, port 4174) dan Vite (port 5173) dalam satu perintah.
// Keduanya memuat ulang otomatis kalau kode berubah. Ctrl+C menghentikan keduanya.
// Tanpa pustaka tambahan: hanya child_process dari Node.

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const akar = fileURLToPath(new URL('..', import.meta.url));
const port = process.env.PORT_SERVER ?? '4174';
const bin = (n) => `${akar}node_modules/.bin/${n}`;

const proses = [
  ['server', bin('tsx'), ['watch', 'src/server/utama.ts'], { PORT: port }],
  ['vite', bin('vite'), [], { PORT_SERVER: port }],
].map(([nama, cmd, arg, env]) => {
  const p = spawn(cmd, arg, { cwd: akar, stdio: 'inherit', env: { ...process.env, ...env } });
  p.on('exit', (kode) => {
    console.log(`[dev] ${nama} berhenti (${kode ?? 'sinyal'}).`);
    berhenti();
  });
  return p;
});

let sudah = false;
function berhenti() {
  if (sudah) return;
  sudah = true;
  for (const p of proses) if (p.exitCode === null) p.kill('SIGTERM');
  setTimeout(() => process.exit(0), 500);
}
process.on('SIGINT', berhenti);
process.on('SIGTERM', berhenti);
console.log(`[dev] Buka http://127.0.0.1:5173/ (server permainan di port ${port}).`);
