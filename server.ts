import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  CountdownConfig,
  CountdownRundownItem,
  GalleryItem,
  LetterContent,
  MusicConfig,
  MusicMode,
  MusicTrack,
  PublicBirthdayContent,
  QuizQuestion,
  TimelineItem,
  WishEntry,
} from './src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IS_PROD = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;
const PROJECT_ROOT = IS_PROD ? path.resolve(__dirname, '..') : __dirname;
const DATA_DIR = path.resolve(PROJECT_ROOT, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Signing key strictly kept in memory (never written to disk or .env.example)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ENV_ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();
const ENV_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const VIEWER_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

interface StoreAdmin {
  email: string;
  passwordHash: string; // "saltHex:hashHex" via scrypt
}

interface StoreSettings {
  privacyGateEnabled: boolean;
  privacyGateHint: string;
  privacyCodeHash: string; // optional scrypt hash
}

interface BirthdayStore {
  admin: StoreAdmin;
  settings: StoreSettings;
  letter: LetterContent;
  gallery: GalleryItem[];
  timeline: TimelineItem[];
  quiz: QuizQuestion[];
  music: MusicConfig;
  countdown: CountdownConfig;
  wishes: WishEntry[];
}

function defaultStore(): BirthdayStore {
  return {
    admin: {
      email: ENV_ADMIN_EMAIL || '',
      passwordHash: '',
    },
    settings: {
      privacyGateEnabled: false,
      privacyGateHint: 'Tanggal lahir Sheril (format DDMMYYYY contoh 01012007)',
      privacyCodeHash: '',
    },
    letter: {
      recipientName: 'Sheril',
      senderName: 'Nara',
      age: 20,
      birthDateLabel: '1 Januari 2007',
      celebrationDateLabel: '1 Januari 2027',
      envelopeSubtitle:
        'Surat dan beberapa kenangan untuk hari spesialmu. Sederhana tapi setiap katanya dari hati semoga bisa membuatmu tersenyum.',
      heroTitle: 'Selamat Ulang Tahun ke-20 Sheril.',
      heroSubtitle:
        'Di tanggal 1 Januari ini ada satu hal yang lebih istimewa dari tahun baru untuk dirayakan yaitu hari kelahiranmu.\n\nHari ini aku merayakan perjalananmu serta setiap perjuangan yang sudah kamu lewati dan kebaikan yang membuatmu begitu berarti. Semoga di usia baru ini kamu selalu bahagia kuat dan punya alasan untuk tersenyum. ❤️',
      letterHeading: 'Surat untuk Sheril di Usia 20 Tahun',
      letterGreeting: 'Sherilku',
      letterBody:
        'Rasanya baru kemarin kita bercerita banyak hal dan hari ini kamu sudah genap 20 tahun. Sejak 1 Januari 2007 tanggal ini selalu istimewa bagiku karena pada hari itu seseorang yang berarti dilahirkan.\n\nTerima kasih untuk hal-hal sederhana yang mungkin tak selalu kamu sadari seperti sudah mendengarkan ceritaku menemani hariku dan menghadirkan tawa. Aku juga mengagumi ketulusan serta kebaikanmu pada orang lain.\n\nWebsite sederhana ini kubuat sebagai tempat menyimpan kenangan berupa foto lagu dan perjalanan waktu kita. Kapan pun kamu lelah merindu atau butuh penghiburan kembalilah ke sini dan ingat bahwa kehadiranmu begitu berarti.\n\nDi usia 20 tahun ini semoga kamu selalu sehat tenang dan kuat menghadapi setiap tantangan. Semoga impianmu menemukan jalannya dan setiap usahamu membuahkan hasil terbaik.\n\nJangan terlalu keras pada dirimu sendiri ya. Kamu tidak harus selalu kuat atau terburu-buru. Beri waktu untuk beristirahat dan hargai setiap pencapaianmu.\n\nSelamat ulang tahun ke-20 Sheril. Terima kasih sudah menjadi bagian dari ceritaku. Semoga tahun ini penuh alasan untuk tersenyum dan bahagia.\n\nAku bersyukur mengenalmu dan bisa menyampaikan semua ini kepadamu.',
      letterClosing: 'Dengan penuh cinta dan doa baik',
      closingQuote:
        'Di antara ramai tahun baru yang paling kusyukuri tetap sama yaitu merayakan hari lahirmu.',
    },
    gallery: [
      {
        id: 'mem-1',
        kind: 'image',
        url: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_20.04.00_54320c1b.jpeg',
        title: 'Senyum dan Kedipan Manis',
        caption: 'Sandaran sederhana yang selalu membuat suasana terasa hangat dan penuh tawa.',
        story:
          'Momen sederhana seperti duduk bersebelahan dan berfoto sambil tertawa justru paling susah dilupakan. Bahkan maskot di belakang ikut tersenyum dan mengedip seperti ikut merayakan hari yang menyenangkan ini.',
        dateLabel: 'Kenangan Manis',
        category: 'Bersama',
        order: 0,
        createdAt: new Date('2026-12-01T10:00:00.000Z').toISOString(),
        motif: 'rose',
      },
      {
        id: 'mem-2',
        kind: 'image',
        url: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_20.00.08_afe6009b.jpeg',
        title: 'Genggaman yang Menenangkan',
        caption: 'Tidak perlu banyak kata cukup saling menggenggam saja sudah terasa cukup.',
        story:
          'Di antara ramainya hari selalu ada ketenangan tersendiri saat tangan kita saling bertemu. Sederhana tapi selalu berhasil menjadi pengingat bahwa kita tidak berjalan sendirian.',
        dateLabel: 'Hangat',
        category: 'Bersama',
        order: 1,
        createdAt: new Date('2026-12-02T10:00:00.000Z').toISOString(),
        motif: 'envelope',
      },
      {
        id: 'mem-3',
        kind: 'image',
        url: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_20.01.18_182cc96b.jpeg',
        title: 'Matcha Boba Berdua',
        caption: 'Dua gelas matcha manis dan dua pose jari yang selalu bikin senyum.',
        story:
          'Hal seru selalu datang dari rencana mendadak yang sederhana. Duduk santai sambil menikmati minuman favorit dan bercanda hal lucu sampai lupa waktu.',
        dateLabel: 'Momen Seru',
        category: 'Kuliner',
        order: 2,
        createdAt: new Date('2026-12-03T10:00:00.000Z').toISOString(),
        motif: 'camera',
      },
      {
        id: 'mem-4',
        kind: 'image',
        url: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_20.03.59_6bc6f681.jpeg',
        title: 'Cermin dan Pose Andalan',
        caption: 'Satu jepretan cermin yang selalu berhasil menangkap gaya apa adanya kita.',
        story:
          'Tidak pernah gagal jadi foto favorit karena ekspresi spontannya selalu terasa nyata. Semoga masih banyak cermin dan tempat baru lain yang kita abadikan bersama.',
        dateLabel: 'Favorit',
        category: 'Bersama',
        order: 3,
        createdAt: new Date('2026-12-04T10:00:00.000Z').toISOString(),
        motif: 'camera',
      },
      {
        id: 'mem-5',
        kind: 'image',
        url: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_19.59.22_7fa4c1c9.jpeg',
        title: 'Cerita di Malam Hari',
        caption: 'Pose ceria di penghujung hari yang selalu terasa hangat untuk dikenang.',
        story:
          'Entah seberapa lelah hari sebelumnya obrolan santai di malam hari selalu menutup semuanya dengan senyum. Selamat memasuki usia ke-20 Sheril semoga ceriamu selalu menyala.',
        dateLabel: 'Malam Hangat',
        category: 'Spesial',
        order: 4,
        createdAt: new Date('2026-12-05T10:00:00.000Z').toISOString(),
        motif: 'moon',
      },
      ...[
        { id: 'mem-6', file: 'WhatsApp_Image_2026-12-31_at_00.02.18_8ae346a2.jpeg', title: 'Tatapan Dekat Berdua', caption: 'Pose iseng berkacamata di bawah atap kayu yang hangat.', story: 'Kadang foto jarak dekat tanpa banyak aba-aba justru jadi potret paling jujur dari kedekatan kita.', dateLabel: 'Momen Dekat', category: 'Bersama', motif: 'camera' as const },
        { id: 'mem-7', file: 'WhatsApp_Image_2026-12-30_at_23.59.41_b73efd49.jpeg', title: 'Empat Gaya di Cermin', caption: 'Satu kolase penuh gaya dari senyum malu sampai ekspresi jail.', story: 'Dalam empat kotak kecil ini semua sisi seru kita terasa lengkap dalam satu bingkai sederhana.', dateLabel: 'Kolase Seru', category: 'Favorit', motif: 'camera' as const },
        { id: 'mem-8', file: 'WhatsApp_Image_2026-12-31_at_00.10.12__2__f6ccd9c9.jpeg', title: 'Langit Biru Pegunungan', caption: 'Terasering hijau yang luas di bawah cuaca cerah.', story: 'Melihat pemandangan setenang ini selalu mengingatkan betapa menyenangkan berjalan jauh bersama orang yang tepat.', dateLabel: 'Alam Tenang', category: 'Jalan', motif: 'spark' as const },
        { id: 'mem-9', file: 'WhatsApp_Image_2026-12-31_at_00.10.12__1__6c780887.jpeg', title: 'Taman Malam Berbintang', caption: 'Berhenti sejenak di tengah lampu taman yang hangat.', story: 'Udara malam yang sejuk dan tawa pelan bikin momen jalan singkat ini terasa lebih lama.', dateLabel: 'Malam Santai', category: 'Jalan', motif: 'moon' as const },
        { id: 'mem-10', file: 'WhatsApp_Image_2026-12-31_at_00.10.12__3__87f7c58f.jpeg', title: 'Danau Hijau di Balik Bukit', caption: 'Pemandangan danau dan deretan bukit yang menenangkan mata.', story: 'Satu pemandangan alam yang indah untuk disimpan sebagai penanda perjalanan yang pernah kita lewati bersama.', dateLabel: 'Perjalanan', category: 'Jalan', motif: 'spark' as const },
        { id: 'mem-11', file: 'WhatsApp_Image_2026-12-31_at_00.10.12_299a0956.jpeg', title: 'Dua Minuman di Sofa Oranye', caption: 'Waktu istirahat santai sambil menikmati dua gelas segar.', story: 'Obrolan ringan tanpa buru-buru di sudut kafe yang nyaman selalu jadi pelarian terbaik di sela kesibukan.', dateLabel: 'Waktu Santai', category: 'Kuliner', motif: 'book' as const },
        { id: 'mem-12', file: 'WhatsApp_Image_2026-12-31_at_00.10.13__1__02f07741.jpeg', title: 'Silau Siang di Tepi Danau', caption: 'Tangan menutup silau matahari tapi senyum tetap paling terang.', story: 'Teriknya siang tidak mengurangi serunya foto bareng di pinggir danau yang luas dan tenang.', dateLabel: 'Siang Cerah', category: 'Jalan', motif: 'spark' as const },
        { id: 'mem-13', file: 'WhatsApp_Image_2026-12-31_at_00.10.13__2__bb602383.jpeg', title: 'Bunga Bugenvil Merah Muda', caption: 'Latar bunga cerah yang serasi dengan senyum manis kita.', story: 'Momen berhenti sebentar hanya untuk mengabadikan warna bunga yang cantik di perjalanan siang itu.', dateLabel: 'Musim Mekar', category: 'Favorit', motif: 'rose' as const },
        { id: 'mem-14', file: 'WhatsApp_Image_2026-12-31_at_00.10.13__3__57398c30.jpeg', title: 'Pose Damai di Bawah Kayu', caption: 'Senyum ringan dengan suasana tempat makan yang hangat.', story: 'Tempat sederhana selalu terasa istimewa saat suasananya penuh cerita dan tawa kecil.', dateLabel: 'Santai', category: 'Bersama', motif: 'camera' as const },
        { id: 'mem-15', file: 'WhatsApp_Image_2026-12-31_at_00.10.13_87e4c87e.jpeg', title: 'Duduk Tenang di Tepi Danau', caption: 'Berdampingan di atas batu menikmati angin dan pemandangan air.', story: 'Tidak banyak suara yang dibutuhkan saat duduk berdua sambil memandangi permukaan danau yang tenang.', dateLabel: 'Kenangan Alam', category: 'Favorit', motif: 'rose' as const },
        { id: 'mem-16', file: 'WhatsApp_Image_2026-12-31_at_00.10.14__1__e2f72554.jpeg', title: 'Dua Jari dan Kacamata', caption: 'Jepretan dekat yang penuh gaya dan tawa tanpa jaim.', story: 'Foto spontan seperti ini selalu jadi alasan untuk tersenyum setiap kali membuka ulang album.', dateLabel: 'Spontan', category: 'Favorit', motif: 'camera' as const },
        { id: 'mem-17', file: 'WhatsApp_Image_2026-12-31_at_00.10.14__2__4ae54dd8.jpeg', title: 'Dinding Kuning Cerah', caption: 'Warna latar hangat yang ikut menceriakan ekspresi berdua.', story: 'Setiap sudut baru yang kita singgahi rasanya selalu punya satu alasan untuk dijadikan kenangan.', dateLabel: 'Jalan Sore', category: 'Bersama', motif: 'spark' as const },
        { id: 'mem-18', file: 'WhatsApp_Image_2026-12-31_at_00.10.14_376e3305.jpeg', title: 'Sore di Sudut Kafe', caption: 'Pose santai menjelang senja setelah hari yang panjang.', story: 'Cukup duduk sebentar sambil bertukar cerita untuk mengembalikan semangat di sore hari.', dateLabel: 'Sore Hangat', category: 'Kuliner', motif: 'moon' as const },
        { id: 'mem-19', file: 'WhatsApp_Image_2026-12-31_at_00.10.15__1__06e91ca8.jpeg', title: 'Teduh di Bawah Pepohonan', caption: 'Nuansa hijau yang sejuk dan gaya damai andalan kita.', story: 'Momen jalan santai di luar ruangan yang selalu terasa ringan dan menyenangkan.', dateLabel: 'Siang Teduh', category: 'Jalan', motif: 'rose' as const },
        { id: 'mem-20', file: 'WhatsApp_Image_2026-12-31_at_00.10.15__2__1fe37662.jpeg', title: 'Pantulan Cermin Bergaris', caption: 'Gaya kompak dengan kemeja marun di depan cermin unik.', story: 'Tidak pernah melewatkan kesempatan berfoto di cermin menarik setiap kali mampir ke tempat baru.', dateLabel: 'Cermin Favorit', category: 'Bersama', motif: 'camera' as const },
        { id: 'mem-21', file: 'WhatsApp_Image_2026-12-31_at_00.10.15__3__e659c190.jpeg', title: 'Cermin Cembung Lampu Biru', caption: 'Sudut unik di Plaza Ambarrukmo dengan pantulan cahaya biru.', story: 'Lensa cembung selalu bikin gaya terlihat lucu dan berbeda dari foto biasanya.', dateLabel: 'Jalan Kota', category: 'Favorit', motif: 'spark' as const },
        { id: 'mem-22', file: 'WhatsApp_Image_2026-12-31_at_00.10.16__1__0b93fb50.jpeg', title: 'Cetakan Foto Kotak Kecil', caption: 'Lembar kenangan photobooth yang bisa terus disimpan.', story: 'Melihat lembaran cetak kecil seperti ini bikin setiap tawa di bilik foto terasa hidup kembali.', dateLabel: 'Photobooth', category: 'Spesial', motif: 'envelope' as const },
        { id: 'mem-23', file: 'WhatsApp_Image_2026-12-31_at_00.10.15_33e6c088.jpeg', title: 'Sudut Tinggi di Luar Ruang', caption: 'Potret ceria dari atas dengan senyum yang sama hangatnya.', story: 'Gaya sederhana saat menikmati udara terbuka bersama tanpa perlu rencana rumit.', dateLabel: 'Siang Santai', category: 'Jalan', motif: 'camera' as const },
        { id: 'mem-24', file: 'WhatsApp_Image_2026-12-31_at_00.10.17_2010324f.jpeg', title: 'Meja Penuh Cerita Makan', caption: 'Dua mangkuk hangat dan minuman segar untuk mengisi tenaga.', story: 'Makan bersama selalu terasa lebih lahap ketika ditemani cerita seru dari awal sampai akhir.', dateLabel: 'Makan Berdua', category: 'Kuliner', motif: 'book' as const },
        { id: 'mem-25', file: 'WhatsApp_Image_2026-12-31_at_00.10.16_108c0030.jpeg', title: 'Dua Gelas Kopi Dingin', caption: 'Teman ngobrol manis dari Fore Coffee untuk siang hari.', story: 'Dua cangkir minuman dingin cukup untuk menemani banyak rencana dan obrolan ringan.', dateLabel: 'Ngopi Santai', category: 'Kuliner', motif: 'book' as const },
        { id: 'mem-26', file: 'WhatsApp_Image_2026-12-31_at_00.10.16__2__8df20469.jpeg', title: 'Senja Emas di Balik Gunung', caption: 'Siluet hangat saat matahari perlahan turun di cakrawala.', story: 'Satu dari pemandangan senja paling tenang yang ingin selalu dikenang di awal usia baru.', dateLabel: 'Senja Spesial', category: 'Spesial', motif: 'moon' as const },
        { id: 'mem-27', file: 'WhatsApp_Image_2026-12-31_at_00.04.55_0a748a63.jpeg', title: 'Cermin Penuh di Dinding Merah', caption: 'Potret utuh dari ujung kepala sampai langkah di samping skuter.', story: 'Momen singkat di perjalanan yang tetap terasa seru untuk disimpan dalam album.', dateLabel: 'Di Jalan', category: 'Jalan', motif: 'camera' as const },
        { id: 'mem-28', file: 'WhatsApp_Image_2026-12-31_at_00.04.56__1__7782fa77.jpeg', title: 'Sandaran Bahu Hangat', caption: 'Dekat dan tenang seperti tidak ingin waktu berjalan cepat.', story: 'Ada rasa aman sederhana setiap kali kita berhenti sejenak dan tersenyum bersebelahan.', dateLabel: 'Momen Manis', category: 'Favorit', motif: 'rose' as const },
        { id: 'mem-29', file: 'WhatsApp_Image_2026-12-31_at_00.04.56__2__e0388783.jpeg', title: 'Tawa Lebar Berbaju Hitam', caption: 'Dua senyum paling lepas dalam satu jepretan sederhana.', story: 'Tawa sejujur ini yang selalu ingin kuingat di setiap tahun yang datang berikutnya.', dateLabel: 'Tawa Ceria', category: 'Favorit', motif: 'spark' as const },
        { id: 'mem-30', file: 'WhatsApp_Image_2026-12-31_at_00.04.57__1__ba3b5681.jpeg', title: 'Udara Malam Berjaket', caption: 'Cerita larut di luar ruangan yang tetap terasa akrab.', story: 'Dingin malam tidak pernah jadi masalah kalau ditemani obrolan hangat berdua.', dateLabel: 'Malam Santai', category: 'Jalan', motif: 'moon' as const },
        { id: 'mem-31', file: 'WhatsApp_Image_2026-12-31_at_00.04.56_463d3ef7.jpeg', title: 'Dua Laptop dan Kopi', caption: 'Momen produktif ditemani kopi santai di Bento Coffee.', story: 'Mengerjakan tugas dan rencana terasa jauh lebih ringan saat duduk bersebelahan.', dateLabel: 'Nugas Bareng', category: 'Kuliner', motif: 'book' as const },
        { id: 'mem-32', file: 'WhatsApp_Image_2026-12-31_at_00.04.57__2__613b8624.jpeg', title: 'Lampu Kota dari Atap', caption: 'Pemandangan jalanan malam yang gemerlap dan tenang.', story: 'Menikmati suasana kota dari atas sambil mengobrol santai menutup hari dengan manis.', dateLabel: 'Malam Kota', category: 'Jalan', motif: 'moon' as const },
        { id: 'mem-33', file: 'WhatsApp_Image_2026-12-31_at_00.04.57__3__b2436f99.jpeg', title: 'Cardigan Biru di Malam Hari', caption: 'Senyum lembut sebelum malam berakhir dengan tenang.', story: 'Setiap pertemuan sederhana selalu meninggalkan cerita kecil yang bikin kangen.', dateLabel: 'Malam Hangat', category: 'Bersama', motif: 'moon' as const },
        { id: 'mem-34', file: 'WhatsApp_Image_2026-12-31_at_00.04.57_d2fd281c.jpeg', title: 'Dua Gelas Kuning Segar', caption: 'Pose dua jari di depan minuman dingin yang menyegarkan.', story: 'Jajan minuman ringan di sela hari selalu berhasil menaikkan suasana hati.', dateLabel: 'Jajan Seru', category: 'Kuliner', motif: 'spark' as const },
        { id: 'mem-35', file: 'WhatsApp_Image_2026-12-31_at_00.04.58__1__9dbd2f25.jpeg', title: 'Ayam Krispi di Meja Marmer', caption: 'Makan siang nikmat bersama segelas es teh dingin.', story: 'Selera sederhana yang selalu jadi pilihan aman saat bingung mau makan apa.', dateLabel: 'Makan Siang', category: 'Kuliner', motif: 'book' as const },
        { id: 'mem-36', file: 'WhatsApp_Image_2026-12-31_at_00.04.58__3__f90e1db7.jpeg', title: 'Cermin Lucu Kurispi Chikin', caption: 'Gaya ceria di depan stiker lucu tempat makan favorit.', story: 'Selalu saja ada tempat foto menggemaskan bahkan saat sedang menunggu pesanan.', dateLabel: 'Gaya Ceria', category: 'Kuliner', motif: 'camera' as const },
        { id: 'mem-37', file: 'WhatsApp_Image_2026-12-31_at_00.04.58__2__8861ff9f.jpeg', title: 'Kedipan Ceria Berdua', caption: 'Kemeja kotak dan senyum jahil yang tidak pernah membosankan.', story: 'Ekspresi spontan seperti ini bikin halaman album terasa penuh energi baik.', dateLabel: 'Ceria', category: 'Bersama', motif: 'rose' as const },
        { id: 'mem-38', file: 'WhatsApp_Image_2026-12-31_at_00.04.58_106b350f.jpeg', title: 'Cermin Jalan di Malam Hari', caption: 'Pantulan merah cembung di sudut jalan yang sepi.', story: 'Berhenti sebentar saat lewat cermin jalan selalu menghasilkan kenangan paling unik.', dateLabel: 'Unik', category: 'Jalan', motif: 'moon' as const },
        { id: 'mem-39', file: 'WhatsApp_Image_2026-12-31_at_00.04.59__1__25a42d8f.jpeg', title: 'Pose Kocak di Restoran', caption: 'Mata terpejam dan tangan di kepala penuh tawa ringan.', story: 'Tidak perlu selalu rapi untuk membuat foto yang menyenangkan dikenang.', dateLabel: 'Kocak', category: 'Kuliner', motif: 'spark' as const },
        { id: 'mem-40', file: 'WhatsApp_Image_2026-12-31_at_00.04.59__2__9040e59e.jpeg', title: 'Dua Es Krim Lembut', caption: 'Penutup manis sederhana yang selalu bikin hati senang.', story: 'Momen singkat makan es krim bersama sebelum pulang selalu terasa hangat.', dateLabel: 'Penutup Manis', category: 'Kuliner', motif: 'rose' as const },
        { id: 'mem-41', file: 'WhatsApp_Image_2026-12-31_at_00.04.59_916db770.jpeg', title: 'Paket Lengkap Kurispi Chikin', caption: 'Dua es teh dingin dan santapan hangat di meja.', story: 'Langganan yang tidak pernah gagal mengisi perut sekaligus menemani cerita sore.', dateLabel: 'Santapan', category: 'Kuliner', motif: 'book' as const },
        { id: 'mem-42', file: 'WhatsApp_Image_2026-12-31_at_00.05.00__1__de5ac723.jpeg', title: 'Langkah di Lorong Kampus', caption: 'Berhenti sebentar untuk foto bersama di sela aktivitas.', story: 'Pertemuan singkat di hari sibuk tetap selalu terasa berharga untuk diabadikan.', dateLabel: 'Aktivitas', category: 'Bersama', motif: 'camera' as const },
        { id: 'mem-43', file: 'WhatsApp_Image_2026-12-31_at_00.05.00__2__98f3364e.jpeg', title: 'Menunggu Tanpa Bosan', caption: 'Waktu tunggu terasa cepat selama ditemani senyum ramah.', story: 'Bahkan momen menunggu sederhana bisa berubah jadi foto manis untuk dikenang.', dateLabel: 'Menunggu', category: 'Bersama', motif: 'envelope' as const },
        { id: 'mem-44', file: 'WhatsApp_Image_2026-12-31_at_00.05.00_437e8520.jpeg', title: 'Santai Sore Ayam Krispy', caption: 'Meja sederhana dengan cerita hangat menjelang malam.', story: 'Obrolan ringan sambil makan bersama selalu jadi penutup terbaik untuk hari yang ramai.', dateLabel: 'Makan Sore', category: 'Kuliner', motif: 'book' as const },
        { id: 'mem-45', file: 'WhatsApp_Image_2026-12-31_at_00.05.01_fcbc8e5a.jpeg', title: 'Cermin Kemeja Marun', caption: 'Potret penutup album yang manis dan penuh kehangatan.', story: 'Semoga masih ada banyak foto cermin dan perjalanan indah lain di usia ke-20 Sheril.', dateLabel: 'Spesial', category: 'Spesial', motif: 'rose' as const },
      ].map((p, idx) => ({
        id: p.id,
        kind: 'image' as const,
        url: `/assets/aistudio/${p.file}`,
        title: p.title,
        caption: p.caption,
        story: p.story,
        dateLabel: p.dateLabel,
        category: p.category,
        order: 5 + idx,
        createdAt: new Date(Date.UTC(2026, 11, 6, 10 + idx, 0, 0)).toISOString(),
        motif: p.motif,
      })),
    ],
    timeline: [
      {
        id: 'tl-1',
        dateLabel: '1 Januari 2007 · Telur',
        title: 'Awal Kehadiran yang Baik',
        description:
          'Pada 1 Januari 2007 kamu lahir ke dunia sebagai awal dari senyum tawa dan kebaikan yang kamu bawa untuk sekitarmu termasuk untukku.',
        order: 0,
      },
      {
        id: 'tl-2',
        dateLabel: 'Pertama Kenal · Ulat',
        title: 'Mulai Saling Mengenal',
        description:
          'Semua berawal dari obrolan sederhana yang pelan-pelan terasa nyaman penuh tawa dan membuatku betah mengenalmu.',
        order: 1,
      },
      {
        id: 'tl-3',
        dateLabel: 'Kenangan · Kepompong',
        title: 'Hal yang Mendekatkan',
        description:
          'Perhatian saling menyemangati dan cerita ringan di malam hari membentuk banyak kenangan manis yang selalu ingin kuulang.',
        order: 2,
      },
      {
        id: 'tl-4',
        dateLabel: '1 Januari 2027 · Kupu-Kupu',
        title: 'Selamat Datang Usia 20 Sheril',
        description:
          'Kini kamu siap membentangkan sayap di usia 20. Semoga langkah barumu selalu tenang semua doamu terkabul dan hatimu bahagia.',
        order: 3,
      },
    ],
    quiz: [
      {
        id: 'q-1',
        question: 'Tanggal spesial apa yang bertepatan dengan Tahun Baru?',
        options: ['1 Januari · Hari lahir Sheril', '14 Februari', '31 Desember', '17 Agustus'],
        correctIndex: 0,
        rightFeedback: 'Benar! Hari lahir yang lebih istimewa dari pergantian tahun itu sendiri.',
        wrongFeedback: 'Jawabannya 1 Januari hari lahirmu yang selalu bikin aku tersenyum.',
      },
      {
        id: 'q-2',
        question: 'Di 1 Januari 2027 ini ulang tahun ke berapa yang kamu rayakan?',
        options: ['Ke-18 tahun', 'Ke-19 tahun', 'Ke-20 tahun', 'Ke-21 tahun'],
        correctIndex: 2,
        rightFeedback: 'Tepat! Selamat memasuki usia 20 tahun Sheril.',
        wrongFeedback: 'Dari 2007 ke 2027 itu tepat 20 tahun.',
      },
      {
        id: 'q-3',
        question: 'Hal sederhana apa yang paling enak setelah seharian lelah?',
        options: [
          'Dengar lagu favorit sambil istirahat',
          'Macet panjang di malam hari',
          'Tugas mendadak sebelum tidur',
          'HP lowbat di jalan',
        ],
        correctIndex: 0,
        rightFeedback: 'Setuju! Karena itu kusiapkan lagu pilihan untuk menemanimu di sini.',
        wrongFeedback: 'Wah itu malah makin capek. Lebih enak istirahat sambil dengar lagu tenang.',
      },
      {
        id: 'q-4',
        question: 'Di salah satu foto awal album kita berfoto santai sambil minum apa?',
        options: ['Matcha boba manis', 'Jus wortel panas', 'Kopi hitam pahit', 'Air kelapa muda'],
        correctIndex: 0,
        rightFeedback: 'Tepat banget! Dua gelas matcha boba dan pose dua jari andalan kita.',
        wrongFeedback: 'Coba ingat lagi foto di Mixue. Itu dua gelas matcha boba manis.',
      },
      {
        id: 'q-5',
        question: 'Pemandangan alam mana yang paling bikin tenang dalam perjalanan album kita?',
        options: [
          'Tepi danau dan pegunungan hijau',
          'Gedung parkiran bawah tanah',
          'Lampu merah jam pulang kerja',
          'Lorong pasar yang sesak',
        ],
        correctIndex: 0,
        rightFeedback: 'Benar sekali! Angin tepi danau dan langit biru pegunungan selalu sulit dilupakan.',
        wrongFeedback: 'Pastinya tepi danau dan pegunungan hijau yang sejuk dong.',
      },
      {
        id: 'q-6',
        question: 'Kafe mana tempat dua laptop ikut menemani waktu produktif kita?',
        options: ['Bento Coffee', 'Warung pinggir dermaga', 'Stasiun kereta lama', 'Perpustakaan sekolah'],
        correctIndex: 0,
        rightFeedback: 'Mantap! Nugas bareng di Bento Coffee jadi terasa lebih ringan.',
        wrongFeedback: 'Di album ada fotonya tuh di Bento Coffee bareng dua laptop.',
      },
      {
        id: 'q-7',
        question: 'Momen langka apa yang kita abadikan di atas batu menghadap pegunungan?',
        options: [
          'Siluet senja emas',
          'Hujan es di tengah kota',
          'Pesta kembang api siang bolong',
          'Balapan sepeda gunung',
        ],
        correctIndex: 0,
        rightFeedback: 'Benar! Siluet senja emas itu jadi salah satu potret paling tenang di album.',
        wrongFeedback: 'Coba cek lagi kategori Spesial di album. Itu momen siluet senja emas.',
      },
      {
        id: 'q-8',
        question: 'Pose andalan apa yang paling sering muncul di foto cermin kita?',
        options: [
          'Senyum santai dan gaya dua jari',
          'Membelakangi kamera sambil lari',
          'Tutup muka pakai helm',
          'Berdiri kaku seperti upacara',
        ],
        correctIndex: 0,
        rightFeedback: 'Betul! Senyum lepas dan gaya dua jari selalu berhasil menangkap serunya momen.',
        wrongFeedback: 'Hampir! Gaya favorit kita di cermin ya senyum santai dan dua jari.',
      },
      {
        id: 'q-9',
        question: 'Apa camilan penutup manis sederhana yang kita nikmati berdua di album?',
        options: ['Dua es krim lembut', 'Rujak pedas ekstra cabai', 'Kerupuk kulit jumbo', 'Roti tawar polos'],
        correctIndex: 0,
        rightFeedback: 'Pas sekali! Dua es krim lembut sebelum pulang memang bikin hati ikut manis.',
        wrongFeedback: 'Hehe di album ada dua cone es krim lembut yang manis banget.',
      },
      {
        id: 'q-10',
        question: 'Doa terbaik apa yang paling tulus untuk Sheril di usia ke-20 ini?',
        options: [
          'Selalu sehat tenang dan bahagia',
          'Lupa cara istirahat saat sibuk',
          'Bangun kesiangan tiap ujian',
          'Kehabisan lagu bagus untuk didengar',
        ],
        correctIndex: 0,
        rightFeedback: 'Aamiin! Semoga semua doa baik itu menemani setiap langkah Sheril di usia ke-20.',
        wrongFeedback: 'Tentu doa terbaiknya agar Sheril selalu sehat tenang dan bahagia ya.',
      },
    ],
    music: {
      tracks: [
        {
          id: 'track-1',
          mode: 'mp3',
          title: 'Selamat Ulang Tahun',
          artist: 'Spesial Hari Lahir',
          mp3Url: '/assets/aistudio/YTSave.to_YouTube_Media_uHzGIBJ7xf0_Selamat-Ulang-Tahun_008_256k_86bf9486.m4a',
          spotifyUrl: '',
          youtubeUrl: '',
          spotifyEmbedUrl: '',
          youtubeEmbedUrl: '',
        },
        {
          id: 'track-2',
          mode: 'mp3',
          title: 'My Heart',
          artist: 'Acha Septriasa & Irwansyah',
          mp3Url: '/assets/aistudio/Acha_Septriasa_Irwansyah_-_My_Heart__mp3.pm__c8632937.m4a',
          spotifyUrl: '',
          youtubeUrl: '',
          spotifyEmbedUrl: '',
          youtubeEmbedUrl: '',
        },
        {
          id: 'track-3',
          mode: 'mp3',
          title: 'Bergema Sampai Selamanya',
          artist: 'Nadhif Basalamah',
          mp3Url: '/assets/aistudio/Nadhif_Basalamah_-_bergema_sampai_selamanya__mp3.pm__64d226b4.m4a',
          spotifyUrl: '',
          youtubeUrl: '',
          spotifyEmbedUrl: '',
          youtubeEmbedUrl: '',
        },
        {
          id: 'track-4',
          mode: 'mp3',
          title: 'Shape of My Heart',
          artist: 'Backstreet Boys',
          mp3Url: '/assets/aistudio/Backstreet_Boys_-_Shape_of_My_Heart__mp3.pm__f47a791d.mp3',
          spotifyUrl: '',
          youtubeUrl: '',
          spotifyEmbedUrl: '',
          youtubeEmbedUrl: '',
        },
        {
          id: 'track-5',
          mode: 'mp3',
          title: "I Like You So Much, You'll Know It",
          artist: 'Aviwkila',
          mp3Url: '/assets/aistudio/Aviwkila_-_I_Like_You_so_Much_You_ll_Know_It__mp3.pm__c66b7f9c.mp3',
          spotifyUrl: '',
          youtubeUrl: '',
          spotifyEmbedUrl: '',
          youtubeEmbedUrl: '',
        },
        {
          id: 'track-6',
          mode: 'mp3',
          title: 'Stuck',
          artist: 'LANY',
          mp3Url: '/assets/aistudio/LANY_-_Stuck__mp3.pm__45cc213b.mp3',
          spotifyUrl: '',
          youtubeUrl: '',
          spotifyEmbedUrl: '',
          youtubeEmbedUrl: '',
        },
        {
          id: 'track-7',
          mode: 'mp3',
          title: 'Beautiful in White',
          artist: 'Westlife',
          mp3Url: '/assets/aistudio/Westlife_-_Beautifull_in_White__mp3.pm__746989e9.mp3',
          spotifyUrl: '',
          youtubeUrl: '',
          spotifyEmbedUrl: '',
          youtubeEmbedUrl: '',
        },
      ],
    },
    countdown: {
      targetIso: '2027-01-01T00:00',
      dateLabel: '1 Januari 2027',
      title: '',
      showRundown: false,
      rundown: [],
    },
    wishes: [],
  };
}

const MAX_MUSIC_TRACKS = 10;

function normalizeMusicConfig(raw: unknown, fallback: MusicConfig): MusicConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const allowedModes: MusicMode[] = ['musicbox', 'mp3', 'spotify', 'youtube'];

  if (Array.isArray(obj.tracks)) {
    const tracks: MusicTrack[] = obj.tracks
      .slice(0, MAX_MUSIC_TRACKS)
      .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
      .map((t, idx) => {
        const mode: MusicMode = allowedModes.includes(t.mode as MusicMode)
          ? (t.mode as MusicMode)
          : 'musicbox';
        const mp3Url = safeStr(t.mp3Url, 500);
        const spotifyUrl = safeStr(t.spotifyUrl, 500);
        const youtubeUrl = safeStr(t.youtubeUrl, 500);
        return {
          id: safeStr(t.id, 80) || `track-${idx + 1}`,
          mode,
          title: safeStr(t.title, 120) || `Lagu ${idx + 1}`,
          artist: safeStr(t.artist, 120),
          mp3Url: isSafeMediaUrl(mp3Url) ? mp3Url : '',
          spotifyUrl,
          youtubeUrl,
          spotifyEmbedUrl: parseSpotifyEmbed(spotifyUrl),
          youtubeEmbedUrl: parseYouTubeEmbed(youtubeUrl),
        };
      });
    return { tracks };
  }

  // Migrate legacy single-track music config seamlessly
  if (typeof obj.mode === 'string') {
    const mode: MusicMode = allowedModes.includes(obj.mode as MusicMode)
      ? (obj.mode as MusicMode)
      : 'musicbox';
    const mp3Url = safeStr(obj.mp3Url, 500);
    const spotifyUrl = safeStr(obj.spotifyUrl, 500);
    const youtubeUrl = safeStr(obj.youtubeUrl, 500);
    return {
      tracks: [
        {
          id: 'track-migrated-1',
          mode,
          title: safeStr(obj.title, 120) || 'Kotak Musik Ulang Tahun',
          artist: safeStr(obj.artist, 120),
          mp3Url: isSafeMediaUrl(mp3Url) ? mp3Url : '',
          spotifyUrl,
          youtubeUrl,
          spotifyEmbedUrl: parseSpotifyEmbed(spotifyUrl),
          youtubeEmbedUrl: parseYouTubeEmbed(youtubeUrl),
        },
      ],
    };
  }

  return fallback;
}

