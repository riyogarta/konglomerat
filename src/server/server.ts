// Server Node (kartu-dan-aturan.md 10): berkas tampilan dari dist/web dan WebSocket di /ws.
// Hanya mendengar di 127.0.0.1. Cloudflare Tunnel meneruskan HTTPS dan WSS ke port ini.
// Jam dan penjadwal bot ada di sini; semua aturan ruang ada di lobi.ts dan berkas lain yang murni.

import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { randomBytes, randomInt } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { Lobi, type Sambungan } from './lobi.js';
import type { PesanKlien, PesanServer } from './pesan.js';

export interface OpsiServer {
  /** Port, 0 = pilih port bebas (untuk tes). */
  port: number;
  /** Folder berkas tampilan hasil npm run build. */
  web: string;
  /** Folder data, null kalau tidak disimpan. */
  data: string | null;
  /** Jeda antar langkah bot (milidetik). */
  jedaBot?: number;
  /** Selang ping WebSocket (milidetik). */
  selangPing?: number;
  /** Jam (milidetik). Bawaan Date.now. */
  jam?: () => number;
  /** Benih acak kode ruang. Bawaan acak dari crypto. */
  benih?: number;
  /** Untuk tes: dipanggil tepat sebelum satu pesan dikirim ke satu sambungan. */
  pantau?: (duduk: { kode: string; kursi: number } | null, p: PesanServer, lobi: Lobi) => void;
}

export interface ServerJalan {
  port: number;
  lobi: Lobi;
  http: Server;
  tutup(): Promise<void>;
}

const JENIS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

/** Ukuran paling besar satu pesan dari klien. */
const MAKS_PESAN = 64 * 1024;

async function layaniBerkas(web: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end();
    return;
  }
  const akar = resolve(web);
  let jalur = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  if (jalur.endsWith('/')) jalur += 'index.html';
  const berkas = resolve(akar, '.' + normalize(jalur));
  if (berkas !== akar && !berkas.startsWith(akar + sep)) {
    res.writeHead(403).end();
    return;
  }
  let isi: Buffer;
  let nama = berkas;
  try {
    if (!(await stat(nama)).isFile()) throw new Error();
    isi = await readFile(nama);
  } catch {
    // Alamat lain dijawab dengan halaman utama, supaya tautan langsung tetap terbuka.
    nama = join(akar, 'index.html');
    try {
      isi = await readFile(nama);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Tampilan belum dibangun. Jalankan npm run build.');
      return;
    }
  }
  const cache = nama.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache';
  res.writeHead(200, { 'content-type': JENIS[extname(nama)] ?? 'application/octet-stream', 'cache-control': cache });
  res.end(req.method === 'HEAD' ? undefined : isi);
}

export function jalankanServer(o: OpsiServer): Promise<ServerJalan> {
  const jam = o.jam ?? Date.now;
  const lobi = new Lobi({
    jam,
    token: () => randomBytes(18).toString('base64url'),
    benih: o.benih ?? randomInt(0, 0xffffffff),
    jedaBot: o.jedaBot ?? 700,
    data: o.data,
  });

  const http = createServer((req, res) => {
    layaniBerkas(o.web, req, res).catch(() => res.writeHead(500).end());
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAKS_PESAN });
  http.on('upgrade', (req, socket, head) => {
    if (new URL(req.url ?? '/', 'http://x').pathname !== '/ws') {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  // Penjadwal: satu pengatur waktu untuk bot dan Batas Waktu semua ruang.
  let jadwal: NodeJS.Timeout | null = null;
  const atur = () => {
    if (jadwal) clearTimeout(jadwal);
    jadwal = null;
    const t = lobi.detakBerikut();
    if (t === null) return;
    jadwal = setTimeout(() => {
      jadwal = null;
      lobi.detak();
      atur();
    }, Math.max(0, Math.min(t - jam(), 60_000)));
  };

  const hidup = new WeakSet<WebSocket>();
  wss.on('connection', (ws: WebSocket) => {
    hidup.add(ws);
    ws.on('pong', () => hidup.add(ws));
    const s: Sambungan = {
      kirim(p: PesanServer) {
        if (ws.readyState !== WebSocket.OPEN) return;
        o.pantau?.(lobi.posisi(s), p, lobi);
        ws.send(JSON.stringify(p));
      },
    };
    ws.on('message', (data, biner) => {
      let p: PesanKlien;
      try {
        if (biner) throw new Error();
        p = JSON.parse(data.toString());
      } catch {
        s.kirim({ t: 'tolak', alasan: 'Pesan tidak dikenal.' });
        return;
      }
      try {
        lobi.terima(s, p);
      } catch (e) {
        console.error('Kesalahan saat memproses pesan:', e);
        s.kirim({ t: 'tolak', alasan: 'Terjadi kesalahan di server.' });
      }
      atur();
    });
    ws.on('close', () => {
      lobi.lepas(s);
      atur();
    });
    ws.on('error', () => ws.terminate());
  });

  // Ping berkala supaya koneksi yang diam tidak diputus, dan koneksi mati dibersihkan (10).
  const ping = setInterval(() => {
    for (const ws of wss.clients) {
      if (!hidup.has(ws)) {
        ws.terminate();
        continue;
      }
      hidup.delete(ws);
      ws.ping();
    }
  }, o.selangPing ?? 25_000);

  return new Promise((jadi, gagal) => {
    http.once('error', gagal);
    http.listen(o.port, '127.0.0.1', () => {
      const alamat = http.address();
      const port = typeof alamat === 'object' && alamat ? alamat.port : o.port;
      atur();
      jadi({
        port,
        lobi,
        http,
        tutup: () =>
          new Promise<void>((selesai) => {
            clearInterval(ping);
            if (jadwal) clearTimeout(jadwal);
            for (const ws of wss.clients) ws.terminate();
            wss.close();
            http.close(() => selesai());
          }),
      });
    });
  });
}
