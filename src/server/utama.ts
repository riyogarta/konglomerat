// Titik masuk server: npm start (pemakaian) dan npm run server:dev (memuat ulang otomatis).
// Port dari PORT (bawaan 4173), hanya di 127.0.0.1. Data ruang di folder data/ proyek.

import { fileURLToPath } from 'node:url';
import { jalankanServer } from './server.js';

const akar = fileURLToPath(new URL('../../', import.meta.url));
const port = Number(process.env.PORT ?? 4173);

const s = await jalankanServer({
  port: Number.isInteger(port) && port >= 0 ? port : 4173,
  web: `${akar}dist/web`,
  data: `${akar}data`,
  jedaBot: Number(process.env.JEDA_BOT ?? 700),
});
console.log(`Konglomerat berjalan di http://127.0.0.1:${s.port} (WebSocket /ws). Ruang tersimpan: ${s.lobi.ruang.size}.`);

const berhenti = () => {
  s.tutup().then(() => process.exit(0));
};
process.on('SIGINT', berhenti);
process.on('SIGTERM', berhenti);