const MAX_RUNDOWN_ITEMS = 30;

function dedupeGalleryItems(items: GalleryItem[]): GalleryItem[] {
  const seen = new Set<string>();
  const out: GalleryItem[] = [];
  for (const item of items) {
    const key = (item.url || '').trim().toLowerCase();
    if (key) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    out.push(item);
  }
  return out.map((item, idx) => ({ ...item, order: idx }));
}

function normalizeCountdownConfig(raw: unknown, fallback: CountdownConfig): CountdownConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const rawTarget = safeStr(obj.targetIso, 40);
  const validIso = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$/.test(rawTarget)
    ? rawTarget.slice(0, 16)
    : fallback.targetIso;
  const dateLabel = safeStr(obj.dateLabel, 80) || fallback.dateLabel;
  const title = safeStr(obj.title, 120) || fallback.title;
  const showRundown = obj.showRundown !== undefined ? Boolean(obj.showRundown) : fallback.showRundown;
  const rawRundown = Array.isArray(obj.rundown) ? obj.rundown : fallback.rundown;
  const rundown: CountdownRundownItem[] = rawRundown
    .slice(0, MAX_RUNDOWN_ITEMS)
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry, idx) => ({
      id: safeStr(entry.id, 80) || `rd-${idx + 1}`,
      timeLabel: safeStr(entry.timeLabel, 40),
      title: safeStr(entry.title, 140) || `Agenda ${idx + 1}`,
      location: safeStr(entry.location, 100) || undefined,
      note: safeStr(entry.note, 300) || undefined,
      order: idx,
    }));
  return { targetIso: validIso, dateLabel, title, showRundown, rundown };
}

