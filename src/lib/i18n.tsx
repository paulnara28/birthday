import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { GalleryItem, LetterContent, MusicTrack, QuizQuestion, TimelineItem } from '../types';
import { buildGalleryTranslations, buildQuizTranslations, translateCategory } from './contentTranslations';

export type Language = 'id' | 'en' | 'ko' | 'zh';

export interface LanguageOption {
  code: Language;
  short: string;
  label: string;
}

export const LANG_OPTIONS: LanguageOption[] = [
  { code: 'id', short: 'ID', label: 'Bahasa Indonesia' },
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'ko', short: 'KO', label: '한국어' },
  { code: 'zh', short: 'ZH', label: '中文' },
];

const STORAGE_KEY = 'app_lang_v2';

function readInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'id' || saved === 'en' || saved === 'ko' || saved === 'zh') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export interface TranslationDict {
  common: {
    loadingPage: string;
    waitMoment: string;
    loadErrorTitle: string;
    loadErrorDesc: string;
    retry: string;
    adminSpace: string;
    closeEnvelope: string;
    all: string;
    languageAria: string;
  };
  nav: {
    forRecipient: (name: string) => string;
    letter: string;
    gallery: string;
    timeline: string;
    quiz: string;
    wish: string;
    playMusic: string;
    pauseMusic: string;
    menuAria: string;
  };
  landing: {
    birthdayFrom: (age: number, sender: string) => string;
    eyebrow: (name: string) => string;
    headline: string;
    lockedTitle: string;
    hintPrefix: string;
    codeLabel: string;
    codePlaceholder: string;
    codeRequired: string;
    codeInvalid: string;
    verifying: string;
    unlockPage: string;
    openingBtn: string;
    openBtn: string;
    envelopeHint: string;
    footerMadeBy: (sender: string, recipient: string) => string;
    preludeGreeting: (name: string) => string;
    preludeAge: (age: number) => string;
    preludeMessage: string;
    preludeCta: string;
  };
  maze: {
    eyebrow: string;
    instruction: (name: string) => string;
    hint: string;
    blooms: (count: number, total: number) => string;
    reset: string;
    canvasAria: string;
    wonScript: (name: string) => string;
    wonMessage: string;
    continueBtn: string;
    skipBtn: string;
    switchLangHint: string;
  };
  hero: {
    bornLabel: (date: string) => string;
    fromLabel: (sender: string) => string;
    readLetter: string;
    viewAlbum: string;
    summaryAge: string;
    summaryPhotos: string;
    summaryTimeline: string;
    summaryQuiz: string;
  };
  countdown: {
    arrivedBadge: string;
    badge: string;
    arrivedTitle: (age: number, name: string) => string;
    arrivedSub: string;
    subtitle: (age: number, name: string, date: string) => string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    rundownTitle: string;
    rundownSubtitle: string;
  };
  letter: {
    badge: string;
  };
  gallery: {
    badge: string;
    title: string;
    subtitle: string;
    emptyCategory: (sender: string) => string;
    closeModalAria: string;
    prevAria: string;
    nextAria: string;
    viewAll: (count: number) => string;
    showLess: string;
  };
  timeline: {
    badge: string;
    title: string;
    subtitle: string;
    empty: (sender: string) => string;
    prev: string;
    next: string;
    phaseLabel: (idx: number, total: number, stage?: string) => string;
    selectAria: (idx: number, title: string) => string;
    stages: [string, string, string, string];
  };
  quiz: {
    badge: string;
    title: string;
    subtitle: string;
    modeAria: string;
    modeQuiz: string;
    modeMemory: string;
    empty: (sender: string) => string;
    progress: (step: number, total: number) => string;
    scoreLabel: (score: number) => string;
    correctTitle: string;
    wrongTitle: (sender: string) => string;
    seeResult: string;
    next: string;
    resultEyebrow: string;
    perfectMsg: (sender: string) => string;
    goodMsg: string;
    lowMsg: string;
    toCake: string;
    retry: string;
  };
  memory: {
    pairs: string;
    moves: string;
    time: string;
    shuffle: string;
    photoNote: string;
    wonTitle: string;
    wonSummary: (moves: number, clock: string) => string;
    toCake: string;
    playAgain: string;
    hiddenCardAria: string;
    motifs: {
      heart: string;
      flower: string;
      cake: string;
      gift: string;
      music: string;
      star: string;
      sun: string;
    };
  };
  cake: {
    badge: string;
    wishBadge: string;
    title: string;
    subtitle: (age: number) => string;
    previewTitle: (age: number) => string;
    previewHint: string;
    close: string;
    candlesOut: (blown: number, total: number) => string;
    relight: string;
    zoomOutAria: string;
    zoomInAria: string;
    resetAria: string;
    previewBtn: string;
    blowAllBtn: string;
    blowBtn: string;
    allOutPreview: string;
    allOutBanner: (name: string) => string;
    canvasAria: (age: number, name: string) => string;
    wishSavedTitle: string;
    wishSavedBody: (age: number, sender: string) => string;
    writeAgain: string;
    wishLabel: string;
    wishPrivacy: (sender: string) => string;
    wishPlaceholder: (age: number) => string;
    charCount: (count: number) => string;
    blowFirstHint: string;
    wishRequired: string;
    wishErrorFallback: string;
    saving: string;
    sendWish: string;
    giftAria: string;
    giftHintClosed: string;
    giftHintOpen: string;
    giftOpenBtn: string;
    giftCloseBtn: string;
  };
  music: {
    fallbackTitle: string;
    fallbackArtist: string;
    modes: Record<MusicTrack['mode'], string>;
    replayError: string;
    fileError: string;
    fileMissingFallback: string;
    collapseAria: string;
    prevAria: string;
    nextAria: string;
    playAria: string;
    pauseAria: string;
    muteAria: string;
    unmuteAria: string;
    openListAria: string;
    closeListAria: string;
    nowPlaying: string;
  };
  footer: {
    title: (age: number, name: string) => string;
    madeWithLove: (sender: string, date: string) => string;
  };
}

