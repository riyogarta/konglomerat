// Semua jenis pesan antara tampilan (klien) dan server, lewat WebSocket di /ws.
// Setiap pesan adalah satu objek JSON dengan kolom `t` sebagai jenisnya.
//
// Aturan penting (CLAUDE.md, kartu-dan-aturan.md 8):
// - Server yang menentukan semuanya. Klien hanya mengirim keinginan pemain.
// - Tiap kursi hanya menerima pandangan kursinya sendiri (src/bot/pandangan.ts),
//   langkah sah miliknya, dan data ruang yang boleh dilihat semua pemain.
//   Tangan lawan, urutan dek, dan token pemain lain tidak pernah dikirim.

import type { Langkah } from '../aturan/langkah.js';
import type { Pandangan } from '../bot/pandangan.js';

export type Tahap = 'tunggu' | 'main' | 'selesai';
export type JenisKursi = 'manusia' | 'bot' | 'kosong';

/** Opsi permainan (8, Opsi permainan). batasWaktu dalam detik, 0 = tanpa batas waktu. */
export interface OpsiRuang {
  bebasGantiWarna: boolean;
  kartuTambahan: boolean;
  batasWaktu: number;
  /** Menang juga dengan bank minimal 60 Kong. Tidak ada di ruang yang disimpan sebelum opsi ini. */
  menangBank?: boolean;
}

/** Satu kursi seperti yang dilihat semua pemain di ruang itu. */
export interface KursiTampil {
  jenis: JenisKursi;
  /** Kosong untuk kursi kosong. */
  nama: string;
  /** Ruang tunggu: sudah menekan Siap Bermain. Bot selalu siap. */
  siap: boolean;
  /** Layar pemenang: sudah menekan Ronde Baru. Bot dan kursi yang sedang dimainkan bot selalu siap. */
  siapRonde: boolean;
  /** Manusia: sedang tersambung. Bot selalu true. */
  terhubung: boolean;
  /** Kursi manusia yang sedang dimainkan bot sementara (latar ungu, nama tetap). */
  diganti: boolean;
  pembuat: boolean;
}

/** Data ruang yang dikirim ke satu kursi. */
export interface RuangTampil {
  kode: string;
  tahap: Tahap;
  kursi: KursiTampil[];
  /** Kursi penerima pesan ini. */
  kursiSaya: number;
  /** Kursi pembuat ruang sekarang, null kalau tidak ada manusia yang bisa memegangnya. */
  pembuat: number | null;
  opsi: OpsiRuang;
  /** Permainan berhenti sementara karena tidak ada manusia yang tersambung. */
  berhenti: boolean;
  /** Permainan ke berapa di ruang ini (0 = belum pernah main). */
  ronde: number;
  /** Layar pemenang: kursi yang jalan pertama di ronde berikutnya, null kalau diacak (7.2). */
  jalanPertama: number | null;
  /** Kursi penerima sudah minta kursinya kembali dan menunggu giliran bot selesai. */
  mintaKembali: boolean;
}

// ---------------------------------------------------------------------------
// Klien ke server
// ---------------------------------------------------------------------------

export type PesanKlien =
  // Layar depan
  /** Buat ruang baru. Pengirim menjadi pembuat ruang di kursi 0. */
  | { t: 'buat'; nama: string }
  /** Masuk ke ruang teman dengan kode 4 karakter. Hanya saat ruang masih di ruang tunggu. */
  | { t: 'gabung'; kode: string; nama: string }
  /** Ambil kembali kursi sendiri dengan token yang disimpan peramban. */
  | { t: 'kembali'; kode: string; token: string }
  /** Tanya apakah kursi dengan token ini masih ada (untuk tombol Kembali di layar depan). */
  | { t: 'periksa'; kode: string; token: string }
  // Ruang tunggu (yang bertanda * hanya pembuat ruang)
  /** * Jumlah kursi 2 sampai 5. Kursi yang dibuang harus kosong atau bot. */
  | { t: 'jumlahKursi'; jumlah: number }
  /** * Isi kursi kosong dengan bot (nama acak). */
  | { t: 'isiBot'; kursi: number }
  /** * Kosongkan kursi bot. */
  | { t: 'kosongkan'; kursi: number }
  /** * Keluarkan pemain manusia lain dari ruang. Kursinya menjadi kosong. */
  | { t: 'tendang'; kursi: number }
  /** * Nyalakan atau matikan opsi. Membatalkan siap pemain lain. */
  | { t: 'opsi'; nama: 'bebasGantiWarna' | 'kartuTambahan' | 'menangBank'; nilai: boolean }
  /** * Batas Waktu naik (+1) atau turun (-1) satu langkah: 0, 180, 240, 300, lalu +60. */
  | { t: 'waktu'; arah: 1 | -1 }
  /** Siap Bermain (true) atau batalkan (false). Bukan untuk pembuat ruang. */
  | { t: 'siap'; siap: boolean }
  /** * Mulai permainan. Sekaligus tanda siap pembuat ruang. */
  | { t: 'mulai' }
  // Permainan
  /**
   * Satu langkah permainan. Server memeriksanya dengan terapkan().
   * versi (boleh tidak diisi): versi meja yang dilihat pemain. Kalau meja sudah berubah,
   * langkah ditolak dengan "Meja sudah berubah." supaya ketukan ganda tidak terkirim dua kali.
   */
  | { t: 'langkah'; langkah: Langkah; versi?: number }
  /** Minta catatan permainan lengkap (riwayat saat baris catatan diketuk). */
  | { t: 'catatan' }
  /** * Ganti pemain yang diam dengan bot sementara. */
  | { t: 'gantiBot'; kursi: number }
  /** Pemain yang kursinya dimainkan bot sementara minta kendali kembali. */
  | { t: 'ambilKembali' }
  /** Tombol OK di kotak pemberitahuan (harta diambil). nomor: nomor kotak terakhir yang dilihat. */
  | { t: 'ok'; nomor?: number }
  // Layar pemenang
  /** Tanda siap main ronde lagi. */
  | { t: 'rondeBaru' }
  /** * Kembali ke ruang tunggu dengan pemain yang sama. */
  | { t: 'ruangTunggu' }
  /** Keluar dari ruang. Kursi tidak bisa diambil kembali. */
  | { t: 'keluar' };

