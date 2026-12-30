import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import type {
  AdminOverviewData,
  CountdownConfig,
  GalleryItem,
  LetterContent,
  MusicConfig,
  MusicMode,
  MusicTrack,
  PublicBirthdayContent,
  QuizQuestion,
  TimelineItem,
  WishEntry,
} from '../types';
import { DEFAULT_SEED_DATA, OWNER_EMAIL, type SeedMeta } from './defaultSeedData';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

const MAX_GALLERY_READ = 200;
const MAX_TIMELINE_READ = 50;
const MAX_QUIZ_READ = 100;
const MAX_MUSIC_READ = 20;
const MAX_WISHES_READ = 200;

function safeStr(val: unknown, max: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, max);
}

function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`.slice(0, 120);
}

function formatTimestamp(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

export async function hashPrivacyCode(code: string): Promise<string> {
  const normalized = `sheril-bday:${code.trim().toLowerCase()}`;
  const data = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isOwnerEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === OWNER_EMAIL;
}

export function parseSpotifyEmbed(rawUrl: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname !== 'open.spotify.com') return undefined;
    const match = parsed.pathname.match(/\/(track|album|playlist)\/([a-zA-Z0-9]+)/);
    if (!match) return undefined;
    return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`;
  } catch {
    return undefined;
  }
}