const DICTIONARIES: Record<Language, TranslationDict> = {
  id: {
    common: {
      loadingPage: 'Menyiapkan surat dan kenangan...',
      waitMoment: 'Sebentar ya halaman sedang dibuka untukmu.',
      loadErrorTitle: 'Halaman belum terbuka',
      loadErrorDesc: 'Koneksi sempat terputus. Coba muat ulang ya.',
      retry: 'Coba Lagi',
      adminSpace: 'Khusus Owner',
      closeEnvelope: 'Tutup Amplop',
      all: 'Semua',
      languageAria: 'Pilih bahasa',
    },
    nav: {
      forRecipient: (name) => `Untuk ${name}`,
      letter: 'Surat',
      gallery: 'Galeri',
      timeline: 'Perjalanan',
      quiz: 'Kuis',
      wish: 'Harapan',
      playMusic: 'Putar Musik',
      pauseMusic: 'Jeda Musik',
      menuAria: 'Menu navigasi',
    },
    landing: {
      birthdayFrom: (age, sender) => `Ulang Tahun ke-${age} · Dari ${sender}`,
      eyebrow: (name) => `Hadiah Khusus untuk ${name}`,
      headline: 'Sepucuk surat dan cerita kusimpan khusus untukmu.',
      lockedTitle: 'Halaman ini dikunci khusus untukmu',
      hintPrefix: 'Petunjuk',
      codeLabel: 'Kode Rahasia',
      codePlaceholder: 'Masukkan kode rahasia',
      codeRequired: 'Isi kodenya dulu ya.',
      codeInvalid: 'Kodenya belum sesuai. Cek petunjuknya lagi ya.',
      verifying: 'Mengecek kode...',
      unlockPage: 'Buka Halaman',
      openingBtn: 'Membuka amplop...',
      openBtn: 'Buka Amplop',
      envelopeHint: 'Klik amplop bersegel lilin untuk membaca surat dan memutar lagu pilihan untukmu.',
      footerMadeBy: () => 'Dibuat oleh Nara untuk Sheril',
      preludeGreeting: (name) => `Selamat Datang ${name}`,
      preludeAge: (age) => `Untuk usiamu yang ke-${age}.`,
      preludeMessage: 'Di antara ramai hari dan awal tahun yang baru ada satu tempat yang kusimpan sepenuh hati agar di setiap langkahmu kamu selalu ingat betapa berharganya dirimu.',
      preludeCta: 'Lanjut ke Amplop Surat',
    },
    maze: {
      eyebrow: 'Follow the Butterfly',
      instruction: (name) => `${name} arahkan kupu-kupu melewati labirin taman untuk menemukan bunga terakhir.`,
      hint: 'Sentuh & geser di taman (atau gunakan tombol panah) untuk membimbingnya.',
      blooms: (count, total) => `${count}/${total} bunga mekar`,
      reset: 'Ulangi',
      canvasAria: 'Labirin taman Follow the Butterfly',
      wonScript: (name) => `Bunga Terakhir Mekar ${name}!`,
      wonMessage: 'Jalan menuju halaman rahasia kini telah terbuka untukmu.',
      continueBtn: 'Lanjut ke Halaman Kunci',
      skipBtn: 'Langsung ke halaman kunci',
      switchLangHint: 'Bisa ganti bahasa di sini · EN / KO / ZH',
    },
    hero: {
      bornLabel: (date) => `Lahir ${date}`,
      fromLabel: (sender) => `Dari ${sender}`,
      readLetter: 'Baca Surat Lengkap',
      viewAlbum: 'Lihat Album Kenangan',
      summaryAge: 'Tahun usiamu',
      summaryPhotos: 'Foto & cerita',
      summaryTimeline: 'Tahap perjalanan',
      summaryQuiz: 'Pertanyaan kuis',
    },
    countdown: {
      arrivedBadge: 'Hari Ulang Tahunmu Telah Tiba',
      badge: 'Menuju Hari Spesialmu',
      arrivedTitle: (age, name) => `Selamat Ulang Tahun ke-${age} ${name}`,
      arrivedSub: 'Semoga hari ini dan seterusnya selalu dipenuhi kabar baik tenang dan bahagia.',
      subtitle: (age, name, date) => `Menghitung mundur ke ulang tahun ke-${age} ${name} · ${date}`,
      days: 'Hari',
      hours: 'Jam',
      minutes: 'Menit',
      seconds: 'Detik',
      rundownTitle: 'Susunan Acara Hari Spesial',
      rundownSubtitle: 'Rangkaian kecil yang sudah disiapkan untukmu',
    },
    letter: {
      badge: 'Surat',
    },
    gallery: {
      badge: 'Album Kenangan',
      title: 'Foto & Cerita di Balik Kenangan Kita',
      subtitle: 'Ketuk foto mana pun untuk melihat lebih jelas dan membaca ceritanya.',
      emptyCategory: (sender) => `Belum ada foto di sini. ${sender} bisa menambahkannya lewat Khusus Owner.`,
      closeModalAria: 'Tutup foto penuh',
      prevAria: 'Foto sebelumnya',
      nextAria: 'Foto berikutnya',
      viewAll: (count) => `Lihat Semua (${count} Foto)`,
      showLess: 'Tampilkan Lebih Sedikit',
    },
    timeline: {
      badge: 'Perjalanan Waktu',
      title: 'Perjalanan Waktu yang Membentuk Dirimu',
      subtitle: 'Seperti kupu-kupu yang melalui proses panjang sebelum terbang indah setiap fase hidupmu ikut membentuk dirimu yang sekarang.\n\nKamu tumbuh menjadi pribadi yang lebih kuat dewasa dan hangat. Aku bersyukur bisa mengenalmu dan menyaksikan bagian dari perjalanan ini.',
      empty: (sender) => `Belum ada cerita perjalanan. ${sender} bisa menambahkannya lewat Khusus Owner.`,
      prev: 'Sebelumnya',
      next: 'Berikutnya',
      phaseLabel: (idx, total, stage) => `Tahap ${idx} dari ${total}${stage ? ` · ${stage}` : ''}`,
      selectAria: (idx, title) => `Pilih tahap ${idx} ${title}`,
      stages: ['Telur', 'Ulat', 'Kepompong', 'Kupu-Kupu'],
    },
    quiz: {
      badge: 'Kuis & Permainan Memori',
      title: 'Kuis & Cocokkan Kartu',
      subtitle: 'Jawab beberapa pertanyaan ringan atau cari pasangan kartu yang sama.',
      modeAria: 'Pilih permainan',
      modeQuiz: 'Kuis Kenangan',
      modeMemory: 'Cocokkan Kartu',
      empty: (sender) => `Belum ada kuis. ${sender} bisa menambahkannya lewat Khusus Owner.`,
      progress: (step, total) => `Pertanyaan ${step} dari ${total}`,
      scoreLabel: (score) => `Skor ${score}`,
      correctTitle: 'Tepat sekali!',
      wrongTitle: (sender) => `Catatan dari ${sender}`,
      seeResult: 'Lihat Hasil',
      next: 'Lanjut',
      resultEyebrow: 'Hasil Main',
      perfectMsg: (sender) => `Benar semua! Terima kasih sudah mengingat detail dari ${sender}.`,
      goodMsg: 'Bagus sekali! Hampir semua jawabannya tepat.',
      lowMsg: 'Tidak apa-apa yang penting serunya mengingat kenangan bersama. Lanjut yuk.',
      toCake: 'Lanjut ke Doa & Harapan',
      retry: 'Main Lagi',
    },
    memory: {
      pairs: 'Pasangan',
      moves: 'Langkah',
      time: 'Waktu',
      shuffle: 'Acak Ulang',
      photoNote: 'Foto dari album akan otomatis muncul di kartu setelah ditambahkan lewat Khusus Owner.',
      wonTitle: 'Semua Pasangan Ketemu!',
      wonSummary: (moves, clock) => `Selesai dalam ${moves} langkah (${clock}). Ingatanmu keren banget!`,
      toCake: 'Lanjut ke Doa & Harapan',
      playAgain: 'Main Lagi',
      hiddenCardAria: 'Kartu tertutup',
      motifs: {
        heart: 'Cinta',
        flower: 'Sakura',
        cake: 'Kue',
        gift: 'Kado',
        music: 'Lagu',
        star: 'Bintang',
        sun: 'Pagi',
      },
    },
    cake: {
      badge: 'Tiup Lilin',
      wishBadge: 'Doa & Harapan',
      title: 'Tutup Mata Sebentar Lalu Sebutkan Doa Terbaikmu',
      subtitle: (age) => `Sentuh apinya atau tekan tombol di bawah untuk meniup lilin ulang tahun ke-${age} sambil berdoa.`,
      previewTitle: (age) => `Kue 3D · Usia ${age} Tahun`,
      previewHint: 'Putar dan perbesar kuenya. Sentuh apinya langsung untuk meniup lilin.',
      close: 'Tutup',
      candlesOut: (blown, total) => `${blown} / ${total} lilin padam`,
      relight: 'Nyalakan lagi',
      zoomOutAria: 'Perkecil kue',
      zoomInAria: 'Perbesar kue',
      resetAria: 'Reset tampilan',
      previewBtn: 'Perbesar',
      blowAllBtn: 'Tiup Semua Lilin',
      blowBtn: 'Tiup Lilin',
      allOutPreview: 'Semua lilin sudah padam. Sekarang tulis doa dan harapanmu di bagian bawah.',
      allOutBanner: (name) => `Selamat ulang tahun ${name}. Tulis doa terbaikmu di bawah ya.`,
      canvasAria: (age, name) => `Kue ulang tahun ke-${age} untuk ${name}`,
      wishSavedTitle: 'Doa & Harapanmu Tersimpan',
      wishSavedBody: (age, sender) => `Semoga semua harapanmu di usia ${age} terwujud. Tulisan ini pribadi hanya ${sender} yang bisa membacanya.`,
      writeAgain: 'Tulis lagi',
      wishLabel: 'Tulis Doa & Harapanmu',
      wishPrivacy: (sender) => `Ruang pribadi hanya ${sender} yang bisa membacanya.`,
      wishPlaceholder: (age) => `Tulis harapan dan doamu di usia ${age} tahun...`,
      charCount: (count) => `${count} / 1200 huruf`,
      blowFirstHint: 'Tiup lilinnya dulu ya',
      wishRequired: 'Tulis doamu dulu sebelum disimpan.',
      wishErrorFallback: 'Belum berhasil tersimpan. Coba lagi sebentar ya.',
      saving: 'Menyimpan...',
      sendWish: 'Simpan Doa',
      giftAria: 'Kotak kado 3D interaktif',
      giftHintClosed: 'Geser untuk memutar · Klik untuk membuka',
      giftHintOpen: 'Terbuka! Klik lagi untuk menutup',
      giftOpenBtn: 'Buka Kado',
      giftCloseBtn: 'Tutup Kado',
    },
    music: {
      fallbackTitle: 'Kotak Musik Ulang Tahun',
      fallbackArtist: 'Lagu Lembut',
      modes: {
        musicbox: 'Kotak Musik',
        mp3: 'Audio',
        spotify: 'Spotify',
        youtube: 'YouTube',
      },
      replayError: 'Tekan tombol putar sekali lagi ya supaya lagunya mulai jalan.',
      fileError: 'Maaf lagunya belum bisa diputar saat ini.',
      fileMissingFallback: 'File lagu belum tersedia sementara memutar Kotak Musik Ulang Tahun. Unggah ulang lagunya lewat Khusus Owner.',
      collapseAria: 'Kecilkan pemutar musik',
      prevAria: 'Lagu sebelumnya',
      nextAria: 'Lagu berikutnya',
      playAria: 'Putar lagu',
      pauseAria: 'Jeda lagu',
      muteAria: 'Matikan suara',
      unmuteAria: 'Nyalakan suara',
      openListAria: 'Buka daftar lagu',
      closeListAria: 'Tutup daftar lagu',
      nowPlaying: 'Sedang diputar',
    },
    footer: {
      title: (age, name) => `Selamat Ulang Tahun ke-${age} ${name}`,
      madeWithLove: (sender, date) => `Dibuat oleh ${sender} · ${date}`,
    },
  },
  en: {
    common: {
      loadingPage: 'Preparing your keepsake...',
      waitMoment: 'Just a moment, please.',
      loadErrorTitle: 'Unable to load the page',
      loadErrorDesc: 'The connection was temporarily interrupted.',
      retry: 'Try Again',
      adminSpace: 'Owner Only',
      closeEnvelope: 'Close Envelope',
      all: 'All',
      languageAria: 'Select language',
    },
    nav: {
      forRecipient: (name) => `For ${name}`,
      letter: 'Letter',
      gallery: 'Gallery',
      timeline: 'Journey',
      quiz: 'Quiz',
      wish: 'Wish',
      playMusic: 'Play Music',
      pauseMusic: 'Pause Music',
      menuAria: 'Navigation menu',
    },
    landing: {
      birthdayFrom: (age, sender) => `${age}th Birthday · From ${sender}`,
      eyebrow: (name) => `A Keepsake for ${name}`,
      headline: 'A tender letter is waiting here for you.',
      lockedTitle: 'This page is softly protected by a secret code',
      hintPrefix: 'Hint',
      codeLabel: 'Secret Code',
      codePlaceholder: 'Enter secret code',
      codeRequired: 'Please enter the secret code first.',
      codeInvalid: 'That secret code does not match yet.',
      verifying: 'Checking...',
      unlockPage: 'Open Page',
      openingBtn: 'Opening letter...',
      openBtn: 'Open Envelope',
      envelopeHint: 'Tap the envelope to step inside and begin the melody.',
      footerMadeBy: (sender, recipient) => `Written sincerely by ${sender} for ${recipient}`,
      preludeGreeting: (name) => `Welcome ${name}`,
      preludeAge: (age) => `To your beautiful ${age}th chapter.`,
      preludeMessage: 'Amid the rush of a brand-new year here is a quiet little sanctuary kept with all my heart so you always remember how deeply cherished you are.',
      preludeCta: 'Open the Envelope',
    },
    maze: {
      eyebrow: 'Follow the Butterfly',
      instruction: (name) => `${name}, guide the butterfly through the garden maze to find the final flower.`,
      hint: 'Touch & drag across the garden (or use arrow keys) to guide the butterfly.',
      blooms: (count, total) => `${count}/${total} blooms awakened`,
      reset: 'Restart',
      canvasAria: 'Follow the Butterfly garden maze',
      wonScript: (name) => `The Final Flower Blooms, ${name}!`,
      wonMessage: 'The path to your secret birthday page is now open.',
      continueBtn: 'Continue to Passcode',
      skipBtn: 'Skip to passcode page',
      switchLangHint: 'You can change language here · ID / KO / ZH',
    },
    hero: {
      bornLabel: (date) => `Born ${date}`,
      fromLabel: (sender) => `From ${sender}`,
      readLetter: 'Read the Letter',
      viewAlbum: 'View Memory Album',
      summaryAge: 'Years of grace',
      summaryPhotos: 'Saved memories',
      summaryTimeline: 'Chapters shared',
      summaryQuiz: 'Quiz questions',
    },
    countdown: {
      arrivedBadge: 'The Special Day Is Here',
      badge: 'Counting Down to Your Day',
      arrivedTitle: (age, name) => `Happy ${age}th Birthday, ${name}`,
      arrivedSub: 'May today and every season ahead wrap you in warmth, peace, and quiet joy.',
      subtitle: (age, name, date) => `Counting down to ${name}'s ${age}th birthday · ${date}`,
      days: 'Days',
      hours: 'Hours',
      minutes: 'Minutes',
      seconds: 'Seconds',
      rundownTitle: 'Special Day Schedule',
      rundownSubtitle: 'A little plan thoughtfully prepared for you',
    },
    letter: {
      badge: 'Digital Letter',
    },
    gallery: {
      badge: 'Memory Album',
      title: 'Portraits & Stories Within',
      subtitle: 'Tap any frame to view it closely and read the story kept inside.',
      emptyCategory: (sender) => `No photos in this category yet. ${sender} can add them in Owner Only.`,
      closeModalAria: 'Close full view',
      prevAria: 'Previous photo',
      nextAria: 'Next photo',
      viewAll: (count) => `View All (${count} Photos)`,
      showLess: 'Show Less',
    },
    timeline: {
      badge: 'Time Journey',
      title: 'Moments That Shaped You',
      subtitle: 'Like a butterfly unfolding through gentle seasons, every chapter of your life leads you to your brightest self.',
      empty: (sender) => `No journey entries yet. ${sender} can add them in Owner Only.`,
      prev: 'Previous',
      next: 'Next',
      phaseLabel: (idx, total, stage) => `Stage ${idx} / ${total}${stage ? ` · ${stage}` : ''}`,
      selectAria: (idx, title) => `Select stage ${idx} ${title}`,
      stages: ['Egg', 'Caterpillar', 'Chrysalis', 'Butterfly'],
    },
    quiz: {
      badge: 'Memory Quiz',
      title: 'Riddles & Little Memories',
      subtitle: 'Answer a sweet mini quiz about our story or match the hidden memory cards.',
      modeAria: 'Choose game',
      modeQuiz: 'Memory Quiz',
      modeMemory: 'Card Match',
      empty: (sender) => `No quiz questions yet. ${sender} can add them in Owner Only.`,
      progress: (step, total) => `Question ${step} of ${total}`,
      scoreLabel: (score) => `Score ${score}`,
      correctTitle: 'You remembered it beautifully',
      wrongTitle: (sender) => `A gentle note from ${sender}`,
      seeResult: 'See Results',
      next: 'Next',
      resultEyebrow: 'Final Score',
      perfectMsg: (sender) => `Perfect score. You treasure every little detail from ${sender} so closely.`,
      goodMsg: 'Lovely job you remembered nearly everything. Thank you for holding these moments dear.',
      lowMsg: 'No worries at all memories are meant to be retold together. Let us head to your birthday cake.',
      toCake: 'Go to Wishes & Gift',
      retry: 'Play Again',
    },
    memory: {
      pairs: 'Pairs',
      moves: 'Moves',
      time: 'Time',
      shuffle: 'Shuffle',
      photoNote: 'Album photos will automatically appear here once added in Owner Only.',
      wonTitle: 'Every Pair Has Been Found',
      wonSummary: (moves, clock) => `Finished in ${moves} moves and ${clock}. Your memory shines so brightly.`,
      toCake: 'Go to Wishes & Gift',
      playAgain: 'Play Again',
      hiddenCardAria: 'Hidden card',
      motifs: {
        heart: 'Love',
        flower: 'Sakura',
        cake: 'Cake',
        gift: 'Gift',
        music: 'Melody',
        star: 'Star',
        sun: 'Sun',
      },
    },
    cake: {
      badge: 'Blow the Candles',
      wishBadge: 'Make a Wish',
      title: 'Close Your Eyes & Wish Softly',
      subtitle: (age) => `Tap the flames, swipe gently across them, or press the button below to blow out your ${age}th birthday candles.`,
      previewTitle: (age) => `3D Cake Preview · Age ${age}`,
      previewHint: 'Drag or zoom to admire every detail. Tap the flames to blow them out directly.',
      close: 'Close',
      candlesOut: (blown, total) => `${blown} / ${total} candles blown`,
      relight: 'Relight',
      zoomOutAria: 'Zoom out cake',
      zoomInAria: 'Zoom in cake',
      resetAria: 'Reset camera view',
      previewBtn: 'Expand',
      blowAllBtn: 'Blow Out All Candles',
      blowBtn: 'Blow Candles',
      allOutPreview: 'All candles are out. Close this preview to write your birthday wish.',
      allOutBanner: (name) => `Happy birthday, ${name}. Now leave your warmest wish below.`,
      canvasAria: (age, name) => `${age}th birthday cake for ${name}`,
      wishSavedTitle: 'Your Wish Is Safely Kept',
      wishSavedBody: (age, sender) => `May every prayer you wrote for age ${age} bloom gently one by one. Only ${sender} can read it inside Owner Only.`,
      writeAgain: 'Write another wish',
      wishLabel: 'Write Your Birthday Wish',
      wishPrivacy: (sender) => `A quiet secret between us only ${sender} can read what you leave here.`,
      wishPlaceholder: (age) => `Write your hopes and dreams for your ${age}th year...`,
      charCount: (count) => `${count} / 1200 characters`,
      blowFirstHint: 'Blow out the candles above first for a little magic',
      wishRequired: 'Please write your wish first.',
      wishErrorFallback: 'Could not save your wish just yet. Please try again in a moment.',
      saving: 'Saving...',
      sendWish: 'Save Wish',
      giftAria: 'Interactive 3D gift box',
      giftHintClosed: 'Drag to rotate · Tap the gift to open your surprise',
      giftHintOpen: 'Opened! Tap again to close the lid',
      giftOpenBtn: 'Open 3D Gift',
      giftCloseBtn: 'Close Gift',
    },
    music: {
      fallbackTitle: 'Birthday Music Box',
      fallbackArtist: 'Soft Arrangement',
      modes: {
        musicbox: 'Music Box',
        mp3: 'Audio',
        spotify: 'Spotify',
        youtube: 'YouTube',
      },
      replayError: 'Press play once more to start the melody.',
      fileError: 'This audio file could not be played.',
      fileMissingFallback: 'Audio file not found playing the Birthday Music Box instead. You can re-upload it in Owner Only.',
      collapseAria: 'Minimize music player',
      prevAria: 'Previous track',
      nextAria: 'Next track',
      playAria: 'Play music',
      pauseAria: 'Pause music',
      muteAria: 'Mute',
      unmuteAria: 'Unmute',
      openListAria: 'Open playlist',
      closeListAria: 'Close playlist',
      nowPlaying: 'Playing',
    },
    footer: {
      title: (age, name) => `Happy ${age}th Birthday, ${name}`,
      madeWithLove: (sender, date) => `Crafted with love by ${sender} · ${date}`,
    },
  },
  ko: {
    common: {
      loadingPage: '당신을 위한 선물을 준비하고 있어요...',
      waitMoment: '잠시만 기다려 주세요.',
      loadErrorTitle: '페이지를 불러올 수 없어요',
      loadErrorDesc: '연결이 잠시 끊어졌습니다.',
      retry: '다시 시도',
      adminSpace: '오너 전용',
      closeEnvelope: '봉투 닫기',
      all: '전체',
      languageAria: '언어 선택',
    },
    nav: {
      forRecipient: (name) => `${name}에게`,
      letter: '편지',
      gallery: '앨범',
      timeline: '시간의 기록',
      quiz: '퀴즈',
      wish: '소원',
      playMusic: '음악 재생',
      pauseMusic: '일시정지',
      menuAria: '내비게이션 메뉴',
    },
    landing: {
      birthdayFrom: (age, sender) => `${age}번째 생일 · ${sender} 보냄`,
      eyebrow: (name) => `${name}을(를) 위한 작은 선물`,
      headline: '진심을 담은 편지가 이곳에서 기다리고 있어요.',
      lockedTitle: '이 페이지는 비밀 코드로 소중히 잠겨 있어요',
      hintPrefix: '힌트',
      codeLabel: '비밀 코드',
      codePlaceholder: '코드를 입력하세요',
      codeRequired: '비밀 코드를 먼저 입력해 주세요.',
      codeInvalid: '비밀 코드가 일치하지 않아요.',
      verifying: '확인 중...',
      unlockPage: '페이지 열기',
      openingBtn: '편지를 여는 중...',
      openBtn: '봉투 열기',
      envelopeHint: '봉투를 눌러 안으로 들어가고 음악을 시작해 보세요.',
      footerMadeBy: (sender, recipient) => `${sender}이(가) ${recipient}에게 진심으로 전합니다`,
      preludeGreeting: (name) => `어서 와요, ${name}`,
      preludeAge: (age) => `빛나는 ${age}번째 생일을 위해.`,
      preludeMessage: '분주한 새해의 시작 속에서, 언제나 당신이 얼마나 소중한 사람인지 기억할 수 있도록 온 마음을 담아 작은 공간을 준비했어요.',
      preludeCta: '편지 봉투 열어보기',
    },
    maze: {
      eyebrow: 'Follow the Butterfly',
      instruction: (name) => `${name}, 나비를 정원 미로로 이끌어 마지막 꽃을 찾아주세요.`,
      hint: '정원을 터치해 드래그하거나 방향키로 나비를 움직여 보세요.',
      blooms: (count, total) => `피어난 꽃 ${count}/${total}`,
      reset: '다시 시작',
      canvasAria: 'Follow the Butterfly 정원 미로',
      wonScript: (name) => `마지막 꽃이 피었어요, ${name}!`,
      wonMessage: '비밀 페이지로 가는 문이 열렸어요.',
      continueBtn: '비밀번호 페이지로 이동',
      skipBtn: '비밀번호 페이지로 건너뛰기',
      switchLangHint: '여기서 언어를 바꿀 수 있어요 · ID / EN / ZH',
    },
    hero: {
      bornLabel: (date) => `출생 ${date}`,
      fromLabel: (sender) => `From. ${sender}`,
      readLetter: '편지 읽기',
      viewAlbum: '추억 앨범 보기',
      summaryAge: '빛나는 나이',
      summaryPhotos: '간직한 사진',
      summaryTimeline: '함께한 계절',
      summaryQuiz: '추억 퀴즈',
    },
    countdown: {
      arrivedBadge: '특별한 날이 찾아왔어요',
      badge: '생일 카운트다운',
      arrivedTitle: (age, name) => `${age}번째 생일을 축하해요, ${name}`,
      arrivedSub: '오늘과 앞으로 다가올 모든 날이 따스한 사랑과 평온으로 가득하길 바라요.',
      subtitle: (age, name, date) => `${name}의 ${age}번째 생일까지 · ${date}`,
      days: '일',
      hours: '시간',
      minutes: '분',
      seconds: '초',
      rundownTitle: '특별한 날 일정',
      rundownSubtitle: '당신을 위해 정성껏 준비한 작은 계획이에요',
    },
    letter: {
      badge: '디지털 편지',
    },
    gallery: {
      badge: '추억 앨범',
      title: '사진 속에 담긴 이야기',
      subtitle: '사진을 눌러 크게 감상하고, 그날의 따뜻한 이야기를 읽어 보세요.',
      emptyCategory: (sender) => `아직 이 카테고리에 사진이 없어요. ${sender}이(가) 오너 전용에서 추가할 수 있어요.`,
      closeModalAria: '전체 화면 닫기',
      prevAria: '이전 사진',
      nextAria: '다음 사진',
      viewAll: (count) => `전체 보기 (${count}장)`,
      showLess: '간단히 보기',
    },
    timeline: {
      badge: '시간의 여정',
      title: '의미 있는 시간의 발자취',
      subtitle: '나비가 아름다운 과정을 거쳐 날아오르듯, 당신의 모든 순간도 가장 빛나는 모습으로 피어나고 있어요.',
      empty: (sender) => `아직 기록된 여정이 없어요. ${sender}이(가) 오너 전용에서 추가할 수 있어요.`,
      prev: '이전',
      next: '다음',
      phaseLabel: (idx, total, stage) => `단계 ${idx} / ${total}${stage ? ` · ${stage}` : ''}`,
      selectAria: (idx, title) => `${idx}단계 선택 ${title}`,
      stages: ['알', '애벌레', '번데기', '나비'],
    },
    quiz: {
      badge: '추억 퀴즈',
      title: '작은 퀴즈 & 기억 맞추기',
      subtitle: '우리의 이야기에 담긴 가벼운 퀴즈를 풀거나 카드 짝 맞추기 게임을 즐겨 보세요.',
      modeAria: '게임 선택',
      modeQuiz: '추억 퀴즈',
      modeMemory: '카드 맞추기',
      empty: (sender) => `아직 등록된 퀴즈가 없어요. ${sender}이(가) 오너 전용에서 추가할 수 있어요.`,
      progress: (step, total) => `${total}문제 중 ${step}번째`,
      scoreLabel: (score) => `점수 ${score}`,
      correctTitle: '정말 정확하게 기억하고 있어요',
      wrongTitle: (sender) => `${sender}의 다정한 메모`,
      seeResult: '결과 보기',
      next: '다음',
      resultEyebrow: '최종 결과',
      perfectMsg: (sender) => `만점이에요! ${sender}이(가) 남긴 작은 기억들까지 모두 소중히 간직해 주었네요.`,
      goodMsg: '정말 멋져요. 거의 모든 순간을 기억하고 있네요. 함께해 줘서 고마워요.',
      lowMsg: '괜찮아요. 추억은 다시 꺼내 나누며 더 깊어지니까요. 이제 생일 케이크로 이동해 볼까요?',
      toCake: '소원과 선물 보러 가기',
      retry: '다시 풀기',
    },
    memory: {
      pairs: '짝',
      moves: '시도',
      time: '시간',
      shuffle: '다시 섞기',
      photoNote: '오너 전용에 사진을 추가하면 앨범 사진으로 자동 표시됩니다.',
      wonTitle: '모든 짝을 찾았어요!',
      wonSummary: (moves, clock) => `${moves}번의 시도와 ${clock} 만에 완성했어요. 기억력이 정말 뛰어나네요.`,
      toCake: '소원과 선물 보러 가기',
      playAgain: '다시 하기',
      hiddenCardAria: '뒤집힌 카드',
      motifs: {
        heart: '사랑',
        flower: '벚꽃',
        cake: '케이크',
        gift: '선물',
        music: '멜로디',
        star: '별',
        sun: '햇살',
      },
    },
    cake: {
      badge: '촛불 끄기',
      wishBadge: '소원 빌기',
      title: '눈을 감고 소원을 빌어 보세요',
      subtitle: (age) => `불꽃을 터치하거나 손가락으로 쓸어 ${age}번째 생일 촛불을 꺼 보세요.`,
      previewTitle: (age) => `3D 케이크 미리보기 · ${age}살`,
      previewHint: '드래그하거나 확대해 디테일을 감상해 보세요. 불꽃을 누르면 바로 꺼집니다.',
      close: '닫기',
      candlesOut: (blown, total) => `${blown} / ${total}개 꺼짐`,
      relight: '다시 켜기',
      zoomOutAria: '케이크 축소',
      zoomInAria: '케이크 확대',
      resetAria: '시점 초기화',
      previewBtn: '확대 보기',
      blowAllBtn: '촛불 모두 끄기',
      blowBtn: '촛불 끄기',
      allOutPreview: '모든 촛불이 꺼졌어요. 창을 닫고 소원을 남겨 주세요.',
      allOutBanner: (name) => `생일 축하해요, ${name}. 이제 아래에 소원을 적어 주세요.`,
      canvasAria: (age, name) => `${name}의 ${age}번째 생일 케이크`,
      wishSavedTitle: '소원이 소중히 저장되었어요',
      wishSavedBody: (age, sender) => `${age}살의 바람들이 하나씩 아름답게 이루어지길 바랍니다. 오너 전용에서 ${sender}만 읽을 수 있어요.`,
      writeAgain: '다른 소원 쓰기',
      wishLabel: '생일 소원 남기기',
      wishPrivacy: (sender) => `둘만의 작은 비밀 이곳의 글은 ${sender}만 볼 수 있어요.`,
      wishPlaceholder: (age) => `${age}번째 해에 이루고 싶은 소원을 적어 보세요...`,
      charCount: (count) => `${count} / 1200자`,
      blowFirstHint: '먼저 촛불을 끄면 더욱 특별해요',
      wishRequired: '먼저 소원을 적어 주세요.',
      wishErrorFallback: '아직 저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      saving: '저장 중...',
      sendWish: '소원 저장하기',
      giftAria: '인터랙티브 3D 선물 상자',
      giftHintClosed: '드래그해서 회전 · 상자를 눌러 선물을 열어보세요',
      giftHintOpen: '열렸어요! 다시 눌러 닫을 수 있어요',
      giftOpenBtn: '3D 선물 열기',
      giftCloseBtn: '선물 닫기',
    },
    music: {
      fallbackTitle: '생일 오르골',
      fallbackArtist: '잔잔한 선율',
      modes: {
        musicbox: '오르골',
        mp3: '오디오',
        spotify: 'Spotify',
        youtube: 'YouTube',
      },
      replayError: '음악을 시작하려면 재생 버튼을 한 번 더 눌러 주세요.',
      fileError: '오디오 파일을 재생할 수 없습니다.',
      fileMissingFallback: '음원 파일을 찾을 수 없어 생일 오르골을 대신 재생 중이에요. 오너 전용에서 다시 업로드할 수 있어요.',
      collapseAria: '음악 플레이어 접기',
      prevAria: '이전 곡',
      nextAria: '다음 곡',
      playAria: '재생',
      pauseAria: '일시정지',
      muteAria: '음소거',
      unmuteAria: '소리 켜기',
      openListAria: '재생목록 열기',
      closeListAria: '재생목록 닫기',
      nowPlaying: '재생 중',
    },
    footer: {
      title: (age, name) => `${age}번째 생일을 축하해요, ${name}`,
      madeWithLove: (sender, date) => `${sender}이(가) 사랑을 담아 만듦 · ${date}`,
    },
  },
  zh: {
    common: {
      loadingPage: '正在为你准备这份心意...',
      waitMoment: '请稍等片刻。',
      loadErrorTitle: '暂时无法加载页面',
      loadErrorDesc: '网络连接暂时中断。',
      retry: '重试',
      adminSpace: '仅限主人',
      closeEnvelope: '合上信封',
      all: '全部',
      languageAria: '选择语言',
    },
    nav: {
      forRecipient: (name) => `致 ${name}`,
      letter: '信笺',
      gallery: '相册',
      timeline: '旅程',
      quiz: '问答',
      wish: '心愿',
      playMusic: '播放音乐',
      pauseMusic: '暂停音乐',
      menuAria: '导航菜单',
    },
    landing: {
      birthdayFrom: (age, sender) => `${age}岁生日 · 来自 ${sender}`,
      eyebrow: (name) => `献给 ${name} 的心意`,
      headline: '一封真诚的信，正在这里静候你拆启。',
      lockedTitle: '此页面已由秘密暗号温柔守护',
      hintPrefix: '提示',
      codeLabel: '秘密暗号',
      codePlaceholder: '请输入暗号',
      codeRequired: '请先输入秘密暗号。',
      codeInvalid: '暗号不太对，请再试一次。',
      verifying: '验证中...',
      unlockPage: '开启页面',
      openingBtn: '正在拆开信封...',
      openBtn: '拆开信封',
      envelopeHint: '轻触信封，开启这段为你而写的温柔旋律。',
      footerMadeBy: (sender, recipient) => `由 ${sender} 真挚写给 ${recipient}`,
      preludeGreeting: (name) => `欢迎你，${name}`,
      preludeAge: (age) => `致你灿烂的第 ${age} 岁。`,
      preludeMessage: '在喧嚣的新年之初，我为你留存了这一隅安静的小角落，只愿你在未来的每一步，都能记得自己有多么珍贵。',
      preludeCta: '开启信封',
    },
    maze: {
      eyebrow: 'Follow the Butterfly',
      instruction: (name) => `${name}，引导蝴蝶穿过花园迷宫，寻找最后一朵花吧。`,
      hint: '轻触并拖动（或使用方向键）引导蝴蝶飞行。',
      blooms: (count, total) => `已绽放 ${count}/${total} 朵`,
      reset: '重新开始',
      canvasAria: 'Follow the Butterfly 花园迷宫',
      wonScript: (name) => `最后一朵花已绽放，${name}！`,
      wonMessage: '通往秘密生日页面的门已为你开启。',
      continueBtn: '前往密码页',
      skipBtn: '直接前往密码页',
      switchLangHint: '点击这里切换语言 · ID / EN / KO',
    },
    hero: {
      bornLabel: (date) => `生于 ${date}`,
      fromLabel: (sender) => `来自 ${sender}`,
      readLetter: '阅读信笺',
      viewAlbum: '浏览回忆相册',
      summaryAge: '璀璨芳华',
      summaryPhotos: '珍藏瞬间',
      summaryTimeline: '时光篇章',
      summaryQuiz: '回忆问答',
    },
    countdown: {
      arrivedBadge: '特别的日子已经到来',
      badge: '生日倒计时',
      arrivedTitle: (age, name) => `${age}岁生日快乐，${name}`,
      arrivedSub: '愿今天以及往后的每一天，都充满温柔的爱意与宁静的喜悦。',
      subtitle: (age, name, date) => `距离 ${name} 的${age}岁生日 · ${date}`,
      days: '天',
      hours: '时',
      minutes: '分',
      seconds: '秒',
      rundownTitle: '特别日行程安排',
      rundownSubtitle: '为你用心准备的小小安排',
    },
    letter: {
      badge: '电子信笺',
    },
    gallery: {
      badge: '回忆相册',
      title: '照片与背后的故事',
      subtitle: '轻点每张照片即可放大浏览，细读藏在画面里的温柔故事。',
      emptyCategory: (sender) => `此分类暂时还没有照片，${sender} 可以在仅限主人添加。`,
      closeModalAria: '关闭大图预览',
      prevAria: '上一张照片',
      nextAria: '下一张照片',
      viewAll: (count) => `查看全部 (${count}张照片)`,
      showLess: '收起照片',
    },
    timeline: {
      badge: '时光旅程',
      title: '意义非凡的时光印记',
      subtitle: '如同蝴蝶经历漫长而温柔的蜕变，人生的每一步都在引你走向更好的自己。',
      empty: (sender) => `暂时还没有时光记录，${sender} 可以在仅限主人添加。`,
      prev: '上一章',
      next: '下一章',
      phaseLabel: (idx, total, stage) => `第 ${idx} / ${total} 阶段${stage ? ` · ${stage}` : ''}`,
      selectAria: (idx, title) => `选择第 ${idx} 阶段 ${title}`,
      stages: ['蝶卵', '毛虫', '蝶蛹', '蝴蝶'],
    },
    quiz: {
      badge: '回忆问答',
      title: '小小问答与翻牌记忆',
      subtitle: '来试试关于我们故事的小问答，或是挑战浪漫的配对翻牌游戏。',
      modeAria: '选择游戏',
      modeQuiz: '回忆问答',
      modeMemory: '翻牌配对',
      empty: (sender) => `暂时还没有问答题目，${sender} 可以在仅限主人添加。`,
      progress: (step, total) => `第 ${step} 题，共 ${total} 题`,
      scoreLabel: (score) => `得分 ${score}`,
      correctTitle: '答得真好，你都记得呢',
      wrongTitle: (sender) => `来自 ${sender} 的温柔小记`,
      seeResult: '查看结果',
      next: '下一题',
      resultEyebrow: '最终得分',
      perfectMsg: (sender) => `满分！谢谢你如此用心地记住 ${sender} 留下的每一个细节。`,
      goodMsg: '真棒，几乎全都答对了。感谢你一直珍藏着这些美好瞬间。',
      lowMsg: '没关系呀，回忆本来就是用来一起重温的。让我们继续去吹生日蜡烛吧。',
      toCake: '前往心愿与礼物',
      retry: '再玩一次',
    },
    memory: {
      pairs: '配对',
      moves: '步数',
      time: '用时',
      shuffle: '重新洗牌',
      photoNote: '在仅限主人添加照片后，这里会自动使用相册中的真实照片。',
      wonTitle: '所有配对都找到了',
      wonSummary: (moves, clock) => `共用 ${moves} 步、耗时 ${clock} 完成。你的记忆真的很温柔细腻。`,
      toCake: '前往心愿与礼物',
      playAgain: '再玩一次',
      hiddenCardAria: '未翻开的卡片',
      motifs: {
        heart: '爱意',
        flower: '樱花',
        cake: '蛋糕',
        gift: '礼物',
        music: '旋律',
        star: '星光',
        sun: '暖阳',
      },
    },
    cake: {
      badge: '吹蜡烛',
      wishBadge: '许下心愿',
      title: '闭上双眼，许下心愿',
      subtitle: (age) => `轻点烛火、滑动屏幕或点击下方按钮，吹灭属于你的${age}岁生日蜡烛。`,
      previewTitle: (age) => `3D 蛋糕预览 · ${age}岁`,
      previewHint: '拖动旋转或缩放查看精致细节，轻点火焰即可直接吹灭蜡烛。',
      close: '关闭',
      candlesOut: (blown, total) => `已吹灭 ${blown} / ${total} 支`,
      relight: '重新点燃',
      zoomOutAria: '缩小蛋糕',
      zoomInAria: '放大蛋糕',
      resetAria: '重置视角',
      previewBtn: '放大预览',
      blowAllBtn: '吹灭全部蜡烛',
      blowBtn: '吹灭蜡烛',
      allOutPreview: '所有蜡烛都已吹灭，关闭预览即可写下你的生日心愿。',
      allOutBanner: (name) => `生日快乐，${name}。现在在下方写下你最美好的心愿吧。`,
      canvasAria: (age, name) => `献给 ${name} 的${age}岁生日蛋糕`,
      wishSavedTitle: '你的心愿已妥善珍藏',
      wishSavedBody: (age, sender) => `愿你在${age}岁写下的每一个心愿都能温柔实现。只有 ${sender} 可以在仅限主人阅读。`,
      writeAgain: '再写一个心愿',
      wishLabel: '写下你的生日心愿',
      wishPrivacy: (sender) => `属于我们的小秘密 只有 ${sender} 能看见你写下的文字。`,
      wishPlaceholder: (age) => `写下你对${age}岁这一年的期盼与心愿...`,
      charCount: (count) => `${count} / 1200 字`,
      blowFirstHint: '先吹灭上方的蜡烛，仪式感会更完整哦',
      wishRequired: '请先写下你的心愿。',
      wishErrorFallback: '心愿暂时未能保存，请稍后再试。',
      saving: '正在保存...',
      sendWish: '珍藏心愿',
      giftAria: '互动 3D 礼盒',
      giftHintClosed: '拖动旋转 · 点击礼盒开启惊喜',
      giftHintOpen: '已打开！再次点击即可合上盒盖',
      giftOpenBtn: '打开 3D 礼盒',
      giftCloseBtn: '合上礼盒',
    },
    music: {
      fallbackTitle: '生日八音盒',
      fallbackArtist: '轻柔旋律',
      modes: {
        musicbox: '八音盒',
        mp3: '音频',
        spotify: 'Spotify',
        youtube: 'YouTube',
      },
      replayError: '请再点击一次播放键开始音乐。',
      fileError: '无法播放此音频文件。',
      fileMissingFallback: '未找到音频文件，已自动切换为生日八音盒。可在仅限主人重新上传。',
      collapseAria: '收起播放器',
      prevAria: '上一首',
      nextAria: '下一首',
      playAria: '播放',
      pauseAria: '暂停',
      muteAria: '静音',
      unmuteAria: '取消静音',
      openListAria: '打开歌单',
      closeListAria: '关闭歌单',
      nowPlaying: '播放中',
    },
    footer: {
      title: (age, name) => `${age}岁生日快乐，${name}`,
      madeWithLove: (sender, date) => `由 ${sender} 倾心献上 · ${date}`,
    },
  },
};

