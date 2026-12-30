import type {
  AdminOverviewData,
  AdminStatusResponse,
  CountdownConfig,
  GalleryItem,
  LetterContent,
  MusicConfig,
  PublicBirthdayContent,
  QuizQuestion,
  TimelineItem,
  WishEntry,
} from '../types';
import { auth } from './firebase';
import {
  addGalleryCloud,
  addQuizCloud,
  addTimelineCloud,
  deleteGalleryCloud,
  deleteQuizCloud,
  deleteTimelineCloud,
  deleteWishCloud,
  fetchAdminOverviewCloud,
  fetchGalleryCloud,
  fetchMusicCloud,
  fetchPublicContentCloud,
  fetchQuizCloud,
  fetchWishesCloud,
  isOwnerEmail,
  reorderGalleryCloud,
  reorderTimelineCloud,
  saveCountdownCloud,
  saveLetterCloud,
  saveMusicCloud,
  saveSettingsCloud,
  submitWishCloud,
  updateGalleryCloud,
  updateQuizCloud,
  updateTimelineCloud,
  verifyViewerPasscodeCloud,
} from './firestoreStore';

export async function fetchPublicContent(viewerToken?: string): Promise<PublicBirthdayContent> {
  return fetchPublicContentCloud(Boolean(viewerToken));
}

export async function unlockViewer(code: string): Promise<{ token: string }> {
  const token = await verifyViewerPasscodeCloud(code);
  return { token };
}

export async function submitWish(
  payload: { author: string; message: string; candlesBlown: number },
  _viewerToken?: string,
): Promise<{ ok: boolean; id: string; createdAt: string }> {
  return submitWishCloud(payload);
}

export async function fetchAdminStatus(_token?: string): Promise<AdminStatusResponse> {
  const user = auth.currentUser;
  const authenticated = Boolean(user && user.emailVerified && isOwnerEmail(user.email));
  return {
    setupRequired: false,
    envManaged: true,
    adminEmailConfigured: true,
    adminEmailHint: '',
    authenticated,
    email: authenticated ? user?.email || undefined : undefined,
  };
}

export async function setupAdmin(
  _email: string,
  _password: string,
): Promise<{ token: string; email: string }> {
  throw new Error('Gunakan tombol Masuk dengan Google untuk akses Khusus Owner.');
}

export async function loginAdmin(
  _email: string,
  _password: string,
): Promise<{ token: string; email: string }> {
  throw new Error('Gunakan tombol Masuk dengan Google untuk akses Khusus Owner.');
}

export async function fetchAdminOverview(_token?: string): Promise<AdminOverviewData> {
  return fetchAdminOverviewCloud();
}

export async function fetchAdminWishes(_token?: string): Promise<{ wishes: WishEntry[] }> {
  const wishes = await fetchWishesCloud();
  return { wishes };
}

export async function fetchAdminGallery(_token?: string): Promise<{ gallery: GalleryItem[] }> {
  const gallery = await fetchGalleryCloud();
  return { gallery };
}

export async function fetchAdminQuiz(_token?: string): Promise<{ quiz: QuizQuestion[] }> {
  const quiz = await fetchQuizCloud();
  return { quiz };
}

export async function fetchAdminMusic(_token?: string): Promise<{ music: MusicConfig }> {
  const music = await fetchMusicCloud();
  return { music };
}

export async function uploadMediaFile(
  token: string,
  file: File,
): Promise<{ url: string; kind: 'image' | 'video' | 'audio'; size: number }> {
  try {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error(
        'Unggah file langsung tidak tersedia di hosting statis seperti Vercel atau Netlify. Silakan tempel tautan URL gambar video atau audio langsung di kolom URL.',
      );
    }
    const data = await res.json();
    if (!data || typeof data.url !== 'string') {
      throw new Error('Unggah gagal silakan gunakan tautan URL media langsung.');
    }
    return data as { url: string; kind: 'image' | 'video' | 'audio'; size: number };
  } catch (err) {
    if (err instanceof Error && err.message.includes('hosting statis')) {
      throw err;
    }
    throw new Error(
      'Unggah file langsung tidak tersedia saat ini. Silakan tempel tautan URL gambar video atau audio langsung di kolom URL.',
    );
  }
}

export async function saveLetter(_token: string, letter: LetterContent): Promise<{ letter: LetterContent }> {
  return saveLetterCloud(letter);
}

export async function saveMusic(_token: string, music: Partial<MusicConfig>): Promise<{ music: MusicConfig }> {
  return saveMusicCloud(music);
}

export async function saveCountdown(
  _token: string,
  countdown: CountdownConfig,
): Promise<{ countdown: CountdownConfig }> {
  return saveCountdownCloud(countdown);
}

export async function addGalleryItem(_token: string, item: Partial<GalleryItem>): Promise<{ item: GalleryItem }> {
  return addGalleryCloud(item);
}

export async function updateGalleryItem(
  _token: string,
  id: string,
  item: Partial<GalleryItem>,
): Promise<{ item: GalleryItem }> {
  return updateGalleryCloud(id, item);
}

export async function reorderGallery(_token: string, ids: string[]): Promise<{ gallery: GalleryItem[] }> {
  return reorderGalleryCloud(ids);
}

export async function deleteGalleryItem(_token: string, id: string): Promise<{ ok: boolean }> {
  return deleteGalleryCloud(id);
}

export async function addTimelineItem(_token: string, item: Partial<TimelineItem>): Promise<{ item: TimelineItem }> {
  return addTimelineCloud(item);
}

export async function updateTimelineItem(
  _token: string,
  id: string,
  item: Partial<TimelineItem>,
): Promise<{ item: TimelineItem }> {
  return updateTimelineCloud(id, item);
}

export async function reorderTimeline(_token: string, ids: string[]): Promise<{ timeline: TimelineItem[] }> {
  return reorderTimelineCloud(ids);
}

export async function deleteTimelineItem(_token: string, id: string): Promise<{ ok: boolean }> {
  return deleteTimelineCloud(id);
}

export async function addQuizQuestion(_token: string, item: Partial<QuizQuestion>): Promise<{ item: QuizQuestion }> {
  return addQuizCloud(item);
}

export async function updateQuizQuestion(
  _token: string,
  id: string,
  item: Partial<QuizQuestion>,
): Promise<{ item: QuizQuestion }> {
  return updateQuizCloud(id, item);
}

export async function deleteQuizQuestion(_token: string, id: string): Promise<{ ok: boolean }> {
  return deleteQuizCloud(id);
}

export async function saveSettings(
  _token: string,
  payload: { privacyGateEnabled: boolean; privacyGateHint: string; privacyCode?: string },
): Promise<{ settings: { privacyGateEnabled: boolean; privacyGateHint: string; hasPrivacyCode: boolean } }> {
  return saveSettingsCloud(payload);
}

export async function deleteWish(_token: string, id: string): Promise<{ ok: boolean }> {
  return deleteWishCloud(id);
}

export async function changeAdminPassword(
  _token: string,
  _payload: { email: string; currentPassword: string; newPassword: string },
): Promise<{ ok: boolean }> {
  throw new Error('Autentikasi Owner menggunakan akun Google sehingga tidak memakai password lokal.');
}