function loadStore(): BirthdayStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      const initial = defaultStore();
      saveStore(initial);
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<BirthdayStore>;
    const fallback = defaultStore();
    return {
      admin: {
        email: typeof parsed.admin?.email === 'string' ? parsed.admin.email : fallback.admin.email,
        passwordHash: typeof parsed.admin?.passwordHash === 'string' ? parsed.admin.passwordHash : '',
      },
      settings: {
        privacyGateEnabled: Boolean(parsed.settings?.privacyGateEnabled),
        privacyGateHint:
          typeof parsed.settings?.privacyGateHint === 'string'
            ? parsed.settings.privacyGateHint
            : fallback.settings.privacyGateHint,
        privacyCodeHash: typeof parsed.settings?.privacyCodeHash === 'string' ? parsed.settings.privacyCodeHash : '',
      },
      letter: { ...fallback.letter, ...(parsed.letter || {}) },
      gallery: Array.isArray(parsed.gallery) ? dedupeGalleryItems(parsed.gallery) : fallback.gallery,
      timeline: Array.isArray(parsed.timeline) ? parsed.timeline : fallback.timeline,
      quiz: Array.isArray(parsed.quiz) ? parsed.quiz : fallback.quiz,
      music: normalizeMusicConfig(parsed.music, fallback.music),
      countdown: normalizeCountdownConfig(parsed.countdown, fallback.countdown),
      wishes: Array.isArray(parsed.wishes) ? parsed.wishes : [],
    };
  } catch {
    return defaultStore();
  }
}