const ID_MONTHS: Record<string, { num: number; en: string }> = {
  januari: { num: 1, en: 'January' },
  februari: { num: 2, en: 'February' },
  maret: { num: 3, en: 'March' },
  april: { num: 4, en: 'April' },
  mei: { num: 5, en: 'May' },
  juni: { num: 6, en: 'June' },
  juli: { num: 7, en: 'July' },
  agustus: { num: 8, en: 'August' },
  september: { num: 9, en: 'September' },
  oktober: { num: 10, en: 'October' },
  november: { num: 11, en: 'November' },
  desember: { num: 12, en: 'December' },
};

export function localizeDateLabel(label: string, lang: Language): string {
  if (lang === 'id' || !label) return label;
  const trimmed = label.trim();
  const fullMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (fullMatch) {
    const [, day, monthRaw, year] = fullMatch;
    const m = ID_MONTHS[monthRaw.toLowerCase()];
    if (m) {
      if (lang === 'en') return `${m.en} ${day}, ${year}`;
      if (lang === 'ko') return `${year}년 ${m.num}월 ${day}일`;
      if (lang === 'zh') return `${year}年${m.num}月${day}日`;
    }
  }
  const shortMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+)$/);
  if (shortMatch) {
    const [, day, monthRaw] = shortMatch;
    const m = ID_MONTHS[monthRaw.toLowerCase()];
    if (m) {
      if (lang === 'en') return `${m.en} ${day}`;
      if (lang === 'ko') return `${m.num}월 ${day}일`;
      if (lang === 'zh') return `${m.num}月${day}日`;
    }
  }
  return trimmed;
}

