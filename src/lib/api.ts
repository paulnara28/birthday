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

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data && typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Terjadi kesalahan (${res.status}).`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchPublicContent(viewerToken?: string): Promise<PublicBirthdayContent> {
  const headers: Record<string, string> = {};
  if (viewerToken) headers['X-Viewer-Token'] = viewerToken;
  const res = await fetch('/api/content', { headers });
  return parseJson<PublicBirthdayContent>(res);
}

export async function unlockViewer(code: string): Promise<{ token: string }> {
  const res = await fetch('/api/viewer/unlock', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  return parseJson<{ token: string }>(res);
}

export async function submitWish(
  payload: { author: string; message: string; candlesBlown: number },
  viewerToken?: string,
): Promise<{ ok: boolean; id: string; createdAt: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (viewerToken) headers['X-Viewer-Token'] = viewerToken;
  const res = await fetch('/api/wishes', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

function authHeaders(token: string, json = true): Record<string, string> {
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (json) headers['Content-Type'] = 'application/json';
  return headers;
}

export async function fetchAdminStatus(token: string): Promise<AdminStatusResponse> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch('/api/admin/status', { headers });
  return parseJson<AdminStatusResponse>(res);
}

export async function setupAdmin(email: string, password: string): Promise<{ token: string; email: string }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJson(res);
}

export async function loginAdmin(email: string, password: string): Promise<{ token: string; email: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJson(res);
}

export async function fetchAdminOverview(token: string): Promise<AdminOverviewData> {
  const res = await fetch('/api/admin/overview', { headers: authHeaders(token, false) });
  return parseJson<AdminOverviewData>(res);
}

export async function fetchAdminWishes(token: string): Promise<{ wishes: WishEntry[] }> {
  const res = await fetch('/api/admin/wishes', { headers: authHeaders(token, false) });
  return parseJson<{ wishes: WishEntry[] }>(res);
}

export async function fetchAdminGallery(token: string): Promise<{ gallery: GalleryItem[] }> {
  const res = await fetch('/api/admin/gallery', { headers: authHeaders(token, false) });
  return parseJson<{ gallery: GalleryItem[] }>(res);
}

export async function fetchAdminQuiz(token: string): Promise<{ quiz: QuizQuestion[] }> {
  const res = await fetch('/api/admin/quiz', { headers: authHeaders(token, false) });
  return parseJson<{ quiz: QuizQuestion[] }>(res);
}

export async function fetchAdminMusic(token: string): Promise<{ music: MusicConfig }> {
  const res = await fetch('/api/admin/music', { headers: authHeaders(token, false) });
  return parseJson<{ music: MusicConfig }>(res);
}

export async function uploadMediaFile(
  token: string,
  file: File,
): Promise<{ url: string; kind: 'image' | 'video' | 'audio'; size: number }> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return parseJson(res);
}

export async function saveLetter(token: string, letter: LetterContent): Promise<{ letter: LetterContent }> {
  const res = await fetch('/api/admin/letter', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(letter),
  });
  return parseJson(res);
}

export async function saveMusic(token: string, music: Partial<MusicConfig>): Promise<{ music: MusicConfig }> {
  const res = await fetch('/api/admin/music', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(music),
  });
  return parseJson(res);
}

export async function saveCountdown(
  token: string,
  countdown: CountdownConfig,
): Promise<{ countdown: CountdownConfig }> {
  const res = await fetch('/api/admin/countdown', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(countdown),
  });
  return parseJson(res);
}

export async function addGalleryItem(token: string, item: Partial<GalleryItem>): Promise<{ item: GalleryItem }> {
  const res = await fetch('/api/admin/gallery', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(item),
  });
  return parseJson(res);
}

export async function updateGalleryItem(
  token: string,
  id: string,
  item: Partial<GalleryItem>,
): Promise<{ item: GalleryItem }> {
  const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(item),
  });
  return parseJson(res);
}

export async function reorderGallery(token: string, ids: string[]): Promise<{ gallery: GalleryItem[] }> {
  const res = await fetch('/api/admin/gallery/reorder', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ ids }),
  });
  return parseJson(res);
}

export async function deleteGalleryItem(token: string, id: string): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  return parseJson(res);
}

export async function addTimelineItem(token: string, item: Partial<TimelineItem>): Promise<{ item: TimelineItem }> {
  const res = await fetch('/api/admin/timeline', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(item),
  });
  return parseJson(res);
}

export async function updateTimelineItem(
  token: string,
  id: string,
  item: Partial<TimelineItem>,
): Promise<{ item: TimelineItem }> {
  const res = await fetch(`/api/admin/timeline/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(item),
  });
  return parseJson(res);
}

export async function reorderTimeline(token: string, ids: string[]): Promise<{ timeline: TimelineItem[] }> {
  const res = await fetch('/api/admin/timeline-reorder', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ ids }),
  });
  return parseJson(res);
}

export async function deleteTimelineItem(token: string, id: string): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/admin/timeline/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  return parseJson(res);
}

export async function addQuizQuestion(token: string, item: Partial<QuizQuestion>): Promise<{ item: QuizQuestion }> {
  const res = await fetch('/api/admin/quiz', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(item),
  });
  return parseJson(res);
}

export async function updateQuizQuestion(
  token: string,
  id: string,
  item: Partial<QuizQuestion>,
): Promise<{ item: QuizQuestion }> {
  const res = await fetch(`/api/admin/quiz/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(item),
  });
  return parseJson(res);
}

export async function deleteQuizQuestion(token: string, id: string): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/admin/quiz/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  return parseJson(res);
}

export async function saveSettings(
  token: string,
  payload: { privacyGateEnabled: boolean; privacyGateHint: string; privacyCode?: string },
): Promise<{ settings: { privacyGateEnabled: boolean; privacyGateHint: string; hasPrivacyCode: boolean } }> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function deleteWish(token: string, id: string): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/admin/wishes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token, false),
  });
  return parseJson(res);
}

export async function changeAdminPassword(
  token: string,
  payload: { email: string; currentPassword: string; newPassword: string },
): Promise<{ ok: boolean }> {
  const res = await fetch('/api/admin/change-password', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}