function saveStore(store: BirthdayStore): void {
  const tmpPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

let store: BirthdayStore = loadStore();

function syncStoreFromDisk(): void {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8')) as Partial<BirthdayStore>;
      if (Array.isArray(parsed.wishes)) store.wishes = parsed.wishes;
      if (Array.isArray(parsed.gallery)) store.gallery = dedupeGalleryItems(parsed.gallery);
      if (Array.isArray(parsed.quiz)) store.quiz = parsed.quiz;
      if (Array.isArray(parsed.timeline)) store.timeline = parsed.timeline;
      if (parsed.letter && typeof parsed.letter === 'object') {
        store.letter = { ...store.letter, ...parsed.letter };
      }
      if (parsed.music && typeof parsed.music === 'object') {
        store.music = normalizeMusicConfig(parsed.music, store.music);
      }
      if (parsed.countdown && typeof parsed.countdown === 'object') {
        store.countdown = normalizeCountdownConfig(parsed.countdown, store.countdown);
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        store.settings = {
          privacyGateEnabled:
            parsed.settings.privacyGateEnabled !== undefined
              ? Boolean(parsed.settings.privacyGateEnabled)
              : store.settings.privacyGateEnabled,
          privacyGateHint:
            typeof parsed.settings.privacyGateHint === 'string'
              ? parsed.settings.privacyGateHint
              : store.settings.privacyGateHint,
          privacyCodeHash:
            typeof parsed.settings.privacyCodeHash === 'string'
              ? parsed.settings.privacyCodeHash
              : store.settings.privacyCodeHash,
        };
      }
    }
  } catch {
    // Keep existing in-memory store if disk read transiently fails
  }
}