export function localizePrivacyHint(hint: string, lang: Language, recipientName: string): string {
  if (lang === 'id' || !hint) return hint;
  const trimmed = hint.trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes('tanggal lahir') || lower.includes('tgl lahir') || lower.includes('ulang tahun')) {
    const hasFormat = lower.includes('ddmmyyyy');
    const exampleMatch = trimmed.match(/\b(\d{8})\b/);
    const example = exampleMatch ? exampleMatch[1] : '';
    if (lang === 'en') {
      const base = `${recipientName}'s birthday`;
      if (hasFormat && example) return `${base} (DDMMYYYY format, e.g. ${example})`;
      if (hasFormat) return `${base} (DDMMYYYY format)`;
      return base;
    }
    if (lang === 'ko') {
      const base = `${recipientName}의 생일`;
      if (hasFormat && example) return `${base} (DDMMYYYY 형식, 예 ${example})`;
      if (hasFormat) return `${base} (DDMMYYYY 형식)`;
      return base;
    }
    const base = `${recipientName} 的生日`;
    if (hasFormat && example) return `${base} (DDMMYYYY 格式，例如 ${example})`;
    if (hasFormat) return `${base} (DDMMYYYY 格式)`;
    return base;
  }
  return trimmed;
}

export function localizeLetter(letter: LetterContent, lang: Language): LetterContent {
  if (lang === 'id') return letter;
  const { recipientName: r, senderName: s, age } = letter;
  const birth = localizeDateLabel(letter.birthDateLabel, lang);
  const celeb = localizeDateLabel(letter.celebrationDateLabel, lang);

  if (lang === 'en') {
    return {
      ...letter,
      birthDateLabel: birth,
      celebrationDateLabel: celeb,
      envelopeSubtitle: `A heartfelt letter and small sanctuary of memories, written with all my love to celebrate twenty years of your light in this world.`,
      heroTitle: `Happy ${age}th Birthday, ${r}.`,
      heroSubtitle: `On the very first morning of a brand-new year, while the world celebrates the turning of the clock, let me celebrate something far more precious: you, every gentle mile you have walked, and all the grace that blooms beside you.`,
      letterHeading: `For ${r}, Turning Twenty`,
      letterGreeting: `Dearest ${r},`,
      letterBody: `It feels almost surreal how softly time has carried us here, and today you step into twenty. Ever since January 1, 2007, this world has held a kinder reason to smile because on the opening day of a new year, someone as warm and gentle as you arrived to brighten it.\n\nThank you, ${r}, for every quiet kindness you offer without ever thinking twice. Thank you for the way you truly listen, for the laughter that softens the weight of exhausting days, and for the sincerity that makes everyone near you feel safe to simply be themselves.\n\nI gathered this little corner of the internet as a quiet home for our shared memories. Photographs we treasured, songs that soothe a tired heart, and stories far too precious to leave fading in passing days. Whenever you miss this chapter, or whenever the world feels too heavy to carry alone, return here and remember how deeply cherished you are.\n\nStepping into twenty, I do not only pray for every dream in your heart to come true. I also pray that your body stays healthy, your mind rests in peace, your choices lead you gently forward, and your courage stays steady even when the path ahead is still unfolding. Please never forget to pause, care tenderly for yourself, and celebrate the quiet victories you so often overlook.\n\nHappy ${age}th birthday, ${r}. May this year and all the seasons after it greet you with gentle love, generous blessings, sincere companions, and the kind of happiness that chooses to stay.`,
      letterClosing: 'With all my love and deepest prayers,',
      closingQuote: `While the world welcomes the first dawn of a new year, my heart chooses to celebrate you today, tomorrow, and through every quiet season still awaiting us.`,
    };
  }
  if (lang === 'ko') {
    return {
      ...letter,
      birthDateLabel: birth,
      celebrationDateLabel: celeb,
      envelopeSubtitle: `세상에 빛으로 와 준 당신의 스무 해를 축하하며, 진심 어린 사랑으로 눌러 쓴 편지와 작은 추억의 공간입니다.`,
      heroTitle: `${age}번째 생일을 진심으로 축하해요, ${r}.`,
      heroSubtitle: `새해가 시작되는 가장 첫날, 온 세상이 새로운 시간을 맞이할 때 나는 그보다 훨씬 소중한 당신의 존재와 지금까지 걸어온 모든 발자취를 축하하고 싶어요.`,
      letterHeading: `스무 살을 맞이한 ${r}에게`,
      letterGreeting: `가장 아끼는 ${r}에게,`,
      letterBody: `시간이 참 빠르게 흘러 어느덧 당신이 ${age}번째 생일을 맞이하게 되었네요. 2007년 1월 1일, 새해가 열리는 그 특별한 아침에 이토록 따뜻하고 다정한 사람이 세상에 찾아와 주었다는 사실이 언제나 감사하게 느껴집니다.\n\n특별하다고 생각지도 못한 채 건네준 작은 배려들 하나하나에 진심으로 고마워요. 이야기를 깊이 들어 주는 다정한 시선, 길고 지친 하루의 피로를 단숨에 녹여 주는 웃음, 그리고 곁에 있는 사람까지 편안하게 만드는 당신의 진심 덕분에 수많은 날이 더 따뜻해졌습니다.\n\n사진과 잔잔한 노래, 그리고 기억 속에만 두기엔 너무 아까운 이야기들을 이곳에 고이 모아 두었습니다. 문득 오늘이 그리워지거나 마음이 조금 무거워지는 날에는 언제든 다시 이곳을 열어, 당신이 얼마나 소중한 사람인지 떠올려 주었으면 좋겠어요.\n\n스무 살의 새로운 문턱에서 당신의 모든 꿈이 이루어지길 바라는 마음을 넘어, 언제나 몸과 마음이 건강하고, 어떤 선택 앞에서도 평온하며, 아직 보이지 않는 길 위에서도 스스로를 믿을 수 있는 용기가 늘 곁에 있기를 기도합니다. 지칠 때는 충분히 쉬어 가고, 작은 기쁨들도 아낌없이 축하해 주길 바라요.\n\n${age}번째 생일을 진심으로 축하해요, ${r}. 올해와 앞으로 이어질 모든 계절마다 부드러운 사랑과 넉넉한 행복, 그리고 진심을 나누는 좋은 인연들이 오래도록 당신 곁에 머물기를 바랍니다.`,
      letterClosing: '온 마음을 다한 사랑과 기도를 담아,',
      closingQuote: `세상이 새해의 첫 아침을 맞이하는 날, 내 마음은 오늘도 내일도 그리고 앞으로의 모든 시간 속에서 당신을 축하합니다.`,
    };
  }
  return {
    ...letter,
    birthDateLabel: birth,
    celebrationDateLabel: celeb,
    envelopeSubtitle: `一封真诚的信笺与一隅安静的回忆角落，倾注满心爱意，献给来到这个世界二十年的你。`,
    heroTitle: `${age}岁生日快乐，${r}。`,
    heroSubtitle: `在新年伊始的这一天，当世界都在庆祝时间更迭时，请允许我庆祝更珍贵的一切，庆祝你，庆祝你走过的每一步温柔历程，以及与你一同悄然盛开的美好。`,
    letterHeading: `致二十岁的 ${r}`,
    letterGreeting: `我最珍爱的 ${r}`,
    letterBody: `时间似乎总在不经意间悄然流逝，转眼间，今天的你已经迎来了美好的二十岁。自2007年1月1日起，这个世界便多了一个微笑的理由，因为在新年的第一天，如此温暖而温柔的你，带着光芒来到了这里。\n\n谢谢你，${r}，谢谢你那些从未刻意却总能打动人心的微小善意。谢谢你每一次真诚的倾听，谢谢你轻盈而温暖的笑声抚平了漫长日子的疲惫，也谢谢你的纯粹，让身边的每一个人都能安心做回真实的自己。\n\n我用心筑起了这个小小角落，作为存放我们点滴回忆的港湾。有曾定格下的光影，有温柔舒缓的旋律，也有许多舍不得只留在记忆里的话语。往后无论何时想念今天，或是觉得世界有些沉重难以独自承受时，都请回到这里，记得自己是多么被珍视着。\n\n步入二十岁的旅程，我不仅祈愿你心底藏着的每一个梦想都能如愿绽放，更祈愿你身体平安健康，内心常保宁静，在每一次选择面前都能坚定从容，即便前路尚未完全清晰，也依然拥有相信自己的勇气。请别忘了在疲惫时停下来好好休息，温柔地照顾自己，也为每一个微小的成就而欣喜。\n\n祝你${age}岁生日快乐，${r}。愿今年以及往后的每一季，都让你遇见温柔的爱意、丰盈的祝福、真诚的同行者，以及愿意长久停留在你心里的幸福。`,
    letterClosing: '怀着满心的爱意与最深的祝愿，',
    closingQuote: `当世界都在迎接新年的第一缕晨光，我的心选择庆祝你的存在。今天、明天，以及往后所有静待我们的时光。`,
  };
}

