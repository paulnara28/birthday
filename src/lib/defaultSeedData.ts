import type { CountdownConfig, GalleryItem, LetterContent, MusicConfig, QuizQuestion, TimelineItem } from "../types";

export interface SeedMeta {
  recipientName: string;
  senderName: string;
  age: number;
  celebrationDateLabel: string;
  privacyGateEnabled: boolean;
  privacyGateHint: string;
  privacyCodeHash: string;
}

export const OWNER_EMAIL = "paulnara123@gmail.com";

export const DEFAULT_SEED_DATA: {
  meta: SeedMeta;
  letter: LetterContent;
  countdown: CountdownConfig;
  gallery: GalleryItem[];
  timeline: TimelineItem[];
  quiz: QuizQuestion[];
  music: MusicConfig;
} = {
  "meta": {
    "recipientName": "Sheril",
    "senderName": "Nara",
    "age": 20,
    "celebrationDateLabel": "1 Januari 2027",
    "privacyGateEnabled": true,
    "privacyGateHint": "Tanggal lahir Sheril (format DDMMYYYY)",
    "privacyCodeHash": "c6962ec612017fb097f10eb848566849eee5dcd14e6954b384025833328cfb35"
  },
  "letter": {
    "recipientName": "Sheril",
    "senderName": "Nara",
    "age": 20,
    "birthDateLabel": "1 Januari 2007",
    "celebrationDateLabel": "1 Januari 2027",
    "envelopeSubtitle": "Surat dan beberapa kenangan untuk hari spesialmu. Sederhana tapi setiap katanya dari hati semoga bisa membuatmu tersenyum.",
    "heroTitle": "Selamat Ulang Tahun ke-20 Sheril.",
    "heroSubtitle": "Di tanggal 1 Januari ini ada satu hal yang lebih istimewa dari tahun baru untuk dirayakan yaitu hari kelahiranmu.\n\nHari ini aku merayakan perjalananmu serta setiap perjuangan yang sudah kamu lewati dan kebaikan yang membuatmu begitu berarti. Semoga di usia baru ini kamu selalu bahagia kuat dan punya alasan untuk tersenyum. ❤️",
    "letterHeading": "Surat untuk Sheril di Usia 20 Tahun",
    "letterGreeting": "Sherilku",
    "letterBody": "Rasanya baru kemarin kita bercerita banyak hal dan hari ini kamu sudah genap 20 tahun. Sejak 1 Januari 2007 tanggal ini selalu istimewa bagiku karena pada hari itu seseorang yang berarti dilahirkan.\n\nTerima kasih untuk hal-hal sederhana yang mungkin tak selalu kamu sadari seperti sudah mendengarkan ceritaku menemani hariku dan menghadirkan tawa. Aku juga mengagumi ketulusan serta kebaikanmu pada orang lain.\n\nWebsite sederhana ini kubuat sebagai tempat menyimpan kenangan berupa foto lagu dan perjalanan waktu kita. Kapan pun kamu lelah merindu atau butuh penghiburan kembalilah ke sini dan ingat bahwa kehadiranmu begitu berarti.\n\nDi usia 20 tahun ini semoga kamu selalu sehat tenang dan kuat menghadapi setiap tantangan. Semoga impianmu menemukan jalannya dan setiap usahamu membuahkan hasil terbaik.\n\nJangan terlalu keras pada dirimu sendiri ya. Kamu tidak harus selalu kuat atau terburu-buru. Beri waktu untuk beristirahat dan hargai setiap pencapaianmu.\n\nSelamat ulang tahun ke-20 Sheril. Terima kasih sudah menjadi bagian dari ceritaku. Semoga tahun ini penuh alasan untuk tersenyum dan bahagia.\n\nAku bersyukur mengenalmu dan bisa menyampaikan semua ini kepadamu.",
    "letterClosing": "Dengan penuh cinta dan doa baik",
    "closingQuote": "Di antara ramai tahun baru yang paling kusyukuri tetap sama yaitu merayakan hari lahirmu."
  },
  "countdown": {
    "targetIso": "2027-01-01T00:00",
    "dateLabel": "1 Januari 2027",
    "title": "",
    "showRundown": false,
    "rundown": []
  },
  "gallery": [
    {
      "id": "mem-1",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-29_at_20.04.00_54320c1b.jpeg",
      "title": "Senyum dan Kedipan Manis",
      "caption": "Sandaran sederhana yang selalu membuat suasana terasa hangat dan penuh tawa.",
      "story": "Momen sederhana seperti duduk bersebelahan dan berfoto sambil tertawa justru paling susah dilupakan. Bahkan maskot di belakang ikut tersenyum dan mengedip seperti ikut merayakan hari yang menyenangkan ini.",
      "dateLabel": "Kenangan Manis",
      "category": "Bersama",
      "order": 0,
      "createdAt": "2026-12-01T10:00:00.000Z",
      "motif": "rose"
    },
    {
      "id": "mem-2",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-29_at_20.00.08_afe6009b.jpeg",
      "title": "Genggaman yang Menenangkan",
      "caption": "Tidak perlu banyak kata cukup saling menggenggam saja sudah terasa cukup.",
      "story": "Di antara ramainya hari selalu ada ketenangan tersendiri saat tangan kita saling bertemu. Sederhana tapi selalu berhasil menjadi pengingat bahwa kita tidak berjalan sendirian.",
      "dateLabel": "Hangat",
      "category": "Bersama",
      "order": 1,
      "createdAt": "2026-12-02T10:00:00.000Z",
      "motif": "envelope"
    },
    {
      "id": "mem-3",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-29_at_20.01.18_182cc96b.jpeg",
      "title": "Matcha Boba Berdua",
      "caption": "Dua gelas matcha manis dan dua pose jari yang selalu bikin senyum.",
      "story": "Hal seru selalu datang dari rencana mendadak yang sederhana. Duduk santai sambil menikmati minuman favorit dan bercanda hal lucu sampai lupa waktu.",
      "dateLabel": "Momen Seru",
      "category": "Kuliner",
      "order": 2,
      "createdAt": "2026-12-03T10:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-4",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-29_at_20.03.59_6bc6f681.jpeg",
      "title": "Cermin dan Pose Andalan",
      "caption": "Satu jepretan cermin yang selalu berhasil menangkap gaya apa adanya kita.",
      "story": "Tidak pernah gagal jadi foto favorit karena ekspresi spontannya selalu terasa nyata. Semoga masih banyak cermin dan tempat baru lain yang kita abadikan bersama.",
      "dateLabel": "Favorit",
      "category": "Bersama",
      "order": 3,
      "createdAt": "2026-12-04T10:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-5",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-29_at_19.59.22_7fa4c1c9.jpeg",
      "title": "Cerita di Malam Hari",
      "caption": "Pose ceria di penghujung hari yang selalu terasa hangat untuk dikenang.",
      "story": "Entah seberapa lelah hari sebelumnya obrolan santai di malam hari selalu menutup semuanya dengan senyum. Selamat memasuki usia ke-20 Sheril semoga ceriamu selalu menyala.",
      "dateLabel": "Malam Hangat",
      "category": "Spesial",
      "order": 4,
      "createdAt": "2026-12-05T10:00:00.000Z",
      "motif": "moon"
    },
    {
      "id": "mem-6",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.02.18_8ae346a2.jpeg",
      "title": "Tatapan Dekat Berdua",
      "caption": "Pose iseng berkacamata di bawah atap kayu yang hangat.",
      "story": "Kadang foto jarak dekat tanpa banyak aba-aba justru jadi potret paling jujur dari kedekatan kita.",
      "dateLabel": "Momen Dekat",
      "category": "Bersama",
      "order": 5,
      "createdAt": "2026-12-06T10:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-7",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-30_at_23.59.41_b73efd49.jpeg",
      "title": "Empat Gaya di Cermin",
      "caption": "Satu kolase penuh gaya dari senyum malu sampai ekspresi jail.",
      "story": "Dalam empat kotak kecil ini semua sisi seru kita terasa lengkap dalam satu bingkai sederhana.",
      "dateLabel": "Kolase Seru",
      "category": "Favorit",
      "order": 6,
      "createdAt": "2026-12-06T11:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-8",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.12__2__f6ccd9c9.jpeg",
      "title": "Langit Biru Pegunungan",
      "caption": "Terasering hijau yang luas di bawah cuaca cerah.",
      "story": "Melihat pemandangan setenang ini selalu mengingatkan betapa menyenangkan berjalan jauh bersama orang yang tepat.",
      "dateLabel": "Alam Tenang",
      "category": "Jalan",
      "order": 7,
      "createdAt": "2026-12-06T12:00:00.000Z",
      "motif": "spark"
    },
    {
      "id": "mem-9",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.12__1__6c780887.jpeg",
      "title": "Taman Malam Berbintang",
      "caption": "Berhenti sejenak di tengah lampu taman yang hangat.",
      "story": "Udara malam yang sejuk dan tawa pelan bikin momen jalan singkat ini terasa lebih lama.",
      "dateLabel": "Malam Santai",
      "category": "Jalan",
      "order": 8,
      "createdAt": "2026-12-06T13:00:00.000Z",
      "motif": "moon"
    },
    {
      "id": "mem-10",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.12__3__87f7c58f.jpeg",
      "title": "Danau Hijau di Balik Bukit",
      "caption": "Pemandangan danau dan deretan bukit yang menenangkan mata.",
      "story": "Satu pemandangan alam yang indah untuk disimpan sebagai penanda perjalanan yang pernah kita lewati bersama.",
      "dateLabel": "Perjalanan",
      "category": "Jalan",
      "order": 9,
      "createdAt": "2026-12-06T14:00:00.000Z",
      "motif": "spark"
    },
    {
      "id": "mem-11",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.12_299a0956.jpeg",
      "title": "Dua Minuman di Sofa Oranye",
      "caption": "Waktu istirahat santai sambil menikmati dua gelas segar.",
      "story": "Obrolan ringan tanpa buru-buru di sudut kafe yang nyaman selalu jadi pelarian terbaik di sela kesibukan.",
      "dateLabel": "Waktu Santai",
      "category": "Kuliner",
      "order": 10,
      "createdAt": "2026-12-06T15:00:00.000Z",
      "motif": "book"
    },
    {
      "id": "mem-12",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.13__1__02f07741.jpeg",
      "title": "Silau Siang di Tepi Danau",
      "caption": "Tangan menutup silau matahari tapi senyum tetap paling terang.",
      "story": "Teriknya siang tidak mengurangi serunya foto bareng di pinggir danau yang luas dan tenang.",
      "dateLabel": "Siang Cerah",
      "category": "Jalan",
      "order": 11,
      "createdAt": "2026-12-06T16:00:00.000Z",
      "motif": "spark"
    },
    {
      "id": "mem-13",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.13__2__bb602383.jpeg",
      "title": "Bunga Bugenvil Merah Muda",
      "caption": "Latar bunga cerah yang serasi dengan senyum manis kita.",
      "story": "Momen berhenti sebentar hanya untuk mengabadikan warna bunga yang cantik di perjalanan siang itu.",
      "dateLabel": "Musim Mekar",
      "category": "Favorit",
      "order": 12,
      "createdAt": "2026-12-06T17:00:00.000Z",
      "motif": "rose"
    },
    {
      "id": "mem-14",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.13__3__57398c30.jpeg",
      "title": "Pose Damai di Bawah Kayu",
      "caption": "Senyum ringan dengan suasana tempat makan yang hangat.",
      "story": "Tempat sederhana selalu terasa istimewa saat suasananya penuh cerita dan tawa kecil.",
      "dateLabel": "Santai",
      "category": "Bersama",
      "order": 13,
      "createdAt": "2026-12-06T18:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-15",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.13_87e4c87e.jpeg",
      "title": "Duduk Tenang di Tepi Danau",
      "caption": "Berdampingan di atas batu menikmati angin dan pemandangan air.",
      "story": "Tidak banyak suara yang dibutuhkan saat duduk berdua sambil memandangi permukaan danau yang tenang.",
      "dateLabel": "Kenangan Alam",
      "category": "Favorit",
      "order": 14,
      "createdAt": "2026-12-06T19:00:00.000Z",
      "motif": "rose"
    },
    {
      "id": "mem-16",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.14__1__e2f72554.jpeg",
      "title": "Dua Jari dan Kacamata",
      "caption": "Jepretan dekat yang penuh gaya dan tawa tanpa jaim.",
      "story": "Foto spontan seperti ini selalu jadi alasan untuk tersenyum setiap kali membuka ulang album.",
      "dateLabel": "Spontan",
      "category": "Favorit",
      "order": 15,
      "createdAt": "2026-12-06T20:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-17",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.14__2__4ae54dd8.jpeg",
      "title": "Dinding Kuning Cerah",
      "caption": "Warna latar hangat yang ikut menceriakan ekspresi berdua.",
      "story": "Setiap sudut baru yang kita singgahi rasanya selalu punya satu alasan untuk dijadikan kenangan.",
      "dateLabel": "Jalan Sore",
      "category": "Bersama",
      "order": 16,
      "createdAt": "2026-12-06T21:00:00.000Z",
      "motif": "spark"
    },
    {
      "id": "mem-18",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.14_376e3305.jpeg",
      "title": "Sore di Sudut Kafe",
      "caption": "Pose santai menjelang senja setelah hari yang panjang.",
      "story": "Cukup duduk sebentar sambil bertukar cerita untuk mengembalikan semangat di sore hari.",
      "dateLabel": "Sore Hangat",
      "category": "Kuliner",
      "order": 17,
      "createdAt": "2026-12-06T22:00:00.000Z",
      "motif": "moon"
    },
    {
      "id": "mem-19",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.15__1__06e91ca8.jpeg",
      "title": "Teduh di Bawah Pepohonan",
      "caption": "Nuansa hijau yang sejuk dan gaya damai andalan kita.",
      "story": "Momen jalan santai di luar ruangan yang selalu terasa ringan dan menyenangkan.",
      "dateLabel": "Siang Teduh",
      "category": "Jalan",
      "order": 18,
      "createdAt": "2026-12-06T23:00:00.000Z",
      "motif": "rose"
    },
    {
      "id": "mem-20",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.15__2__1fe37662.jpeg",
      "title": "Pantulan Cermin Bergaris",
      "caption": "Gaya kompak dengan kemeja marun di depan cermin unik.",
      "story": "Tidak pernah melewatkan kesempatan berfoto di cermin menarik setiap kali mampir ke tempat baru.",
      "dateLabel": "Cermin Favorit",
      "category": "Bersama",
      "order": 19,
      "createdAt": "2026-12-07T00:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-21",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.15__3__e659c190.jpeg",
      "title": "Cermin Cembung Lampu Biru",
      "caption": "Sudut unik di Plaza Ambarrukmo dengan pantulan cahaya biru.",
      "story": "Lensa cembung selalu bikin gaya terlihat lucu dan berbeda dari foto biasanya.",
      "dateLabel": "Jalan Kota",
      "category": "Favorit",
      "order": 20,
      "createdAt": "2026-12-07T01:00:00.000Z",
      "motif": "spark"
    },
    {
      "id": "mem-22",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.16__1__0b93fb50.jpeg",
      "title": "Cetakan Foto Kotak Kecil",
      "caption": "Lembar kenangan photobooth yang bisa terus disimpan.",
      "story": "Melihat lembaran cetak kecil seperti ini bikin setiap tawa di bilik foto terasa hidup kembali.",
      "dateLabel": "Photobooth",
      "category": "Spesial",
      "order": 21,
      "createdAt": "2026-12-07T02:00:00.000Z",
      "motif": "envelope"
    },
    {
      "id": "mem-23",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.15_33e6c088.jpeg",
      "title": "Sudut Tinggi di Luar Ruang",
      "caption": "Potret ceria dari atas dengan senyum yang sama hangatnya.",
      "story": "Gaya sederhana saat menikmati udara terbuka bersama tanpa perlu rencana rumit.",
      "dateLabel": "Siang Santai",
      "category": "Jalan",
      "order": 22,
      "createdAt": "2026-12-07T03:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-24",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.17_2010324f.jpeg",
      "title": "Meja Penuh Cerita Makan",
      "caption": "Dua mangkuk hangat dan minuman segar untuk mengisi tenaga.",
      "story": "Makan bersama selalu terasa lebih lahap ketika ditemani cerita seru dari awal sampai akhir.",
      "dateLabel": "Makan Berdua",
      "category": "Kuliner",
      "order": 23,
      "createdAt": "2026-12-07T04:00:00.000Z",
      "motif": "book"
    },
    {
      "id": "mem-25",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.16_108c0030.jpeg",
      "title": "Dua Gelas Kopi Dingin",
      "caption": "Teman ngobrol manis dari Fore Coffee untuk siang hari.",
      "story": "Dua cangkir minuman dingin cukup untuk menemani banyak rencana dan obrolan ringan.",
      "dateLabel": "Ngopi Santai",
      "category": "Kuliner",
      "order": 24,
      "createdAt": "2026-12-07T05:00:00.000Z",
      "motif": "book"
    },
    {
      "id": "mem-26",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.10.16__2__8df20469.jpeg",
      "title": "Senja Emas di Balik Gunung",
      "caption": "Siluet hangat saat matahari perlahan turun di cakrawala.",
      "story": "Satu dari pemandangan senja paling tenang yang ingin selalu dikenang di awal usia baru.",
      "dateLabel": "Senja Spesial",
      "category": "Spesial",
      "order": 25,
      "createdAt": "2026-12-07T06:00:00.000Z",
      "motif": "moon"
    },
    {
      "id": "mem-27",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.55_0a748a63.jpeg",
      "title": "Cermin Penuh di Dinding Merah",
      "caption": "Potret utuh dari ujung kepala sampai langkah di samping skuter.",
      "story": "Momen singkat di perjalanan yang tetap terasa seru untuk disimpan dalam album.",
      "dateLabel": "Di Jalan",
      "category": "Jalan",
      "order": 26,
      "createdAt": "2026-12-07T07:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-28",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.56__1__7782fa77.jpeg",
      "title": "Sandaran Bahu Hangat",
      "caption": "Dekat dan tenang seperti tidak ingin waktu berjalan cepat.",
      "story": "Ada rasa aman sederhana setiap kali kita berhenti sejenak dan tersenyum bersebelahan.",
      "dateLabel": "Momen Manis",
      "category": "Favorit",
      "order": 27,
      "createdAt": "2026-12-07T08:00:00.000Z",
      "motif": "rose"
    },
    {
      "id": "mem-29",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.56__2__e0388783.jpeg",
      "title": "Tawa Lebar Berbaju Hitam",
      "caption": "Dua senyum paling lepas dalam satu jepretan sederhana.",
      "story": "Tawa sejujur ini yang selalu ingin kuingat di setiap tahun yang datang berikutnya.",
      "dateLabel": "Tawa Ceria",
      "category": "Favorit",
      "order": 28,
      "createdAt": "2026-12-07T09:00:00.000Z",
      "motif": "spark"
    },
    {
      "id": "mem-30",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.57__1__ba3b5681.jpeg",
      "title": "Udara Malam Berjaket",
      "caption": "Cerita larut di luar ruangan yang tetap terasa akrab.",
      "story": "Dingin malam tidak pernah jadi masalah kalau ditemani obrolan hangat berdua.",
      "dateLabel": "Malam Santai",
      "category": "Jalan",
      "order": 29,
      "createdAt": "2026-12-07T10:00:00.000Z",
      "motif": "moon"
    },
    {
      "id": "mem-31",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.56_463d3ef7.jpeg",
      "title": "Dua Laptop dan Kopi",
      "caption": "Momen produktif ditemani kopi santai di Bento Coffee.",
      "story": "Mengerjakan tugas dan rencana terasa jauh lebih ringan saat duduk bersebelahan.",
      "dateLabel": "Nugas Bareng",
      "category": "Kuliner",
      "order": 30,
      "createdAt": "2026-12-07T11:00:00.000Z",
      "motif": "book"
    },
    {
      "id": "mem-32",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.57__2__613b8624.jpeg",
      "title": "Lampu Kota dari Atap",
      "caption": "Pemandangan jalanan malam yang gemerlap dan tenang.",
      "story": "Menikmati suasana kota dari atas sambil mengobrol santai menutup hari dengan manis.",
      "dateLabel": "Malam Kota",
      "category": "Jalan",
      "order": 31,
      "createdAt": "2026-12-07T12:00:00.000Z",
      "motif": "moon"
    },
    {
      "id": "mem-33",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.57__3__b2436f99.jpeg",
      "title": "Cardigan Biru di Malam Hari",
      "caption": "Senyum lembut sebelum malam berakhir dengan tenang.",
      "story": "Setiap pertemuan sederhana selalu meninggalkan cerita kecil yang bikin kangen.",
      "dateLabel": "Malam Hangat",
      "category": "Bersama",
      "order": 32,
      "createdAt": "2026-12-07T13:00:00.000Z",
      "motif": "moon"
    },
    {
      "id": "mem-34",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.57_d2fd281c.jpeg",
      "title": "Dua Gelas Kuning Segar",
      "caption": "Pose dua jari di depan minuman dingin yang menyegarkan.",
      "story": "Jajan minuman ringan di sela hari selalu berhasil menaikkan suasana hati.",
      "dateLabel": "Jajan Seru",
      "category": "Kuliner",
      "order": 33,
      "createdAt": "2026-12-07T14:00:00.000Z",
      "motif": "spark"
    },
    {
      "id": "mem-35",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.58__1__9dbd2f25.jpeg",
      "title": "Ayam Krispi di Meja Marmer",
      "caption": "Makan siang nikmat bersama segelas es teh dingin.",
      "story": "Selera sederhana yang selalu jadi pilihan aman saat bingung mau makan apa.",
      "dateLabel": "Makan Siang",
      "category": "Kuliner",
      "order": 34,
      "createdAt": "2026-12-07T15:00:00.000Z",
      "motif": "book"
    },
    {
      "id": "mem-36",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.58__3__f90e1db7.jpeg",
      "title": "Cermin Lucu Kurispi Chikin",
      "caption": "Gaya ceria di depan stiker lucu tempat makan favorit.",
      "story": "Selalu saja ada tempat foto menggemaskan bahkan saat sedang menunggu pesanan.",
      "dateLabel": "Gaya Ceria",
      "category": "Kuliner",
      "order": 35,
      "createdAt": "2026-12-07T16:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-37",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.58__2__8861ff9f.jpeg",
      "title": "Kedipan Ceria Berdua",
      "caption": "Kemeja kotak dan senyum jahil yang tidak pernah membosankan.",
      "story": "Ekspresi spontan seperti ini bikin halaman album terasa penuh energi baik.",
      "dateLabel": "Ceria",
      "category": "Bersama",
      "order": 36,
      "createdAt": "2026-12-07T17:00:00.000Z",
      "motif": "rose"
    },
    {
      "id": "mem-38",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.58_106b350f.jpeg",
      "title": "Cermin Jalan di Malam Hari",
      "caption": "Pantulan merah cembung di sudut jalan yang sepi.",
      "story": "Berhenti sebentar saat lewat cermin jalan selalu menghasilkan kenangan paling unik.",
      "dateLabel": "Unik",
      "category": "Jalan",
      "order": 37,
      "createdAt": "2026-12-07T18:00:00.000Z",
      "motif": "moon"
    },
    {
      "id": "mem-39",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.59__1__25a42d8f.jpeg",
      "title": "Pose Kocak di Restoran",
      "caption": "Mata terpejam dan tangan di kepala penuh tawa ringan.",
      "story": "Tidak perlu selalu rapi untuk membuat foto yang menyenangkan dikenang.",
      "dateLabel": "Kocak",
      "category": "Kuliner",
      "order": 38,
      "createdAt": "2026-12-07T19:00:00.000Z",
      "motif": "spark"
    },
    {
      "id": "mem-40",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.59__2__9040e59e.jpeg",
      "title": "Dua Es Krim Lembut",
      "caption": "Penutup manis sederhana yang selalu bikin hati senang.",
      "story": "Momen singkat makan es krim bersama sebelum pulang selalu terasa hangat.",
      "dateLabel": "Penutup Manis",
      "category": "Kuliner",
      "order": 39,
      "createdAt": "2026-12-07T20:00:00.000Z",
      "motif": "rose"
    },
    {
      "id": "mem-41",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.04.59_916db770.jpeg",
      "title": "Paket Lengkap Kurispi Chikin",
      "caption": "Dua es teh dingin dan santapan hangat di meja.",
      "story": "Langganan yang tidak pernah gagal mengisi perut sekaligus menemani cerita sore.",
      "dateLabel": "Santapan",
      "category": "Kuliner",
      "order": 40,
      "createdAt": "2026-12-07T21:00:00.000Z",
      "motif": "book"
    },
    {
      "id": "mem-42",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.05.00__1__de5ac723.jpeg",
      "title": "Langkah di Lorong Kampus",
      "caption": "Berhenti sebentar untuk foto bersama di sela aktivitas.",
      "story": "Pertemuan singkat di hari sibuk tetap selalu terasa berharga untuk diabadikan.",
      "dateLabel": "Aktivitas",
      "category": "Bersama",
      "order": 41,
      "createdAt": "2026-12-07T22:00:00.000Z",
      "motif": "camera"
    },
    {
      "id": "mem-43",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.05.00__2__98f3364e.jpeg",
      "title": "Menunggu Tanpa Bosan",
      "caption": "Waktu tunggu terasa cepat selama ditemani senyum ramah.",
      "story": "Bahkan momen menunggu sederhana bisa berubah jadi foto manis untuk dikenang.",
      "dateLabel": "Menunggu",
      "category": "Bersama",
      "order": 42,
      "createdAt": "2026-12-07T23:00:00.000Z",
      "motif": "envelope"
    },
    {
      "id": "mem-44",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.05.00_437e8520.jpeg",
      "title": "Santai Sore Ayam Krispy",
      "caption": "Meja sederhana dengan cerita hangat menjelang malam.",
      "story": "Obrolan ringan sambil makan bersama selalu jadi penutup terbaik untuk hari yang ramai.",
      "dateLabel": "Makan Sore",
      "category": "Kuliner",
      "order": 43,
      "createdAt": "2026-12-08T00:00:00.000Z",
      "motif": "book"
    },
    {
      "id": "mem-45",
      "kind": "image",
      "url": "/assets/aistudio/WhatsApp_Image_2026-12-31_at_00.05.01_fcbc8e5a.jpeg",
      "title": "Cermin Kemeja Marun",
      "caption": "Potret penutup album yang manis dan penuh kehangatan.",
      "story": "Semoga masih ada banyak foto cermin dan perjalanan indah lain di usia ke-20 Sheril.",
      "dateLabel": "Spesial",
      "category": "Spesial",
      "order": 44,
      "createdAt": "2026-12-08T01:00:00.000Z",
      "motif": "rose"
    }
  ],
  "timeline": [
    {
      "id": "tl-1",
      "dateLabel": "1 Januari 2007 · Telur",
      "title": "Awal Kehadiran yang Baik",
      "description": "Pada 1 Januari 2007 kamu lahir ke dunia sebagai awal dari senyum tawa dan kebaikan yang kamu bawa untuk sekitarmu termasuk untukku.",
      "order": 0
    },
    {
      "id": "tl-2",
      "dateLabel": "Pertama Kenal · Ulat",
      "title": "Mulai Saling Mengenal",
      "description": "Semua berawal dari obrolan sederhana yang pelan-pelan terasa nyaman penuh tawa dan membuatku betah mengenalmu.",
      "order": 1
    },
    {
      "id": "tl-3",
      "dateLabel": "Kenangan · Kepompong",
      "title": "Hal yang Mendekatkan",
      "description": "Perhatian saling menyemangati dan cerita ringan di malam hari membentuk banyak kenangan manis yang selalu ingin kuulang.",
      "order": 2
    },
    {
      "id": "tl-4",
      "dateLabel": "1 Januari 2027 · Kupu-Kupu",
      "title": "Selamat Datang Usia 20 Sheril",
      "description": "Kini kamu siap membentangkan sayap di usia 20. Semoga langkah barumu selalu tenang semua doamu terkabul dan hatimu bahagia.",
      "order": 3
    }
  ],
  "quiz": [
    {
      "id": "q-1",
      "question": "Tanggal spesial apa yang bertepatan dengan Tahun Baru?",
      "options": [
        "1 Januari · Hari lahir Sheril",
        "14 Februari",
        "31 Desember",
        "17 Agustus"
      ],
      "correctIndex": 0,
      "rightFeedback": "Benar! Hari lahir yang lebih istimewa dari pergantian tahun itu sendiri.",
      "wrongFeedback": "Jawabannya 1 Januari hari lahirmu yang selalu bikin aku tersenyum."
    },
    {
      "id": "q-2",
      "question": "Di 1 Januari 2027 ini ulang tahun ke berapa yang kamu rayakan?",
      "options": [
        "Ke-18 tahun",
        "Ke-19 tahun",
        "Ke-20 tahun",
        "Ke-21 tahun"
      ],
      "correctIndex": 2,
      "rightFeedback": "Tepat! Selamat memasuki usia 20 tahun Sheril.",
      "wrongFeedback": "Dari 2007 ke 2027 itu tepat 20 tahun."
    },
    {
      "id": "q-3",
      "question": "Hal sederhana apa yang paling enak setelah seharian lelah?",
      "options": [
        "Dengar lagu favorit sambil istirahat",
        "Macet panjang di malam hari",
        "Tugas mendadak sebelum tidur",
        "HP lowbat di jalan"
      ],
      "correctIndex": 0,
      "rightFeedback": "Setuju! Karena itu kusiapkan lagu pilihan untuk menemanimu di sini.",
      "wrongFeedback": "Wah itu malah makin capek. Lebih enak istirahat sambil dengar lagu tenang."
    },
    {
      "id": "q-4",
      "question": "Di salah satu foto awal album kita berfoto santai sambil minum apa?",
      "options": [
        "Matcha boba manis",
        "Jus wortel panas",
        "Kopi hitam pahit",
        "Air kelapa muda"
      ],
      "correctIndex": 0,
      "rightFeedback": "Tepat banget! Dua gelas matcha boba dan pose dua jari andalan kita.",
      "wrongFeedback": "Coba ingat lagi foto di Mixue. Itu dua gelas matcha boba manis."
    },
    {
      "id": "q-5",
      "question": "Pemandangan alam mana yang paling bikin tenang dalam perjalanan album kita?",
      "options": [
        "Tepi danau dan pegunungan hijau",
        "Gedung parkiran bawah tanah",
        "Lampu merah jam pulang kerja",
        "Lorong pasar yang sesak"
      ],
      "correctIndex": 0,
      "rightFeedback": "Benar sekali! Angin tepi danau dan langit biru pegunungan selalu sulit dilupakan.",
      "wrongFeedback": "Pastinya tepi danau dan pegunungan hijau yang sejuk dong."
    },
    {
      "id": "q-6",
      "question": "Kafe mana tempat dua laptop ikut menemani waktu produktif kita?",
      "options": [
        "Bento Coffee",
        "Warung pinggir dermaga",
        "Stasiun kereta lama",
        "Perpustakaan sekolah"
      ],
      "correctIndex": 0,
      "rightFeedback": "Mantap! Nugas bareng di Bento Coffee jadi terasa lebih ringan.",
      "wrongFeedback": "Di album ada fotonya tuh di Bento Coffee bareng dua laptop."
    },
    {
      "id": "q-7",
      "question": "Momen langka apa yang kita abadikan di atas batu menghadap pegunungan?",
      "options": [
        "Siluet senja emas",
        "Hujan es di tengah kota",
        "Pesta kembang api siang bolong",
        "Balapan sepeda gunung"
      ],
      "correctIndex": 0,
      "rightFeedback": "Benar! Siluet senja emas itu jadi salah satu potret paling tenang di album.",
      "wrongFeedback": "Coba cek lagi kategori Spesial di album. Itu momen siluet senja emas."
    },
    {
      "id": "q-8",
      "question": "Pose andalan apa yang paling sering muncul di foto cermin kita?",
      "options": [
        "Senyum santai dan gaya dua jari",
        "Membelakangi kamera sambil lari",
        "Tutup muka pakai helm",
        "Berdiri kaku seperti upacara"
      ],
      "correctIndex": 0,
      "rightFeedback": "Betul! Senyum lepas dan gaya dua jari selalu berhasil menangkap serunya momen.",
      "wrongFeedback": "Hampir! Gaya favorit kita di cermin ya senyum santai dan dua jari."
    },
    {
      "id": "q-9",
      "question": "Apa camilan penutup manis sederhana yang kita nikmati berdua di album?",
      "options": [
        "Dua es krim lembut",
        "Rujak pedas ekstra cabai",
        "Kerupuk kulit jumbo",
        "Roti tawar polos"
      ],
      "correctIndex": 0,
      "rightFeedback": "Pas sekali! Dua es krim lembut sebelum pulang memang bikin hati ikut manis.",
      "wrongFeedback": "Hehe di album ada dua cone es krim lembut yang manis banget."
    },
    {
      "id": "q-10",
      "question": "Doa terbaik apa yang paling tulus untuk Sheril di usia ke-20 ini?",
      "options": [
        "Selalu sehat tenang dan bahagia",
        "Lupa cara istirahat saat sibuk",
        "Bangun kesiangan tiap ujian",
        "Kehabisan lagu bagus untuk didengar"
      ],
      "correctIndex": 0,
      "rightFeedback": "Aamiin! Semoga semua doa baik itu menemani setiap langkah Sheril di usia ke-20.",
      "wrongFeedback": "Tentu doa terbaiknya agar Sheril selalu sehat tenang dan bahagia ya."
    }
  ],
  "music": {
    "tracks": [
      {
        "id": "track-1",
        "mode": "mp3",
        "title": "Selamat Ulang Tahun",
        "artist": "Spesial Hari Lahir",
        "mp3Url": "/assets/aistudio/YTSave.to_YouTube_Media_uHzGIBJ7xf0_Selamat-Ulang-Tahun_008_256k_86bf9486.m4a",
        "spotifyUrl": "",
        "youtubeUrl": "",
        "spotifyEmbedUrl": "",
        "youtubeEmbedUrl": ""
      },
      {
        "id": "track-2",
        "mode": "mp3",
        "title": "My Heart",
        "artist": "Acha Septriasa & Irwansyah",
        "mp3Url": "/assets/aistudio/Acha_Septriasa_Irwansyah_-_My_Heart__mp3.pm__c8632937.m4a",
        "spotifyUrl": "",
        "youtubeUrl": "",
        "spotifyEmbedUrl": "",
        "youtubeEmbedUrl": ""
      },
      {
        "id": "track-3",
        "mode": "mp3",
        "title": "Bergema Sampai Selamanya",
        "artist": "Nadhif Basalamah",
        "mp3Url": "/assets/aistudio/Nadhif_Basalamah_-_bergema_sampai_selamanya__mp3.pm__64d226b4.m4a",
        "spotifyUrl": "",
        "youtubeUrl": "",
        "spotifyEmbedUrl": "",
        "youtubeEmbedUrl": ""
      },
      {
        "id": "track-4",
        "mode": "mp3",
        "title": "Shape of My Heart",
        "artist": "Backstreet Boys",
        "mp3Url": "/assets/aistudio/Backstreet_Boys_-_Shape_of_My_Heart__mp3.pm__f47a791d.mp3",
        "spotifyUrl": "",
        "youtubeUrl": "",
        "spotifyEmbedUrl": "",
        "youtubeEmbedUrl": ""
      },
      {
        "id": "track-5",
        "mode": "mp3",
        "title": "I Like You So Much, You'll Know It",
        "artist": "Aviwkila",
        "mp3Url": "/assets/aistudio/Aviwkila_-_I_Like_You_so_Much_You_ll_Know_It__mp3.pm__c66b7f9c.mp3",
        "spotifyUrl": "",
        "youtubeUrl": "",
        "spotifyEmbedUrl": "",
        "youtubeEmbedUrl": ""
      },
      {
        "id": "track-6",
        "mode": "mp3",
        "title": "Stuck",
        "artist": "LANY",
        "mp3Url": "/assets/aistudio/LANY_-_Stuck__mp3.pm__45cc213b.mp3",
        "spotifyUrl": "",
        "youtubeUrl": "",
        "spotifyEmbedUrl": "",
        "youtubeEmbedUrl": ""
      },
      {
        "id": "track-7",
        "mode": "mp3",
        "title": "Beautiful in White",
        "artist": "Westlife",
        "mp3Url": "/assets/aistudio/Westlife_-_Beautifull_in_White__mp3.pm__746989e9.mp3",
        "spotifyUrl": "",
        "youtubeUrl": "",
        "spotifyEmbedUrl": "",
        "youtubeEmbedUrl": ""
      }
    ]
  }
};