function syncWishesFromDisk(): WishEntry[] {
  syncStoreFromDisk();
  return store.wishes;
}

// Security helpers: scrypt password hashing & HMAC token signing
function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyHash(secret: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(secret, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(payload: Record<string, unknown>, ttlMs: number): string {
  const data = {
    ...payload,
    exp: Date.now() + ttlMs,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const body = Buffer.from(JSON.stringify(data), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string, expectedRole: 'admin' | 'viewer'): Record<string, unknown> | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (!timingSafeStringEqual(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as Record<string, unknown>;
    if (decoded.role !== expectedRole) return null;
    if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

function extractBearer(req: Request): string {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const decoded = verifyToken(token, 'admin');
  if (!decoded) {
    res.status(401).json({ error: 'Sesi admin tidak valid atau sudah berakhir. Silakan login ulang.' });
    return;
  }
  (req as Request & { adminEmail?: string }).adminEmail =
    typeof decoded.email === 'string' ? decoded.email : '';
  next();
}

function isViewerAuthorized(req: Request): boolean {
  if (!store.settings.privacyGateEnabled || !store.settings.privacyCodeHash) {
    return true;
  }
  // Admin Bearer token also grants access
  const bearer = extractBearer(req);
  if (verifyToken(bearer, 'admin')) return true;
  const viewerHeader = typeof req.headers['x-viewer-token'] === 'string' ? req.headers['x-viewer-token'] : '';
  if (verifyToken(viewerHeader, 'viewer')) return true;
  return false;
}

// Simple in-memory rate limiting for auth and wishes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

// URL & embed sanitization helpers
function isSafeMediaUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(trimmed)) return true;
  if (/^\/assets\/aistudio\/[a-zA-Z0-9._-]+$/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function parseSpotifyEmbed(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    if (parsed.hostname !== 'open.spotify.com') return '';
    const match = parsed.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([a-zA-Z0-9]+)/);
    if (!match) return '';
    return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0`;
  } catch {
    return '';
  }
}

function parseYouTubeEmbed(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    let videoId = '';
    if (parsed.hostname === 'youtu.be') {
      videoId = parsed.pathname.replace(/^\//, '').split('/')[0] || '';
    } else if (
      parsed.hostname === 'www.youtube.com' ||
      parsed.hostname === 'youtube.com' ||
      parsed.hostname === 'm.youtube.com' ||
      parsed.hostname === 'music.youtube.com'
    ) {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      }
    }
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return '';
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;
  } catch {
    return '';
  }
}

function safeStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function deleteUploadIfLocal(url: string): void {
  if (!url || !url.startsWith('/uploads/')) return;
  const filename = path.basename(url);
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return;
  if (fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // ignore cleanup error
    }
  }
}

function sanitizeMusicForPublic(music: MusicConfig): MusicConfig {
  const tracks = Array.isArray(music.tracks) ? music.tracks : [];
  return {
    tracks: tracks.slice(0, MAX_MUSIC_TRACKS).map((track, idx) => ({
      id: track.id || `track-${idx + 1}`,
      mode: track.mode,
      title: track.title || `Lagu ${idx + 1}`,
      artist: track.artist || '',
      mp3Url: isSafeMediaUrl(track.mp3Url) ? track.mp3Url : '',
      spotifyUrl: track.spotifyUrl || '',
      youtubeUrl: track.youtubeUrl || '',
      spotifyEmbedUrl: parseSpotifyEmbed(track.spotifyUrl || ''),
      youtubeEmbedUrl: parseYouTubeEmbed(track.youtubeUrl || ''),
    })),
  };
}

// Multer configuration for authenticated uploads
const ALLOWED_MIME_EXT: Record<string, { ext: string; maxBytes: number; kind: 'image' | 'video' | 'audio' }> = {
  'image/jpeg': { ext: '.jpg', maxBytes: 5 * 1024 * 1024, kind: 'image' },
  'image/png': { ext: '.png', maxBytes: 5 * 1024 * 1024, kind: 'image' },
  'image/webp': { ext: '.webp', maxBytes: 5 * 1024 * 1024, kind: 'image' },
  'video/mp4': { ext: '.mp4', maxBytes: 20 * 1024 * 1024, kind: 'video' },
  'video/webm': { ext: '.webm', maxBytes: 20 * 1024 * 1024, kind: 'video' },
  'audio/mpeg': { ext: '.mp3', maxBytes: 15 * 1024 * 1024, kind: 'audio' },
  'audio/mp3': { ext: '.mp3', maxBytes: 15 * 1024 * 1024, kind: 'audio' },
  'audio/wav': { ext: '.wav', maxBytes: 15 * 1024 * 1024, kind: 'audio' },
  'audio/x-wav': { ext: '.wav', maxBytes: 15 * 1024 * 1024, kind: 'audio' },
  'audio/mp4': { ext: '.m4a', maxBytes: 15 * 1024 * 1024, kind: 'audio' },
  'audio/x-m4a': { ext: '.m4a', maxBytes: 15 * 1024 * 1024, kind: 'audio' },
  'audio/ogg': { ext: '.ogg', maxBytes: 15 * 1024 * 1024, kind: 'audio' },
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const rule = ALLOWED_MIME_EXT[file.mimetype];
    const ext = rule ? rule.ext : '.bin';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_EXT[file.mimetype]) {
      cb(new Error('Format file tidak didukung. Gunakan JPG/PNG/WebP untuk foto, MP4/WebM untuk video, atau MP3/WAV/M4A/OGG untuk lagu.'));
      return;
    }
    cb(null, true);
  },
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Basic security headers (compatible with AI Studio iframe embedding)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  const SERVE_MIME_BY_EXT: Record<string, string> = {
    '.m4a': 'audio/mp4',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
  };

  // Safe uploaded media serving with path traversal guard
  app.get('/uploads/:filename', (req, res) => {
    const rawName = req.params.filename || '';
    if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).send('Invalid filename');
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, path.basename(rawName));
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).send('Not found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const mime = SERVE_MIME_BY_EXT[ext];
    if (mime) {
      res.setHeader('Content-Type', mime);
    }
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    res.sendFile(resolved);
  });

  // --- Public API ---

  app.get('/api/content', (req, res) => {
    syncStoreFromDisk();
    const meta = {
      recipientName: store.letter.recipientName,
      senderName: store.letter.senderName,
      age: store.letter.age,
      celebrationDateLabel: store.letter.celebrationDateLabel,
      privacyGateEnabled: store.settings.privacyGateEnabled && Boolean(store.settings.privacyCodeHash),
      privacyGateHint: store.settings.privacyGateHint,
    };

    if (!isViewerAuthorized(req)) {
      const payload: PublicBirthdayContent = { locked: true, meta };
      res.json(payload);
      return;
    }

    const sortedGallery = [...store.gallery].sort((a, b) => a.order - b.order);
    const sortedTimeline = [...store.timeline].sort((a, b) => a.order - b.order);
    const sortedRundown = [...(store.countdown?.rundown || [])].sort((a, b) => a.order - b.order);
    const payload: PublicBirthdayContent = {
      locked: false,
      meta,
      letter: store.letter,
      gallery: sortedGallery,
      timeline: sortedTimeline,
      quiz: store.quiz,
      music: sanitizeMusicForPublic(store.music),
      countdown: {
        ...store.countdown,
        rundown: sortedRundown,
      },
      settings: {
        privacyGateEnabled: meta.privacyGateEnabled,
        privacyGateHint: store.settings.privacyGateHint,
      },
    };
    res.json(payload);
  });

  app.post('/api/viewer/unlock', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`unlock:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi sebentar ya.' });
      return;
    }
    if (!store.settings.privacyGateEnabled || !store.settings.privacyCodeHash) {
      res.json({ token: signToken({ role: 'viewer' }, VIEWER_TTL_MS) });
      return;
    }
    const code = safeStr(req.body?.code, 100);
    if (!code || !verifyHash(code.toLowerCase(), store.settings.privacyCodeHash)) {
      res.status(401).json({ error: 'Kode rahasia belum cocok. Coba periksa petunjuknya ya.' });
      return;
    }
    res.json({ token: signToken({ role: 'viewer' }, VIEWER_TTL_MS) });
  });

  app.post('/api/wishes', (req, res) => {
    if (!isViewerAuthorized(req)) {
      res.status(403).json({ error: 'Masukkan kode rahasia terlebih dahulu sebelum mengirim harapan.' });
      return;
    }
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`wish:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Harapan sudah dikirim. Tunggu sebentar sebelum mengirim lagi.' });
      return;
    }
    const message = safeStr(req.body?.message, 1200);
    if (!message) {
      res.status(400).json({ error: 'Tuliskan harapanmu terlebih dahulu ya.' });
      return;
    }
    const author = safeStr(req.body?.author, 80) || store.letter.recipientName || 'Sheril';
    const rawBlown = Number(req.body?.candlesBlown);
    const candlesBlown = Number.isFinite(rawBlown) ? Math.min(20, Math.max(0, Math.round(rawBlown))) : 0;

    const entry: WishEntry = {
      id: `wish-${crypto.randomUUID()}`,
      author,
      message,
      createdAt: new Date().toISOString(),
      candlesBlown,
    };

    syncWishesFromDisk();
    store.wishes.unshift(entry);
    if (store.wishes.length > 200) {
      store.wishes = store.wishes.slice(0, 200);
    }
    saveStore(store);
    res.status(201).json({ ok: true, id: entry.id, createdAt: entry.createdAt });
  });

  // --- Admin Auth API ---

  app.get('/api/admin/status', (req, res) => {
    const envManaged = ENV_ADMIN_PASSCODE.length > 0;
    const setupRequired = !envManaged && !store.admin.passwordHash;
    const decoded = verifyToken(extractBearer(req), 'admin');
    const configuredEmail = ENV_ADMIN_EMAIL || store.admin.email;
    const hint = configuredEmail
      ? configuredEmail.replace(/^(..)(.*)(@.*)$/, (_m, a, b, c) => `${a}${'*'.repeat(Math.min(b.length, 4))}${c}`)
      : '';

    res.json({
      setupRequired,
      envManaged,
      adminEmailConfigured: Boolean(configuredEmail),
      adminEmailHint: hint,
      authenticated: Boolean(decoded),
      email: decoded && typeof decoded.email === 'string' ? decoded.email : undefined,
    });
  });

  // One-time first-run admin setup (disabled permanently once claimed or when ADMIN_PASSCODE env is set)
  app.post('/api/admin/setup', (req, res) => {
    if (ENV_ADMIN_PASSCODE.length > 0 || store.admin.passwordHash) {
      res.status(403).json({ error: 'Password admin sudah dikonfigurasi. Silakan gunakan formulir login.' });
      return;
    }
    const email = safeStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password admin minimal 6 karakter.' });
      return;
    }
    store.admin.email = email;
    store.admin.passwordHash = hashSecret(password);
    saveStore(store);

    const token = signToken({ role: 'admin', email }, TOKEN_TTL_MS);
    res.status(201).json({ token, email });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`login:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan login. Silakan coba lagi dalam 1 menit.' });
      return;
    }

    const email = safeStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Masukkan password admin.' });
      return;
    }

    const envManaged = ENV_ADMIN_PASSCODE.length > 0;
    const expectedEmail = ENV_ADMIN_EMAIL || store.admin.email;

    if (!envManaged && !store.admin.passwordHash) {
      res.status(400).json({ error: 'Admin belum dikonfigurasi. Silakan buat password admin terlebih dahulu.' });
      return;
    }

    // If admin email is configured, require matching email
    if (expectedEmail && email !== expectedEmail) {
      res.status(401).json({ error: 'Email atau password tidak sesuai.' });
      return;
    }

    const passOk = envManaged
      ? timingSafeStringEqual(password, ENV_ADMIN_PASSCODE)
      : verifyHash(password, store.admin.passwordHash);

    if (!passOk) {
      res.status(401).json({ error: 'Email atau password tidak sesuai.' });
      return;
    }

    const sessionEmail = expectedEmail || email || 'admin';
    const token = signToken({ role: 'admin', email: sessionEmail }, TOKEN_TTL_MS);
    res.json({ token, email: sessionEmail });
  });

  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    if (ENV_ADMIN_PASSCODE.length > 0) {
      res.status(400).json({
        error: 'Password dikelola melalui variabel lingkungan ADMIN_PASSCODE di Settings -> Secrets.',
      });
      return;
    }
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const newEmail = typeof req.body?.email === 'string' ? safeStr(req.body.email, 160).toLowerCase() : store.admin.email;

    if (!verifyHash(currentPassword, store.admin.passwordHash)) {
      res.status(401).json({ error: 'Password saat ini tidak sesuai.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
      return;
    }
    store.admin.passwordHash = hashSecret(newPassword);
    store.admin.email = newEmail;
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Protected Admin Data API ---

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    syncStoreFromDisk();
    res.json({
      letter: store.letter,
      gallery: [...store.gallery].sort((a, b) => a.order - b.order),
      timeline: [...store.timeline].sort((a, b) => a.order - b.order),
      quiz: store.quiz,
      music: sanitizeMusicForPublic(store.music),
      countdown: {
        ...store.countdown,
        rundown: [...(store.countdown?.rundown || [])].sort((a, b) => a.order - b.order),
      },
      settings: {
        privacyGateEnabled: store.settings.privacyGateEnabled,
        privacyGateHint: store.settings.privacyGateHint,
        hasPrivacyCode: Boolean(store.settings.privacyCodeHash),
      },
      wishes: store.wishes,
    });
  });

  app.get('/api/admin/gallery', requireAdmin, (_req, res) => {
    syncStoreFromDisk();
    res.json({ gallery: [...store.gallery].sort((a, b) => a.order - b.order) });
  });

  app.get('/api/admin/quiz', requireAdmin, (_req, res) => {
    syncStoreFromDisk();
    res.json({ quiz: store.quiz });
  });

  app.get('/api/admin/music', requireAdmin, (_req, res) => {
    syncStoreFromDisk();
    res.json({ music: sanitizeMusicForPublic(store.music) });
  });

  app.get('/api/admin/wishes', requireAdmin, (_req, res) => {
    res.json({ wishes: syncWishesFromDisk() });
  });

  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'Gagal mengunggah file.';
        res.status(400).json({ error: message });
        return;
      }
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Tidak ada file yang dipilih.' });
        return;
      }
      const rule = ALLOWED_MIME_EXT[file.mimetype];
      if (!rule || file.size > rule.maxBytes) {
        deleteUploadIfLocal(`/uploads/${file.filename}`);
        res.status(400).json({ error: 'Ukuran file melebihi batas yang diizinkan.' });
        return;
      }
      res.status(201).json({
        url: `/uploads/${file.filename}`,
        kind: rule.kind,
        size: file.size,
      });
    });
  });

  app.put('/api/admin/letter', requireAdmin, (req, res) => {
    const body = req.body || {};
    const ageNum = Number(body.age);
    store.letter = {
      recipientName: safeStr(body.recipientName, 80) || 'Sheril',
      senderName: safeStr(body.senderName, 80) || 'Paul',
      age: Number.isFinite(ageNum) ? Math.min(120, Math.max(1, Math.round(ageNum))) : 20,
      birthDateLabel: safeStr(body.birthDateLabel, 60) || '1 Januari 2007',
      celebrationDateLabel: safeStr(body.celebrationDateLabel, 60) || '1 Januari 2027',
      envelopeSubtitle: safeStr(body.envelopeSubtitle, 400),
      heroTitle: safeStr(body.heroTitle, 160),
      heroSubtitle: safeStr(body.heroSubtitle, 1200),
      letterHeading: safeStr(body.letterHeading, 160),
      letterGreeting: safeStr(body.letterGreeting, 100),
      letterBody: safeStr(body.letterBody, 6000),
      letterClosing: safeStr(body.letterClosing, 120),
      closingQuote: safeStr(body.closingQuote, 400),
    };
    saveStore(store);
    res.json({ letter: store.letter });
  });

  app.put('/api/admin/music', requireAdmin, (req, res) => {
    syncStoreFromDisk();
    const body = req.body || {};
    const allowedModes: MusicMode[] = ['musicbox', 'mp3', 'spotify', 'youtube'];
    const rawTracks: unknown[] = Array.isArray(body.tracks) ? body.tracks : [];

    if (rawTracks.length > MAX_MUSIC_TRACKS) {
      res.status(400).json({ error: `Maksimal ${MAX_MUSIC_TRACKS} lagu dalam playlist.` });
      return;
    }

    const sanitizedTracks: MusicTrack[] = [];
    for (let i = 0; i < rawTracks.length; i += 1) {
      const entry = rawTracks[i];
      if (!entry || typeof entry !== 'object') {
        res.status(400).json({ error: `Data lagu #${i + 1} tidak valid.` });
        return;
      }
      const item = entry as Record<string, unknown>;
      const mode: MusicMode = allowedModes.includes(item.mode as MusicMode)
        ? (item.mode as MusicMode)
        : 'musicbox';
      const mp3Url = safeStr(item.mp3Url, 500);
      const spotifyUrl = safeStr(item.spotifyUrl, 500);
      const youtubeUrl = safeStr(item.youtubeUrl, 500);

      if (mp3Url && !isSafeMediaUrl(mp3Url)) {
        res.status(400).json({ error: `Lagu #${i + 1}: URL file audio tidak valid.` });
        return;
      }
      if (mode === 'mp3' && !mp3Url) {
        res.status(400).json({ error: `Lagu #${i + 1}: Unggah file MP3 atau isi URL audio.` });
        return;
      }
      if (mode === 'spotify' && !parseSpotifyEmbed(spotifyUrl)) {
        res.status(400).json({
          error: `Lagu #${i + 1}: Link Spotify tidak valid. Gunakan link dari open.spotify.com.`,
        });
        return;
      }
      if (mode === 'youtube' && !parseYouTubeEmbed(youtubeUrl)) {
        res.status(400).json({
          error: `Lagu #${i + 1}: Link YouTube tidak valid. Gunakan link youtube.com/watch?v=... atau youtu.be/...`,
        });
        return;
      }

      sanitizedTracks.push({
        id: safeStr(item.id, 80) || `track-${crypto.randomUUID()}`,
        mode,
        title: safeStr(item.title, 120) || `Lagu ${i + 1}`,
        artist: safeStr(item.artist, 120),
        mp3Url,
        spotifyUrl,
        youtubeUrl,
        spotifyEmbedUrl: parseSpotifyEmbed(spotifyUrl),
        youtubeEmbedUrl: parseYouTubeEmbed(youtubeUrl),
      });
    }

    // Delete local uploaded audio files that are no longer referenced by any track
    const previousUrls = new Set(
      (store.music.tracks || []).map((t) => t.mp3Url).filter(Boolean),
    );
    const nextUrls = new Set(sanitizedTracks.map((t) => t.mp3Url).filter(Boolean));
    previousUrls.forEach((oldUrl) => {
      if (!nextUrls.has(oldUrl)) {
        deleteUploadIfLocal(oldUrl);
      }
    });

    store.music = { tracks: sanitizedTracks };
    saveStore(store);
    res.json({ music: sanitizeMusicForPublic(store.music) });
  });

  app.put('/api/admin/countdown', requireAdmin, (req, res) => {
    const body = req.body || {};
    const rawTarget = safeStr(body.targetIso, 40);
    if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$/.test(rawTarget)) {
      res.status(400).json({ error: 'Format tanggal dan waktu target tidak valid.' });
      return;
    }
    const rawRundown: unknown[] = Array.isArray(body.rundown) ? body.rundown : [];
    if (rawRundown.length > MAX_RUNDOWN_ITEMS) {
      res.status(400).json({ error: `Maksimal ${MAX_RUNDOWN_ITEMS} item rundown.` });
      return;
    }
    const rundown: CountdownRundownItem[] = rawRundown
      .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
      .map((entry, idx) => ({
        id: safeStr(entry.id, 80) || `rd-${crypto.randomUUID()}`,
        timeLabel: safeStr(entry.timeLabel, 40),
        title: safeStr(entry.title, 140) || `Agenda ${idx + 1}`,
        location: safeStr(entry.location, 100) || undefined,
        note: safeStr(entry.note, 300) || undefined,
        order: idx,
      }));

    const dateLabel = safeStr(body.dateLabel, 80) || store.countdown.dateLabel || '1 Januari 2027';
    const title = safeStr(body.title, 120) || 'Susunan Acara Hari Spesial';
    store.countdown = {
      targetIso: rawTarget.slice(0, 16),
      dateLabel,
      title,
      showRundown: body.showRundown !== undefined ? Boolean(body.showRundown) : true,
      rundown,
    };
    saveStore(store);
    res.json({ countdown: store.countdown });
  });

  app.post('/api/admin/gallery', requireAdmin, (req, res) => {
    syncStoreFromDisk();
    const body = req.body || {};
    const kind = body.kind === 'video' ? 'video' : 'image';
    const url = safeStr(body.url, 600);
    if (url && !isSafeMediaUrl(url)) {
      res.status(400).json({ error: 'URL media tidak valid.' });
      return;
    }
    const maxOrder = store.gallery.reduce((m, item) => Math.max(m, item.order), -1);
    const item: GalleryItem = {
      id: `mem-${crypto.randomUUID()}`,
      kind,
      url,
      title: safeStr(body.title, 120) || 'Kenangan Baru',
      caption: safeStr(body.caption, 280),
      story: safeStr(body.story, 2000),
      dateLabel: safeStr(body.dateLabel, 60) || 'Momen Spesial',
      category: safeStr(body.category, 40) || 'Bersama',
      order: maxOrder + 1,
      createdAt: new Date().toISOString(),
      motif: ['rose', 'envelope', 'camera', 'moon', 'spark', 'book'].includes(body.motif) ? body.motif : 'rose',
      customEdited: true,
    };
    store.gallery.push(item);
    saveStore(store);
    res.status(201).json({ item });
  });

  app.put('/api/admin/gallery/reorder', requireAdmin, (req, res) => {
    syncStoreFromDisk();
    const ids: unknown = req.body?.ids;
    if (!Array.isArray(ids)) {
      res.status(400).json({ error: 'Daftar urutan tidak valid.' });
      return;
    }
    const idOrder = new Map<string, number>();
    ids.forEach((id, idx) => {
      if (typeof id === 'string') idOrder.set(id, idx);
    });
    store.gallery = store.gallery
      .map((item) => ({
        ...item,
        order: idOrder.has(item.id) ? (idOrder.get(item.id) as number) : item.order + ids.length,
      }))
      .sort((a, b) => a.order - b.order)
      .map((item, idx) => ({ ...item, order: idx }));
    saveStore(store);
    res.json({ gallery: store.gallery });
  });

  app.put('/api/admin/gallery/:id', requireAdmin, (req, res) => {
    syncStoreFromDisk();
    const idx = store.gallery.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Foto tidak ditemukan.' });
      return;
    }
    const body = req.body || {};
    const existing = store.gallery[idx];
    const url = body.url !== undefined ? safeStr(body.url, 600) : existing.url;
    if (url && !isSafeMediaUrl(url)) {
      res.status(400).json({ error: 'URL media tidak valid.' });
      return;
    }
    if (existing.url && existing.url !== url) {
      deleteUploadIfLocal(existing.url);
    }
    const nextMotif = ['rose', 'envelope', 'camera', 'moon', 'spark', 'book'].includes(body.motif)
      ? body.motif
      : existing.motif;
    const updated: GalleryItem = {
      ...existing,
      kind: body.kind === 'video' ? 'video' : body.kind === 'image' ? 'image' : existing.kind,
      url,
      title: body.title !== undefined ? safeStr(body.title, 120) : existing.title,
      caption: body.caption !== undefined ? safeStr(body.caption, 280) : existing.caption,
      story: body.story !== undefined ? safeStr(body.story, 2000) : existing.story,
      dateLabel: body.dateLabel !== undefined ? safeStr(body.dateLabel, 60) : existing.dateLabel,
      category: body.category !== undefined ? safeStr(body.category, 40) : existing.category,
      motif: nextMotif,
      customEdited: true,
    };
    store.gallery[idx] = updated;
    saveStore(store);
    res.json({ item: updated });
  });

  app.delete('/api/admin/gallery/:id', requireAdmin, (req, res) => {
    syncStoreFromDisk();
    const idx = store.gallery.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Foto tidak ditemukan.' });
      return;
    }
    const [removed] = store.gallery.splice(idx, 1);
    deleteUploadIfLocal(removed.url);
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/admin/timeline', requireAdmin, (req, res) => {
    const body = req.body || {};
    const imageUrl = safeStr(body.imageUrl, 600);
    if (imageUrl && !isSafeMediaUrl(imageUrl)) {
      res.status(400).json({ error: 'URL gambar tidak valid.' });
      return;
    }
    const maxOrder = store.timeline.reduce((m, item) => Math.max(m, item.order), -1);
    const item: TimelineItem = {
      id: `tl-${crypto.randomUUID()}`,
      dateLabel: safeStr(body.dateLabel, 60) || 'Tanggal Spesial',
      title: safeStr(body.title, 120) || 'Momen Penting',
      description: safeStr(body.description, 1000),
      imageUrl: imageUrl || undefined,
      order: maxOrder + 1,
    };
    store.timeline.push(item);
    saveStore(store);
    res.status(201).json({ item });
  });

  app.put('/api/admin/timeline/:id', requireAdmin, (req, res) => {
    const idx = store.timeline.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Item timeline tidak ditemukan.' });
      return;
    }
    const body = req.body || {};
    const existing = store.timeline[idx];
    const imageUrl = body.imageUrl !== undefined ? safeStr(body.imageUrl, 600) : existing.imageUrl || '';
    if (imageUrl && !isSafeMediaUrl(imageUrl)) {
      res.status(400).json({ error: 'URL gambar tidak valid.' });
      return;
    }
    if (existing.imageUrl && existing.imageUrl !== imageUrl) {
      deleteUploadIfLocal(existing.imageUrl);
    }
    const updated: TimelineItem = {
      ...existing,
      dateLabel: body.dateLabel !== undefined ? safeStr(body.dateLabel, 60) : existing.dateLabel,
      title: body.title !== undefined ? safeStr(body.title, 120) : existing.title,
      description: body.description !== undefined ? safeStr(body.description, 1000) : existing.description,
      imageUrl: imageUrl || undefined,
    };
    store.timeline[idx] = updated;
    saveStore(store);
    res.json({ item: updated });
  });

  app.put('/api/admin/timeline-reorder', requireAdmin, (req, res) => {
    const ids: unknown = req.body?.ids;
    if (!Array.isArray(ids)) {
      res.status(400).json({ error: 'Urutan timeline tidak valid.' });
      return;
    }
    const idOrder = new Map<string, number>();
    ids.forEach((id, idx) => {
      if (typeof id === 'string') idOrder.set(id, idx);
    });
    store.timeline = store.timeline
      .map((item) => ({
        ...item,
        order: idOrder.has(item.id) ? (idOrder.get(item.id) as number) : item.order + ids.length,
      }))
      .sort((a, b) => a.order - b.order)
      .map((item, idx) => ({ ...item, order: idx }));
    saveStore(store);
    res.json({ timeline: store.timeline });
  });

  app.delete('/api/admin/timeline/:id', requireAdmin, (req, res) => {
    const idx = store.timeline.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Item timeline tidak ditemukan.' });
      return;
    }
    const [removed] = store.timeline.splice(idx, 1);
    if (removed.imageUrl) deleteUploadIfLocal(removed.imageUrl);
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/admin/quiz', requireAdmin, (req, res) => {
    syncStoreFromDisk();
    const body = req.body || {};
    const question = safeStr(body.question, 300);
    const options = Array.isArray(body.options)
      ? body.options.map((o: unknown) => safeStr(o, 140)).filter(Boolean).slice(0, 4)
      : [];
    if (!question || options.length < 2) {
      res.status(400).json({ error: 'Pertanyaan wajib diisi dengan minimal 2 pilihan jawaban.' });
      return;
    }
    const correctIndex = Math.min(options.length - 1, Math.max(0, Number(body.correctIndex) || 0));
    const item: QuizQuestion = {
      id: `q-${crypto.randomUUID()}`,
      question,
      options,
      correctIndex,
      rightFeedback: safeStr(body.rightFeedback, 300) || 'Benar sekali!',
      wrongFeedback: safeStr(body.wrongFeedback, 300) || 'Hampir benar tetapi tetap lucu jawabannya!',
      customEdited: true,
    };
    store.quiz.push(item);
    saveStore(store);
    res.status(201).json({ item });
  });

  app.put('/api/admin/quiz/:id', requireAdmin, (req, res) => {
    syncStoreFromDisk();
    const idx = store.quiz.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pertanyaan tidak ditemukan.' });
      return;
    }
    const body = req.body || {};
    const options = Array.isArray(body.options)
      ? body.options.map((o: unknown) => safeStr(o, 140)).filter(Boolean).slice(0, 4)
      : store.quiz[idx].options;
    const question = body.question !== undefined ? safeStr(body.question, 300) : store.quiz[idx].question;
    if (!question || options.length < 2) {
      res.status(400).json({ error: 'Pertanyaan wajib diisi dengan minimal 2 pilihan jawaban.' });
      return;
    }
    const correctIndex = Math.min(options.length - 1, Math.max(0, Number(body.correctIndex) || 0));
    const updated: QuizQuestion = {
      ...store.quiz[idx],
      question,
      options,
      correctIndex,
      rightFeedback: body.rightFeedback !== undefined ? safeStr(body.rightFeedback, 300) : store.quiz[idx].rightFeedback,
      wrongFeedback: body.wrongFeedback !== undefined ? safeStr(body.wrongFeedback, 300) : store.quiz[idx].wrongFeedback,
      customEdited: true,
    };
    store.quiz[idx] = updated;
    saveStore(store);
    res.json({ item: updated });
  });

  app.delete('/api/admin/quiz/:id', requireAdmin, (req, res) => {
    syncStoreFromDisk();
    const idx = store.quiz.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pertanyaan tidak ditemukan.' });
      return;
    }
    store.quiz.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const body = req.body || {};
    const enabled = Boolean(body.privacyGateEnabled);
    const hint = safeStr(body.privacyGateHint, 180);
    const newCode = safeStr(body.privacyCode, 100);

    if (newCode) {
      store.settings.privacyCodeHash = hashSecret(newCode.toLowerCase());
    }
    if (enabled && !store.settings.privacyCodeHash) {
      res.status(400).json({ error: 'Masukkan kode rahasia terlebih dahulu untuk mengaktifkan kunci privasi.' });
      return;
    }
    store.settings.privacyGateEnabled = enabled;
    store.settings.privacyGateHint = hint || 'Tanggal lahir Sheril (DDMMYYYY)';
    saveStore(store);
    res.json({
      settings: {
        privacyGateEnabled: store.settings.privacyGateEnabled,
        privacyGateHint: store.settings.privacyGateHint,
        hasPrivacyCode: Boolean(store.settings.privacyCodeHash),
      },
    });
  });

  app.delete('/api/admin/wishes/:id', requireAdmin, (req, res) => {
    syncWishesFromDisk();
    const idx = store.wishes.findIndex((w) => w.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Harapan tidak ditemukan.' });
      return;
    }
    store.wishes.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // Frontend middleware / static serving
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(PROJECT_ROOT, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API endpoint tidak ditemukan.' });
        return;
      }
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