export function localizeGallery(items: GalleryItem[], lang: Language, recipientName: string): GalleryItem[] {
  if (lang === 'id') return items;
  const map = buildGalleryTranslations(lang, recipientName);
  return items.map((item) => {
    const localizedCategory = translateCategory(item.category, lang);
    if (item.customEdited) {
      return { ...item, category: localizedCategory };
    }
    const tr = map[item.id];
    return tr ? { ...item, ...tr, category: localizedCategory } : { ...item, category: localizedCategory };
  });
}

export function localizeTimeline(items: TimelineItem[], lang: Language, recipientName: string): TimelineItem[] {
  if (lang === 'id') return items;
  const presets: Record<Exclude<Language, 'id'>, Record<string, Pick<TimelineItem, 'dateLabel' | 'title' | 'description'>>> = {
    en: {
      'tl-1': {
        dateLabel: 'January 1, 2007 · Egg',
        title: 'The Beginning of a Beautiful Story',
        description: 'Like a delicate egg cradling precious new life, January 1, 2007 marked your arrival into the world. That opening morning of a brand-new year became the quiet start of so much hope, laughter, and kindness that would touch the lives around you, including mine, forever grateful to have crossed paths with yours.',
      },
      'tl-2': {
        dateLabel: 'When We First Met · Caterpillar',
        title: 'Two Stories Slowly Finding Each Other',
        description: 'Like a small caterpillar meeting the warmth of morning light, everything began with the simplest step. A brief introduction softly blossomed into unhurried conversations, genuine laughter, quiet understanding, and a closeness neither of us could have planned.',
      },
      'tl-3': {
        dateLabel: 'Favorite Memories · Chrysalis & Growth',
        title: 'Little Things That Quietly Became Everything',
        description: 'Like quiet growth unfolding inside a chrysalis, every moment we shared shaped something deeply meaningful. From small thoughtful gestures to stories whispered at the end of long days, they might appear ordinary to the world, yet they are the warmest memories I would gladly live again.',
      },
      'tl-4': {
        dateLabel: 'January 1, 2027 · Butterfly',
        title: 'Soaring Gracefully Into Twenty',
        description: `After a long and gentle season of growing, it is finally time for those luminous wings to open wide. Happy 20th birthday, ${recipientName}. May every step ahead be held in peace, every sincere prayer find its answer, and may you always have the courage to fly as far as your heart dreams.`,
      },
    },
    ko: {
      'tl-1': {
        dateLabel: '2007년 1월 1일 · 알',
        title: '아름다운 이야기의 시작',
        description: '소중한 새 생명을 품은 작은 알처럼, 2007년 1월 1일 당신이 이 세상에 찾아왔습니다. 새해가 열리는 그 아침은 수많은 희망과 웃음, 그리고 주변을 따뜻하게 비출 선함의 시작이었고, 나는 그런 당신을 만나게 된 것을 언제나 감사하게 여깁니다.',
      },
      'tl-2': {
        dateLabel: '처음 만난 날 · 애벌레',
        title: '천천히 서로를 알아본 두 이야기',
        description: '아침 햇살의 온기를 처음 마주한 작은 애벌레처럼, 우리의 모든 순간도 가장 소박한 첫걸음에서 시작되었습니다. 짧은 인사가 편안한 대화가 되고, 진심 어린 웃음과 이해, 그리고 계획하지 않았던 따뜻한 인연으로 피어났죠.',
      },
      'tl-3': {
        dateLabel: '가장 아끼는 기억 · 번데기와 성장',
        title: '조용히 소중해져 버린 작은 순간들',
        description: '고요한 번데기 안에서 아름다운 변화가 준비되듯, 함께 나눈 모든 시간은 깊은 의미를 남겼습니다. 작은 배려부터 하루 끝에 나눈 소소한 이야기까지, 세상 눈에는 평범해 보일지 몰라도 내게는 언제든 다시 꺼내어 살고 싶은 가장 따뜻한 기억입니다.',
      },
      'tl-4': {
        dateLabel: '2027년 1월 1일 · 나비',
        title: '우아하게 날아오르는 스무 살',
        description: `긴 성장의 계절을 지나 이제 그 아름다운 날개를 활짝 펼칠 시간이에요. 스무 번째 생일을 진심으로 축하해요, ${recipientName}. 앞으로 내딛는 모든 걸음에 평온이 함께하고, 진심 어린 모든 기도가 응답받으며, 마음이 꿈꾸는 곳 어디로든 자유롭게 날아오르기를 바랍니다.`,
      },
    },
    zh: {
      'tl-1': {
        dateLabel: '2007年1月1日 · 蝶卵',
        title: '一段美好故事的序章',
        description: '如同轻捧新生的珍贵蝶卵，2007年1月1日，你悄然来到了这个世界。那新年伊始的清晨，成为了无数希望、笑声与温暖的起点；而我也无比感激，曾有幸在生命中与你相遇。',
      },
      'tl-2': {
        dateLabel: '初次相遇 · 毛虫',
        title: '两段故事悄然彼此靠近',
        description: '恰如初遇晨光温热的毛虫，一切都始于最简单的一步。短暂的问候渐渐生长为舒心的长谈、真诚的笑声、默契的理解，以及那份未曾预料却格外温暖的羁绊。',
      },
      'tl-3': {
        dateLabel: '珍藏回忆 · 蝶蛹与蜕变',
        title: '悄然变得无比珍贵的小事',
        description: '仿佛蝶蛹里安静却充满意义的成长，我们共同走过的每个瞬间都在悄悄织就动人的记忆。从细微的关怀到日暮时分的话语，在旁人眼中或许平凡，却是我最愿一次次重温的温暖。',
      },
      'tl-4': {
        dateLabel: '2027年1月1日 · 蝴蝶',
        title: '优雅飞向你的二十岁',
        description: `历经漫长而温柔的成长，终于到了舒展那双美丽翅膀的时刻。二十岁生日快乐，${recipientName}。愿未来的每一步都被安宁拥抱，愿每一个真诚的祈愿都得到回应，愿你永远拥有飞往心之所向的勇气。`,
      },
    },
  };

  const map = presets[lang];
  return items.map((item) => {
    const tr = map[item.id];
    return tr ? { ...item, ...tr } : item;
  });
}

export function localizeQuiz(questions: QuizQuestion[], lang: Language, recipientName: string): QuizQuestion[] {
  if (lang === 'id') return questions;
  const map = buildQuizTranslations(lang, recipientName);
  return questions.map((q) => {
    if (q.customEdited) return q;
    const tr = map[q.id];
    return tr ? { ...q, ...tr } : q;
  });
}

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: TranslationDict;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  t: DICTIONARIES.en,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang: setLangState,
      t: DICTIONARIES[lang],
    }),
    [lang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
