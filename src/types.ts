export type MediaKind = 'image' | 'video';

export interface GalleryItem {
  id: string;
  kind: MediaKind;
  url: string;
  title: string;
  caption: string;
  story: string;
  dateLabel: string;
  category: string;
  order: number;
  createdAt: string;
  /** Optional tasteful editorial placeholder motif when url is empty */
  motif?: 'rose' | 'envelope' | 'camera' | 'moon' | 'spark' | 'book';
  /** True when modified by Owner so static translations do not override custom edits */
  customEdited?: boolean;
}

export interface TimelineItem {
  id: string;
  dateLabel: string;
  title: string;
  description: string;
  imageUrl?: string;
  order: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  rightFeedback: string;
  wrongFeedback: string;
  /** True when modified by Owner so static translations do not override custom edits */
  customEdited?: boolean;
}

export type MusicMode = 'musicbox' | 'mp3' | 'spotify' | 'youtube';

export interface MusicTrack {
  id: string;
  mode: MusicMode;
  title: string;
  artist: string;
  mp3Url: string;
  spotifyUrl: string;
  youtubeUrl: string;
  spotifyEmbedUrl?: string;
  youtubeEmbedUrl?: string;
}

export interface MusicConfig {
  tracks: MusicTrack[];
}

export interface LetterContent {
  recipientName: string;
  senderName: string;
  age: number;
  birthDateLabel: string;
  celebrationDateLabel: string;
  envelopeSubtitle: string;
  heroTitle: string;
  heroSubtitle: string;
  letterHeading: string;
  letterGreeting: string;
  letterBody: string;
  letterClosing: string;
  closingQuote: string;
}

export interface WishEntry {
  id: string;
  author: string;
  message: string;
  createdAt: string;
  candlesBlown: number;
}

export interface CountdownRundownItem {
  id: string;
  timeLabel: string;
  title: string;
  location?: string;
  note?: string;
  order: number;
}

export interface CountdownConfig {
  targetIso: string;
  dateLabel: string;
  title: string;
  showRundown: boolean;
  rundown: CountdownRundownItem[];
}

export interface PublicSettings {
  privacyGateEnabled: boolean;
  privacyGateHint: string;
}

export interface PublicBirthdayContent {
  locked: boolean;
  meta: {
    recipientName: string;
    senderName: string;
    age: number;
    celebrationDateLabel: string;
    privacyGateEnabled: boolean;
    privacyGateHint: string;
  };
  letter?: LetterContent;
  gallery?: GalleryItem[];
  timeline?: TimelineItem[];
  quiz?: QuizQuestion[];
  music?: MusicConfig;
  countdown?: CountdownConfig;
  settings?: PublicSettings;
}

export interface AdminStatusResponse {
  setupRequired: boolean;
  envManaged: boolean;
  adminEmailConfigured: boolean;
  adminEmailHint: string;
  authenticated: boolean;
  email?: string;
}

export interface AdminOverviewData {
  letter: LetterContent;
  gallery: GalleryItem[];
  timeline: TimelineItem[];
  quiz: QuizQuestion[];
  music: MusicConfig;
  countdown: CountdownConfig;
  settings: PublicSettings & { hasPrivacyCode: boolean };
  wishes: WishEntry[];
}