export function parseYouTubeEmbed(rawUrl: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl);
    let videoId = '';
    if (parsed.hostname === 'youtu.be') {
      videoId = parsed.pathname.replace('/', '').trim();
    } else if (
      parsed.hostname === 'www.youtube.com' ||
      parsed.hostname === 'youtube.com' ||
      parsed.hostname === 'music.youtube.com'
    ) {
      videoId = parsed.searchParams.get('v') || '';
      if (!videoId && parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.slice('/embed/'.length);
      }
      if (!videoId && parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.slice('/shorts/'.length);
      }
    }
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return undefined;
    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`;
  } catch {
    return undefined;
  }
}

function isSafeMediaUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return !url.startsWith('//');
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function readSiteMeta(): Promise<SeedMeta> {
  const path = 'site/meta';
  try {
    const snap = await getDoc(doc(db, 'site', 'meta'));
    if (!snap.exists()) return DEFAULT_SEED_DATA.meta;
    const d = snap.data();
    return {
      recipientName: safeStr(d.recipientName, 80) || DEFAULT_SEED_DATA.meta.recipientName,
      senderName: safeStr(d.senderName, 80) || DEFAULT_SEED_DATA.meta.senderName,
      age: typeof d.age === 'number' ? d.age : DEFAULT_SEED_DATA.meta.age,
      celebrationDateLabel:
        safeStr(d.celebrationDateLabel, 80) || DEFAULT_SEED_DATA.meta.celebrationDateLabel,
      privacyGateEnabled:
        typeof d.privacyGateEnabled === 'boolean'
          ? d.privacyGateEnabled
          : DEFAULT_SEED_DATA.meta.privacyGateEnabled,
      privacyGateHint:
        safeStr(d.privacyGateHint, 180) || DEFAULT_SEED_DATA.meta.privacyGateHint,
      privacyCodeHash:
        typeof d.privacyCodeHash === 'string' && d.privacyCodeHash
          ? d.privacyCodeHash
          : DEFAULT_SEED_DATA.meta.privacyCodeHash,
    };
  } catch (err) {
    console.warn('Fallback to default site meta:', err);
    return DEFAULT_SEED_DATA.meta;
  }
}

async function readLetter(): Promise<LetterContent> {
  try {
    const snap = await getDoc(doc(db, 'site', 'letter'));
    if (!snap.exists()) return DEFAULT_SEED_DATA.letter;
    const d = snap.data();
    return {
      ...DEFAULT_SEED_DATA.letter,
      recipientName: safeStr(d.recipientName, 80) || DEFAULT_SEED_DATA.letter.recipientName,
      senderName: safeStr(d.senderName, 80) || DEFAULT_SEED_DATA.letter.senderName,
      age: typeof d.age === 'number' ? d.age : DEFAULT_SEED_DATA.letter.age,
      birthDateLabel: safeStr(d.birthDateLabel, 80) || DEFAULT_SEED_DATA.letter.birthDateLabel,
      celebrationDateLabel:
        safeStr(d.celebrationDateLabel, 80) || DEFAULT_SEED_DATA.letter.celebrationDateLabel,
      envelopeSubtitle:
        safeStr(d.envelopeSubtitle, 500) || DEFAULT_SEED_DATA.letter.envelopeSubtitle,
      heroTitle: safeStr(d.heroTitle, 160) || DEFAULT_SEED_DATA.letter.heroTitle,
      heroSubtitle: safeStr(d.heroSubtitle, 1200) || DEFAULT_SEED_DATA.letter.heroSubtitle,
      letterHeading: safeStr(d.letterHeading, 160) || DEFAULT_SEED_DATA.letter.letterHeading,
      letterGreeting: safeStr(d.letterGreeting, 100) || DEFAULT_SEED_DATA.letter.letterGreeting,
      letterBody: safeStr(d.letterBody, 6000) || DEFAULT_SEED_DATA.letter.letterBody,
      letterClosing: safeStr(d.letterClosing, 120) || DEFAULT_SEED_DATA.letter.letterClosing,
      closingQuote: safeStr(d.closingQuote, 400) || DEFAULT_SEED_DATA.letter.closingQuote,
    };
  } catch (err) {
    console.warn('Fallback to default letter:', err);
    return DEFAULT_SEED_DATA.letter;
  }
}

async function readCountdown(): Promise<CountdownConfig> {
  try {
    const snap = await getDoc(doc(db, 'site', 'countdown'));
    if (!snap.exists()) return DEFAULT_SEED_DATA.countdown;
    const d = snap.data();
    return {
      targetIso: safeStr(d.targetIso, 40) || DEFAULT_SEED_DATA.countdown.targetIso,
      dateLabel: safeStr(d.dateLabel, 80) || DEFAULT_SEED_DATA.countdown.dateLabel,
      title: safeStr(d.title, 120),
      showRundown: false,
      rundown: [],
    };
  } catch (err) {
    console.warn('Fallback to default countdown:', err);
    return DEFAULT_SEED_DATA.countdown;
  }
}

export async function fetchGalleryCloud(): Promise<GalleryItem[]> {
  try {
    const q = query(collection(db, 'gallery'), orderBy('order', 'asc'), limit(MAX_GALLERY_READ));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_SEED_DATA.gallery;
    return snap.docs.map((docSnap, idx) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        kind: d.kind === 'video' ? 'video' : 'image',
        url: safeStr(d.url, 600),
        title: safeStr(d.title, 120) || 'Kenangan',
        caption: safeStr(d.caption, 280),
        story: safeStr(d.story, 2000),
        dateLabel: safeStr(d.dateLabel, 60) || 'Momen Spesial',
        category: safeStr(d.category, 40) || 'Bersama',
        order: typeof d.order === 'number' ? d.order : idx,
        createdAt: formatTimestamp(d.createdAt),
        motif: ['rose', 'envelope', 'camera', 'moon', 'spark', 'book'].includes(d.motif)
          ? d.motif
          : 'rose',
        customEdited: Boolean(d.customEdited),
      } satisfies GalleryItem;
    });
  } catch (err) {
    console.warn('Fallback to default gallery:', err);
    return DEFAULT_SEED_DATA.gallery;
  }
}

async function readTimeline(): Promise<TimelineItem[]> {
  try {
    const q = query(collection(db, 'timeline'), orderBy('order', 'asc'), limit(MAX_TIMELINE_READ));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_SEED_DATA.timeline;
    return snap.docs.map((docSnap, idx) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        dateLabel: safeStr(d.dateLabel, 60) || 'Tanggal Spesial',
        title: safeStr(d.title, 120) || 'Momen Penting',
        description: safeStr(d.description, 1000),
        imageUrl: safeStr(d.imageUrl, 600) || undefined,
        order: typeof d.order === 'number' ? d.order : idx,
      } satisfies TimelineItem;
    });
  } catch (err) {
    console.warn('Fallback to default timeline:', err);
    return DEFAULT_SEED_DATA.timeline;
  }
}

export async function fetchQuizCloud(): Promise<QuizQuestion[]> {
  try {
    const q = query(collection(db, 'quiz'), orderBy('order', 'asc'), limit(MAX_QUIZ_READ));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_SEED_DATA.quiz;
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const options = Array.isArray(d.options)
        ? d.options.map((o: unknown) => safeStr(o, 140)).filter(Boolean).slice(0, 4)
        : [];
      return {
        id: docSnap.id,
        question: safeStr(d.question, 300),
        options,
        correctIndex: Math.min(Math.max(0, Number(d.correctIndex) || 0), Math.max(0, options.length - 1)),
        rightFeedback: safeStr(d.rightFeedback, 300),
        wrongFeedback: safeStr(d.wrongFeedback, 300),
        customEdited: Boolean(d.customEdited),
      } satisfies QuizQuestion;
    });
  } catch (err) {
    console.warn('Fallback to default quiz:', err);
    return DEFAULT_SEED_DATA.quiz;
  }
}

export async function fetchMusicCloud(): Promise<MusicConfig> {
  try {
    const q = query(collection(db, 'music'), orderBy('order', 'asc'), limit(MAX_MUSIC_READ));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_SEED_DATA.music;
    const allowedModes: MusicMode[] = ['musicbox', 'mp3', 'spotify', 'youtube'];
    const tracks: MusicTrack[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const mode: MusicMode = allowedModes.includes(d.mode as MusicMode)
        ? (d.mode as MusicMode)
        : 'musicbox';
      const spotifyUrl = safeStr(d.spotifyUrl, 600);
      const youtubeUrl = safeStr(d.youtubeUrl, 600);
      return {
        id: docSnap.id,
        mode,
        title: safeStr(d.title, 120) || 'Lagu Spesial',
        artist: safeStr(d.artist, 120),
        mp3Url: safeStr(d.mp3Url, 600),
        spotifyUrl,
        youtubeUrl,
        spotifyEmbedUrl: parseSpotifyEmbed(spotifyUrl),
        youtubeEmbedUrl: parseYouTubeEmbed(youtubeUrl),
      };
    });
    return { tracks };
  } catch (err) {
    console.warn('Fallback to default music:', err);
    return DEFAULT_SEED_DATA.music;
  }
}

export async function fetchWishesCloud(): Promise<WishEntry[]> {
  if (!auth.currentUser || !isOwnerEmail(auth.currentUser.email)) return [];
  const path = 'wishes';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(MAX_WISHES_READ));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        author: safeStr(d.author, 80) || 'Sheril',
        message: safeStr(d.message, 2000),
        createdAt: formatTimestamp(d.createdAt),
        candlesBlown: typeof d.candlesBlown === 'number' ? d.candlesBlown : 0,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// --- Public API equivalents ---

export async function fetchPublicContentCloud(viewerUnlocked: boolean): Promise<PublicBirthdayContent> {
  const meta = await readSiteMeta();
  const locked = meta.privacyGateEnabled && !viewerUnlocked;
  const publicMeta = {
    recipientName: meta.recipientName,
    senderName: meta.senderName,
    age: meta.age,
    celebrationDateLabel: meta.celebrationDateLabel,
    privacyGateEnabled: meta.privacyGateEnabled,
    privacyGateHint: meta.privacyGateHint,
  };

  if (locked) {
    return { locked: true, meta: publicMeta };
  }

  const [letter, gallery, timeline, quiz, music, countdown] = await Promise.all([
    readLetter(),
    fetchGalleryCloud(),
    readTimeline(),
    fetchQuizCloud(),
    fetchMusicCloud(),
    readCountdown(),
  ]);

  return {
    locked: false,
    meta: publicMeta,
    letter,
    gallery,
    timeline,
    quiz,
    music,
    countdown,
    settings: {
      privacyGateEnabled: meta.privacyGateEnabled,
      privacyGateHint: meta.privacyGateHint,
    },
  };
}

export async function verifyViewerPasscodeCloud(code: string): Promise<string> {
  const meta = await readSiteMeta();
  if (!meta.privacyGateEnabled) {
    return 'unlocked';
  }
  const candidateHash = await hashPrivacyCode(code);
  if (!candidateHash || candidateHash !== meta.privacyCodeHash) {
    throw new Error('Kode rahasia belum cocok. Coba periksa petunjuknya ya.');
  }
  return 'unlocked';
}

export async function submitWishCloud(payload: {
  author: string;
  message: string;
  candlesBlown: number;
}): Promise<{ ok: boolean; id: string; createdAt: string }> {
  const message = safeStr(payload.message, 2000);
  if (!message) {
    throw new Error('Tuliskan doa atau harapan terlebih dahulu ya.');
  }
  const author = safeStr(payload.author, 80) || 'Sheril';
  const candlesBlown = Math.min(100, Math.max(0, Math.round(Number(payload.candlesBlown) || 0)));
  const id = makeSafeId('wish');
  const path = `wishes/${id}`;
  try {
    await setDoc(doc(db, 'wishes', id), {
      author,
      message,
      candlesBlown,
      createdAt: serverTimestamp(),
    });
    return { ok: true, id, createdAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// --- Owner-only explicit collection seed helper (runs only during an Owner write action) ---

async function ensureCollectionSeeded(colName: 'gallery' | 'timeline' | 'quiz' | 'music'): Promise<void> {
  const existingSnap = await getDocs(query(collection(db, colName), limit(1)));
  if (!existingSnap.empty) return;

  const batch = writeBatch(db);
  if (colName === 'gallery') {
    DEFAULT_SEED_DATA.gallery.forEach((item, idx) => {
      batch.set(doc(db, 'gallery', item.id), {
        id: item.id,
        kind: item.kind,
        url: item.url,
        title: safeStr(item.title, 120),
        caption: safeStr(item.caption, 280),
        story: safeStr(item.story, 2000),
        dateLabel: safeStr(item.dateLabel, 60),
        category: safeStr(item.category, 40),
        order: idx,
        createdAt: item.createdAt || new Date().toISOString(),
        motif: item.motif || 'rose',
        updatedAt: serverTimestamp(),
      });
    });
  } else if (colName === 'timeline') {
    DEFAULT_SEED_DATA.timeline.forEach((item, idx) => {
      const payload: Record<string, unknown> = {
        id: item.id,
        dateLabel: safeStr(item.dateLabel, 60),
        title: safeStr(item.title, 120),
        description: safeStr(item.description, 1000),
        order: idx,
        updatedAt: serverTimestamp(),
      };
      if (item.imageUrl) payload.imageUrl = safeStr(item.imageUrl, 600);
      batch.set(doc(db, 'timeline', item.id), payload);
    });
  } else if (colName === 'quiz') {
    DEFAULT_SEED_DATA.quiz.forEach((item, idx) => {
      batch.set(doc(db, 'quiz', item.id), {
        id: item.id,
        question: safeStr(item.question, 300),
        options: item.options.slice(0, 4).map((o) => safeStr(o, 140)),
        correctIndex: Math.min(Math.max(0, item.correctIndex), Math.max(0, item.options.length - 1)),
        rightFeedback: safeStr(item.rightFeedback, 300),
        wrongFeedback: safeStr(item.wrongFeedback, 300),
        order: idx,
        updatedAt: serverTimestamp(),
      });
    });
  } else if (colName === 'music') {
    DEFAULT_SEED_DATA.music.tracks.forEach((track, idx) => {
      const payload: Record<string, unknown> = {
        id: track.id,
        mode: track.mode,
        title: safeStr(track.title, 120),
        artist: safeStr(track.artist, 120),
        mp3Url: safeStr(track.mp3Url, 600),
        spotifyUrl: safeStr(track.spotifyUrl, 600),
        youtubeUrl: safeStr(track.youtubeUrl, 600),
        order: idx,
        updatedAt: serverTimestamp(),
      };
      const sp = parseSpotifyEmbed(track.spotifyUrl);
      const yt = parseYouTubeEmbed(track.youtubeUrl);
      if (sp) payload.spotifyEmbedUrl = sp;
      if (yt) payload.youtubeEmbedUrl = yt;
      batch.set(doc(db, 'music', track.id), payload);
    });
  }
  await batch.commit();
}

// --- Owner-only Admin CRUD operations ---

export async function fetchAdminOverviewCloud(): Promise<AdminOverviewData> {
  const [meta, letter, gallery, timeline, quiz, music, countdown, wishes] = await Promise.all([
    readSiteMeta(),
    readLetter(),
    fetchGalleryCloud(),
    readTimeline(),
    fetchQuizCloud(),
    fetchMusicCloud(),
    readCountdown(),
    fetchWishesCloud(),
  ]);

  return {
    letter,
    gallery,
    timeline,
    quiz,
    music,
    countdown,
    settings: {
      privacyGateEnabled: meta.privacyGateEnabled,
      privacyGateHint: meta.privacyGateHint,
      hasPrivacyCode: Boolean(meta.privacyCodeHash),
    },
    wishes,
  };
}

export async function saveLetterCloud(letter: LetterContent): Promise<{ letter: LetterContent }> {
  const clean: LetterContent = {
    recipientName: safeStr(letter.recipientName, 80) || 'Sheril',
    senderName: safeStr(letter.senderName, 80) || 'Nara',
    age: Math.min(150, Math.max(1, Number(letter.age) || 20)),
    birthDateLabel: safeStr(letter.birthDateLabel, 80),
    celebrationDateLabel: safeStr(letter.celebrationDateLabel, 80),
    envelopeSubtitle: safeStr(letter.envelopeSubtitle, 500),
    heroTitle: safeStr(letter.heroTitle, 160),
    heroSubtitle: safeStr(letter.heroSubtitle, 1200),
    letterHeading: safeStr(letter.letterHeading, 160),
    letterGreeting: safeStr(letter.letterGreeting, 100),
    letterBody: safeStr(letter.letterBody, 6000),
    letterClosing: safeStr(letter.letterClosing, 120),
    closingQuote: safeStr(letter.closingQuote, 400),
  };
  try {
    await setDoc(doc(db, 'site', 'letter'), { ...clean, updatedAt: serverTimestamp() });
    const meta = await readSiteMeta();
    await setDoc(doc(db, 'site', 'meta'), {
      ...meta,
      recipientName: clean.recipientName,
      senderName: clean.senderName,
      age: clean.age,
      celebrationDateLabel: clean.celebrationDateLabel,
      updatedAt: serverTimestamp(),
    });
    return { letter: clean };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site/letter');
  }
}

export async function saveCountdownCloud(countdown: CountdownConfig): Promise<{ countdown: CountdownConfig }> {
  const clean: CountdownConfig = {
    targetIso: safeStr(countdown.targetIso, 40) || '2027-01-01T00:00',
    dateLabel: safeStr(countdown.dateLabel, 80) || '1 Januari 2027',
    title: '',
    showRundown: false,
    rundown: [],
  };
  try {
    await setDoc(doc(db, 'site', 'countdown'), {
      targetIso: clean.targetIso,
      dateLabel: clean.dateLabel,
      title: '',
      showRundown: false,
      updatedAt: serverTimestamp(),
    });
    return { countdown: clean };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site/countdown');
  }
}

export async function saveSettingsCloud(payload: {
  privacyGateEnabled: boolean;
  privacyGateHint: string;
  privacyCode?: string;
}): Promise<{ settings: { privacyGateEnabled: boolean; privacyGateHint: string; hasPrivacyCode: boolean } }> {
  const current = await readSiteMeta();
  const nextHash = payload.privacyCode?.trim()
    ? await hashPrivacyCode(payload.privacyCode)
    : current.privacyCodeHash;
  const enabled = Boolean(payload.privacyGateEnabled);
  const hint = safeStr(payload.privacyGateHint, 180) || 'Tanggal lahir Sheril (format DDMMYYYY)';
  try {
    await setDoc(doc(db, 'site', 'meta'), {
      recipientName: current.recipientName,
      senderName: current.senderName,
      age: current.age,
      celebrationDateLabel: current.celebrationDateLabel,
      privacyGateEnabled: enabled,
      privacyGateHint: hint,
      privacyCodeHash: nextHash,
      updatedAt: serverTimestamp(),
    });
    return {
      settings: {
        privacyGateEnabled: enabled,
        privacyGateHint: hint,
        hasPrivacyCode: Boolean(nextHash),
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site/meta');
  }
}

export async function addGalleryCloud(item: Partial<GalleryItem>): Promise<{ item: GalleryItem }> {
  try {
    await ensureCollectionSeeded('gallery');
    const url = safeStr(item.url, 600);
    if (url && !isSafeMediaUrl(url)) throw new Error('URL media tidak valid.');
    const existing = await fetchGalleryCloud();
    const maxOrder = existing.reduce((m, it) => Math.max(m, it.order), -1);
    const id = makeSafeId('mem');
    const created: GalleryItem = {
      id,
      kind: item.kind === 'video' ? 'video' : 'image',
      url,
      title: safeStr(item.title, 120) || 'Kenangan Baru',
      caption: safeStr(item.caption, 280),
      story: safeStr(item.story, 2000),
      dateLabel: safeStr(item.dateLabel, 60) || 'Momen Spesial',
      category: safeStr(item.category, 40) || 'Bersama',
      order: maxOrder + 1,
      createdAt: new Date().toISOString(),
      motif: ['rose', 'envelope', 'camera', 'moon', 'spark', 'book'].includes(item.motif || '')
        ? item.motif
        : 'rose',
      customEdited: true,
    };
    await setDoc(doc(db, 'gallery', id), { ...created, updatedAt: serverTimestamp() });
    return { item: created };
  } catch (err) {
    if (err instanceof Error && err.message === 'URL media tidak valid.') throw err;
    handleFirestoreError(err, OperationType.CREATE, 'gallery');
  }
}

export async function updateGalleryCloud(
  id: string,
  item: Partial<GalleryItem>,
): Promise<{ item: GalleryItem }> {
  try {
    await ensureCollectionSeeded('gallery');
    const url = safeStr(item.url, 600);
    if (url && !isSafeMediaUrl(url)) throw new Error('URL media tidak valid.');
    const existing = await fetchGalleryCloud();
    const found = existing.find((it) => it.id === id);
    const updated: GalleryItem = {
      id,
      kind: item.kind === 'video' ? 'video' : item.kind === 'image' ? 'image' : found?.kind || 'image',
      url: item.url !== undefined ? url : found?.url || '',
      title: item.title !== undefined ? safeStr(item.title, 120) : found?.title || 'Kenangan',
      caption: item.caption !== undefined ? safeStr(item.caption, 280) : found?.caption || '',
      story: item.story !== undefined ? safeStr(item.story, 2000) : found?.story || '',
      dateLabel:
        item.dateLabel !== undefined ? safeStr(item.dateLabel, 60) : found?.dateLabel || 'Momen Spesial',
      category: item.category !== undefined ? safeStr(item.category, 40) : found?.category || 'Bersama',
      order: found?.order ?? 0,
      createdAt: found?.createdAt || new Date().toISOString(),
      motif: ['rose', 'envelope', 'camera', 'moon', 'spark', 'book'].includes(item.motif || '')
        ? item.motif
        : found?.motif || 'rose',
      customEdited: true,
    };
    await setDoc(doc(db, 'gallery', id), { ...updated, updatedAt: serverTimestamp() });
    return { item: updated };
  } catch (err) {
    if (err instanceof Error && err.message === 'URL media tidak valid.') throw err;
    handleFirestoreError(err, OperationType.UPDATE, `gallery/${id}`);
  }
}

export async function reorderGalleryCloud(ids: string[]): Promise<{ gallery: GalleryItem[] }> {
  try {
    await ensureCollectionSeeded('gallery');
    const current = await fetchGalleryCloud();
    const idOrder = new Map<string, number>();
    ids.forEach((id, idx) => idOrder.set(id, idx));
    const reordered = current
      .map((item) => ({
        ...item,
        order: idOrder.has(item.id) ? (idOrder.get(item.id) as number) : item.order + ids.length,
      }))
      .sort((a, b) => a.order - b.order)
      .map((item, idx) => ({ ...item, order: idx }));

    const batch = writeBatch(db);
    reordered.forEach((item) => {
      batch.set(doc(db, 'gallery', item.id), { ...item, updatedAt: serverTimestamp() });
    });
    await batch.commit();
    return { gallery: reordered };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'gallery');
  }
}

export async function deleteGalleryCloud(id: string): Promise<{ ok: boolean }> {
  try {
    await ensureCollectionSeeded('gallery');
    await deleteDoc(doc(db, 'gallery', id));
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `gallery/${id}`);
  }
}

export async function addTimelineCloud(item: Partial<TimelineItem>): Promise<{ item: TimelineItem }> {
  try {
    await ensureCollectionSeeded('timeline');
    const current = await readTimeline();
    const maxOrder = current.reduce((m, it) => Math.max(m, it.order), -1);
    const id = makeSafeId('tl');
    const imageUrl = safeStr(item.imageUrl, 600);
    const created: TimelineItem = {
      id,
      dateLabel: safeStr(item.dateLabel, 60) || 'Tanggal Spesial',
      title: safeStr(item.title, 120) || 'Momen Penting',
      description: safeStr(item.description, 1000),
      imageUrl: imageUrl || undefined,
      order: maxOrder + 1,
    };
    const payload: Record<string, unknown> = {
      id: created.id,
      dateLabel: created.dateLabel,
      title: created.title,
      description: created.description,
      order: created.order,
      updatedAt: serverTimestamp(),
    };
    if (created.imageUrl) payload.imageUrl = created.imageUrl;
    await setDoc(doc(db, 'timeline', id), payload);
    return { item: created };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'timeline');
  }
}

export async function updateTimelineCloud(
  id: string,
  item: Partial<TimelineItem>,
): Promise<{ item: TimelineItem }> {
  try {
    await ensureCollectionSeeded('timeline');
    const current = await readTimeline();
    const found = current.find((it) => it.id === id);
    const imageUrl = item.imageUrl !== undefined ? safeStr(item.imageUrl, 600) : found?.imageUrl || '';
    const updated: TimelineItem = {
      id,
      dateLabel: item.dateLabel !== undefined ? safeStr(item.dateLabel, 60) : found?.dateLabel || '',
      title: item.title !== undefined ? safeStr(item.title, 120) : found?.title || '',
      description:
        item.description !== undefined ? safeStr(item.description, 1000) : found?.description || '',
      imageUrl: imageUrl || undefined,
      order: found?.order ?? 0,
    };
    const payload: Record<string, unknown> = {
      id: updated.id,
      dateLabel: updated.dateLabel,
      title: updated.title,
      description: updated.description,
      order: updated.order,
      updatedAt: serverTimestamp(),
    };
    if (updated.imageUrl) payload.imageUrl = updated.imageUrl;
    await setDoc(doc(db, 'timeline', id), payload);
    return { item: updated };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `timeline/${id}`);
  }
}

export async function reorderTimelineCloud(ids: string[]): Promise<{ timeline: TimelineItem[] }> {
  try {
    await ensureCollectionSeeded('timeline');
    const current = await readTimeline();
    const idOrder = new Map<string, number>();
    ids.forEach((id, idx) => idOrder.set(id, idx));
    const reordered = current
      .map((item) => ({
        ...item,
        order: idOrder.has(item.id) ? (idOrder.get(item.id) as number) : item.order + ids.length,
      }))
      .sort((a, b) => a.order - b.order)
      .map((item, idx) => ({ ...item, order: idx }));

    const batch = writeBatch(db);
    reordered.forEach((item) => {
      const payload: Record<string, unknown> = {
        id: item.id,
        dateLabel: item.dateLabel,
        title: item.title,
        description: item.description,
        order: item.order,
        updatedAt: serverTimestamp(),
      };
      if (item.imageUrl) payload.imageUrl = item.imageUrl;
      batch.set(doc(db, 'timeline', item.id), payload);
    });
    await batch.commit();
    return { timeline: reordered };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'timeline');
  }
}

export async function deleteTimelineCloud(id: string): Promise<{ ok: boolean }> {
  try {
    await ensureCollectionSeeded('timeline');
    await deleteDoc(doc(db, 'timeline', id));
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `timeline/${id}`);
  }
}

export async function addQuizCloud(item: Partial<QuizQuestion>): Promise<{ item: QuizQuestion }> {
  try {
    await ensureCollectionSeeded('quiz');
    const options = Array.isArray(item.options)
      ? item.options.map((o) => safeStr(o, 140)).filter(Boolean).slice(0, 4)
      : [];
    const question = safeStr(item.question, 300);
    if (!question || options.length < 2) {
      throw new Error('Pertanyaan wajib diisi dengan minimal 2 pilihan jawaban.');
    }
    const existing = await fetchQuizCloud();
    const id = makeSafeId('q');
    const created: QuizQuestion = {
      id,
      question,
      options,
      correctIndex: Math.min(options.length - 1, Math.max(0, Number(item.correctIndex) || 0)),
      rightFeedback: safeStr(item.rightFeedback, 300) || 'Benar sekali!',
      wrongFeedback: safeStr(item.wrongFeedback, 300) || 'Hampir benar tetapi tetap lucu jawabannya!',
      customEdited: true,
    };
    await setDoc(doc(db, 'quiz', id), {
      ...created,
      order: existing.length,
      updatedAt: serverTimestamp(),
    });
    return { item: created };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Pertanyaan wajib')) throw err;
    handleFirestoreError(err, OperationType.CREATE, 'quiz');
  }
}

export async function updateQuizCloud(
  id: string,
  item: Partial<QuizQuestion>,
): Promise<{ item: QuizQuestion }> {
  try {
    await ensureCollectionSeeded('quiz');
    const existing = await fetchQuizCloud();
    const idx = existing.findIndex((q) => q.id === id);
    const prev = idx >= 0 ? existing[idx] : undefined;
    const options = Array.isArray(item.options)
      ? item.options.map((o) => safeStr(o, 140)).filter(Boolean).slice(0, 4)
      : prev?.options || [];
    const question = item.question !== undefined ? safeStr(item.question, 300) : prev?.question || '';
    if (!question || options.length < 2) {
      throw new Error('Pertanyaan wajib diisi dengan minimal 2 pilihan jawaban.');
    }
    const updated: QuizQuestion = {
      id,
      question,
      options,
      correctIndex: Math.min(options.length - 1, Math.max(0, Number(item.correctIndex) || 0)),
      rightFeedback: item.rightFeedback !== undefined ? safeStr(item.rightFeedback, 300) : prev?.rightFeedback || '',
      wrongFeedback: item.wrongFeedback !== undefined ? safeStr(item.wrongFeedback, 300) : prev?.wrongFeedback || '',
      customEdited: true,
    };
    await setDoc(doc(db, 'quiz', id), {
      ...updated,
      order: idx >= 0 ? idx : existing.length,
      updatedAt: serverTimestamp(),
    });
    return { item: updated };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Pertanyaan wajib')) throw err;
    handleFirestoreError(err, OperationType.UPDATE, `quiz/${id}`);
  }
}

export async function deleteQuizCloud(id: string): Promise<{ ok: boolean }> {
  try {
    await ensureCollectionSeeded('quiz');
    await deleteDoc(doc(db, 'quiz', id));
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `quiz/${id}`);
  }
}

export async function saveMusicCloud(music: Partial<MusicConfig>): Promise<{ music: MusicConfig }> {
  try {
    const rawTracks = Array.isArray(music.tracks) ? music.tracks : [];
    const allowedModes: MusicMode[] = ['musicbox', 'mp3', 'spotify', 'youtube'];
    if (rawTracks.length > 10) {
      throw new Error('Maksimal 10 lagu dalam playlist.');
    }

    const sanitizedTracks: MusicTrack[] = rawTracks.map((entry, idx) => {
      const mode: MusicMode = allowedModes.includes(entry.mode) ? entry.mode : 'musicbox';
      const mp3Url = safeStr(entry.mp3Url, 600);
      const spotifyUrl = safeStr(entry.spotifyUrl, 600);
      const youtubeUrl = safeStr(entry.youtubeUrl, 600);
      if (mp3Url && !isSafeMediaUrl(mp3Url)) {
        throw new Error(`Lagu #${idx + 1} URL audio tidak valid.`);
      }
      if (mode === 'mp3' && !mp3Url) {
        throw new Error(`Lagu #${idx + 1} wajib mengisi URL audio.`);
      }
      const sp = parseSpotifyEmbed(spotifyUrl);
      if (mode === 'spotify' && !sp) {
        throw new Error(`Lagu #${idx + 1} link Spotify tidak valid.`);
      }
      const yt = parseYouTubeEmbed(youtubeUrl);
      if (mode === 'youtube' && !yt) {
        throw new Error(`Lagu #${idx + 1} link YouTube tidak valid.`);
      }
      const cleanId = safeStr(entry.id, 120).replace(/[^a-zA-Z0-9_-]/g, '') || makeSafeId('track');
      return {
        id: cleanId,
        mode,
        title: safeStr(entry.title, 120) || `Lagu ${idx + 1}`,
        artist: safeStr(entry.artist, 120),
        mp3Url,
        spotifyUrl,
        youtubeUrl,
        spotifyEmbedUrl: sp,
        youtubeEmbedUrl: yt,
      };
    });

    const existingSnap = await getDocs(query(collection(db, 'music'), limit(MAX_MUSIC_READ)));
    const nextIds = new Set(sanitizedTracks.map((t) => t.id));
    const batch = writeBatch(db);
    existingSnap.docs.forEach((docSnap) => {
      if (!nextIds.has(docSnap.id)) {
        batch.delete(doc(db, 'music', docSnap.id));
      }
    });
    sanitizedTracks.forEach((track, idx) => {
      const payload: Record<string, unknown> = {
        id: track.id,
        mode: track.mode,
        title: track.title,
        artist: track.artist,
        mp3Url: track.mp3Url,
        spotifyUrl: track.spotifyUrl,
        youtubeUrl: track.youtubeUrl,
        order: idx,
        updatedAt: serverTimestamp(),
      };
      if (track.spotifyEmbedUrl) payload.spotifyEmbedUrl = track.spotifyEmbedUrl;
      if (track.youtubeEmbedUrl) payload.youtubeEmbedUrl = track.youtubeEmbedUrl;
      batch.set(doc(db, 'music', track.id), payload);
    });
    await batch.commit();
    return { music: { tracks: sanitizedTracks } };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Lagu #')) throw err;
    if (err instanceof Error && err.message.startsWith('Maksimal ')) throw err;
    handleFirestoreError(err, OperationType.WRITE, 'music');
  }
}

export async function deleteWishCloud(id: string): Promise<{ ok: boolean }> {
  try {
    await deleteDoc(doc(db, 'wishes', id));
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `wishes/${id}`);
  }
}