// ---------------------------------------------------------------------------
// Server ke klien
// ---------------------------------------------------------------------------

export type PesanServer =
  /** Berhasil masuk ruang (buat, gabung, atau kembali). Simpan kode dan token di peramban. */
  | { t: 'masuk'; kode: string; kursi: number; token: string }
  /** Jawaban untuk 'periksa'. dimainkanBot: kursinya sedang dimainkan bot sementara. */
  | { t: 'kursi'; kode: string; ada: boolean; tahap: Tahap | null; dimainkanBot: boolean }
  /** Keadaan ruang terbaru. Dikirim setiap ada perubahan. */
  | { t: 'ruang'; ruang: RuangTampil }
  /**
   * Meja untuk kursi ini (bentuk Kiriman di src/tampilan/sumber.ts, ditambah versi dan waktu).
   * sah kosong kalau bukan saatnya melangkah atau kursi sedang dimainkan bot.
   * versi naik setiap keadaan permainan berubah.
   * sisaWaktu: milidetik sampai server memilihkan langkah untuk kursi ini, null kalau tidak dibatasi.
   * pandangan.log hanya berisi BATAS_LOG baris terakhir; logAwal = nomor baris pertamanya
   * di catatan lengkap (minta dengan 'catatan').
   */
  | {
      t: 'meja'; versi: number; pandangan: Pandangan; sah: Langkah[]; sisaWaktu: number | null; logAwal: number;
      /** Milidetik sampai kotak pemberitahuan kursi ini tertutup sendiri, null kalau tidak ada kotak terbuka. */
      sisaKotak?: number | null;
    }
  /** Catatan permainan lengkap (jawaban untuk 'catatan'). */
  | { t: 'catatan'; log: string[] }
  /** Pemberitahuan singkat untuk ditampilkan, misalnya "Dimas siap main ronde lagi." */
  | { t: 'kabar'; teks: string }
  /** Permintaan ditolak. Setelah langkah ditolak, server mengirim ulang 'meja' terbaru. */
  | { t: 'tolak'; alasan: string }
  /** Sudah keluar dari ruang (jawaban untuk 'keluar'). Hapus token di peramban. */
  | { t: 'sudahKeluar' }
  /** Dikeluarkan pembuat ruang. Hapus token di peramban, kembali ke layar depan dengan PESAN_DEPAN.dikeluarkan. */
  | { t: 'dikeluarkan' };

/** Jumlah baris catatan terakhir yang ikut di setiap pesan 'meja'. */
export const BATAS_LOG = 40;

/** Pesan penolakan yang dipakai layar depan (9). */
export const PESAN_DEPAN = {
  namaKosong: 'Nama belum diisi.',
  kodeKurang: 'Kode kurang lengkap.',
  tidakAda: 'Ruang tidak ditemukan.',
  sudahMulai: 'Permainan sudah mulai.',
  penuh: 'Ruang sudah penuh.',
  ruangHabis: 'Server sedang penuh. Coba buat ruang lagi nanti.',
  tokenSalah: 'Kursimu di ruang ini tidak ditemukan.',
  belumMasuk: 'Kamu belum masuk ruang.',
  mejaBerubah: 'Meja sudah berubah.',
  dibukaLain: 'Kursimu dibuka di tempat lain.',
  dikeluarkan: 'Kamu dikeluarkan dari ruang oleh pembuat ruang.',
  pesanSalah: 'Pesan tidak dikenal.',
} as const;
