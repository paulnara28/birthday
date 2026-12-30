import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarHeart,
  Check,
  Edit3,
  Heart,
  Image as ImageIcon,
  LogOut,
  Music,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AdminOverviewData,
  CountdownConfig,
  GalleryItem,
  LetterContent,
  MusicConfig,
  MusicMode,
  MusicTrack,
  QuizQuestion,
  TimelineItem,
} from '../types';
import { InteractiveButterflies } from './InteractiveButterflies';
import {
  addGalleryItem,
  addQuizQuestion,
  addTimelineItem,
  changeAdminPassword,
  deleteGalleryItem,
  deleteQuizQuestion,
  deleteTimelineItem,
  deleteWish,
  fetchAdminGallery,
  fetchAdminMusic,
  fetchAdminQuiz,
  fetchAdminWishes,
  reorderGallery,
  reorderTimeline,
  saveCountdown,
  saveLetter,
  saveMusic,
  saveSettings,
  updateGalleryItem,
  updateQuizQuestion,
  updateTimelineItem,
  uploadMediaFile,
} from '../lib/api';
import { compressImageFile, formatBytes } from '../lib/imageCompress';
import { EditorialMotif } from './EditorialMotif';

type AdminTab = 'galeri' | 'surat' | 'musik' | 'timeline' | 'countdown' | 'kuis' | 'harapan' | 'privasi';

interface AdminDashboardProps {
  token: string;
  email?: string;
  envManaged: boolean;
  initialData: AdminOverviewData;
  onDataChange: () => Promise<void>;
  onLogout: () => void;
  onBackToSite: () => void;
}

const TAB_ITEMS: { id: AdminTab; label: string }[] = [
  { id: 'galeri', label: 'Foto & Video' },
  { id: 'surat', label: 'Surat & Hero' },
  { id: 'musik', label: 'Lagu Latar' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'countdown', label: 'Countdown' },
  { id: 'kuis', label: 'Kuis' },
  { id: 'harapan', label: 'Harapan' },
  { id: 'privasi', label: 'Privasi' },
];

const MOTIF_OPTIONS: { value: NonNullable<GalleryItem['motif']>; label: string }[] = [
  { value: 'rose', label: 'Mawar' },
  { value: 'envelope', label: 'Amplop' },
  { value: 'camera', label: 'Kamera' },
  { value: 'moon', label: 'Malam' },
  { value: 'spark', label: 'Bintang' },
  { value: 'book', label: 'Buku' },
];

export function AdminDashboard({
  token,
  email,
  envManaged,
  initialData,
  onDataChange,
  onLogout,
  onBackToSite,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('galeri');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // State mirrors
  const [letter, setLetter] = useState<LetterContent>(initialData.letter);
  const [gallery, setGallery] = useState<GalleryItem[]>(initialData.gallery);
  const [timeline, setTimeline] = useState<TimelineItem[]>(initialData.timeline);
  const [quiz, setQuiz] = useState<QuizQuestion[]>(initialData.quiz);
  const [tracks, setTracks] = useState<MusicTrack[]>(
    Array.isArray(initialData.music?.tracks) ? initialData.music.tracks : [],
  );
  const [countdown, setCountdown] = useState<CountdownConfig>(() => ({
    targetIso: initialData.countdown?.targetIso || '2027-01-01T00:00',
    dateLabel: initialData.countdown?.dateLabel || initialData.letter.celebrationDateLabel || '1 Januari 2027',
    title: '',
    showRundown: false,
    rundown: [],
  }));
  const [wishes, setWishes] = useState(initialData.wishes);
  const [wishesRefreshing, setWishesRefreshing] = useState(false);
  const [galleryRefreshing, setGalleryRefreshing] = useState(false);
  const [quizRefreshing, setQuizRefreshing] = useState(false);
  const [musicRefreshing, setMusicRefreshing] = useState(false);

  const refreshWishes = useCallback(
    async (silent = false) => {
      if (!silent) setWishesRefreshing(true);
      try {
        const res = await fetchAdminWishes(token);
        if (Array.isArray(res.wishes)) {
          setWishes(res.wishes);
        }
      } catch {
        // Ignore silent background sync errors
      } finally {
        if (!silent) setWishesRefreshing(false);
      }
    },
    [token],
  );

  const refreshGallery = useCallback(
    async (silent = false) => {
      if (!silent) setGalleryRefreshing(true);
      try {
        const res = await fetchAdminGallery(token);
        if (Array.isArray(res.gallery)) {
          setGallery(res.gallery);
        }
      } catch {
        // Ignore silent background sync errors
      } finally {
        if (!silent) setGalleryRefreshing(false);
      }
    },
    [token],
  );

  const refreshQuiz = useCallback(
    async (silent = false) => {
      if (!silent) setQuizRefreshing(true);
      try {
        const res = await fetchAdminQuiz(token);
        if (Array.isArray(res.quiz)) {
          setQuiz(res.quiz);
        }
      } catch {
        // Ignore silent background sync errors
      } finally {
        if (!silent) setQuizRefreshing(false);
      }
    },
    [token],
  );

  const refreshMusic = useCallback(
    async (silent = false) => {
      if (!silent) setMusicRefreshing(true);
      try {
        const res = await fetchAdminMusic(token);
        if (res.music && Array.isArray(res.music.tracks)) {
          setTracks(res.music.tracks);
        }
      } catch {
        // Ignore silent background sync errors
      } finally {
        if (!silent) setMusicRefreshing(false);
      }
    },
    [token],
  );

  // Sync active Owner tab (Galeri, Musik, Kuis, Harapan) from server on tab open, refocus, or periodic visibility
  useEffect(() => {
    const syncFn =
      tab === 'harapan'
        ? refreshWishes
        : tab === 'galeri'
          ? refreshGallery
          : tab === 'musik'
            ? refreshMusic
            : tab === 'kuis'
              ? refreshQuiz
              : null;
    if (!syncFn) return;
    syncFn(false);
    const onFocus = () => {
      syncFn(true);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFn(true);
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const interval =
      tab === 'harapan'
        ? window.setInterval(() => {
            if (document.visibilityState === 'visible') {
              syncFn(true);
            }
          }, 60_000)
        : null;
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      if (interval !== null) window.clearInterval(interval);
    };
  }, [tab, refreshWishes, refreshGallery, refreshMusic, refreshQuiz]);

  // Music track editor form (max 10 tracks)
  const MAX_TRACKS = 10;
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [mMode, setMMode] = useState<MusicMode>('musicbox');
  const [mTitle, setMTitle] = useState('');
  const [mArtist, setMArtist] = useState('');
  const [mMp3Url, setMMp3Url] = useState('');
  const [mSpotifyUrl, setMSpotifyUrl] = useState('');
  const [mYoutubeUrl, setMYoutubeUrl] = useState('');

  // Privacy settings state
  const [privacyEnabled, setPrivacyEnabled] = useState(initialData.settings.privacyGateEnabled);
  const [privacyHint, setPrivacyHint] = useState(initialData.settings.privacyGateHint);
  const [privacyCode, setPrivacyCode] = useState('');
  const [hasPrivacyCode, setHasPrivacyCode] = useState(initialData.settings.hasPrivacyCode);

  // Admin password change
  const [pwdEmail, setPwdEmail] = useState(email || '');
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');

  // Gallery editor form
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [gKind, setGKind] = useState<'image' | 'video'>('image');
  const [gUrl, setGUrl] = useState('');
  const [gTitle, setGTitle] = useState('');
  const [gCaption, setGCaption] = useState('');
  const [gStory, setGStory] = useState('');
  const [gDate, setGDate] = useState('');
  const [gCategory, setGCategory] = useState('Bersama');
  const [gMotif, setGMotif] = useState<NonNullable<GalleryItem['motif']>>('rose');
  const [compressNote, setCompressNote] = useState('');

  // Timeline editor form
  const [editingTlId, setEditingTlId] = useState<string | null>(null);
  const [tDate, setTDate] = useState('');
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tImageUrl, setTImageUrl] = useState('');

  // Quiz editor form
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [qText, setQText] = useState('');
  const [qOptions, setQOptions] = useState<string[]>(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [qRight, setQRight] = useState('');
  const [qWrong, setQWrong] = useState('');

  const flash = (msg: string) => {
    setError('');
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3500);
  };

  const fail = (err: unknown) => {
    setNotice('');
    setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
  };

  // --- Gallery handlers ---
  const resetGalleryForm = () => {
    setEditingGalleryId(null);
    setGKind('image');
    setGUrl('');
    setGTitle('');
    setGCaption('');
    setGStory('');
    setGDate('');
    setGCategory('Bersama');
    setGMotif('rose');
    setCompressNote('');
  };

  const startEditGallery = (item: GalleryItem) => {
    setEditingGalleryId(item.id);
    setGKind(item.kind);
    setGUrl(item.url);
    setGTitle(item.title);
    setGCaption(item.caption);
    setGStory(item.story);
    setGDate(item.dateLabel);
    setGCategory(item.category);
    setGMotif(item.motif || 'rose');
    setCompressNote('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      let uploadTarget = file;
      if (file.type.startsWith('image/')) {
        const res = await compressImageFile(file);
        uploadTarget = res.file;
        if (res.compressedBytes < res.originalBytes) {
          setCompressNote(
            `Foto dikompresi otomatis: ${formatBytes(res.originalBytes)} → ${formatBytes(res.compressedBytes)}`,
          );
        } else {
          setCompressNote(`Ukuran foto sudah ringan (${formatBytes(res.originalBytes)})`);
        }
      } else {
        setCompressNote(`Video siap digunakan (${formatBytes(file.size)})`);
      }
      const uploaded = await uploadMediaFile(token, uploadTarget);
      setGUrl(uploaded.url);
      setGKind(uploaded.kind === 'video' ? 'video' : 'image');
      flash('File berhasil diunggah. Klik simpan untuk menambahkannya ke galeri.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSaveGallery = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        kind: gKind,
        url: gUrl.trim(),
        title: gTitle.trim() || 'Kenangan Baru',
        caption: gCaption.trim(),
        story: gStory.trim(),
        dateLabel: gDate.trim() || 'Momen Spesial',
        category: gCategory.trim() || 'Bersama',
        motif: gMotif,
      };
      if (editingGalleryId) {
        const res = await updateGalleryItem(token, editingGalleryId, payload);
        setGallery((prev) => prev.map((it) => (it.id === editingGalleryId ? res.item : it)));
        flash('Foto berhasil diperbarui.');
      } else {
        const res = await addGalleryItem(token, payload);
        setGallery((prev) => [...prev, res.item]);
        flash('Foto baru berhasil ditambahkan ke galeri Sheril.');
      }
      resetGalleryForm();
      await onDataChange();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleMoveGallery = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= gallery.length) return;
    const next = [...gallery];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setGallery(next);
    try {
      await reorderGallery(
        token,
        next.map((i) => i.id),
      );
      await onDataChange();
      flash('Urutan foto diperbarui.');
    } catch (err) {
      fail(err);
    }
  };

  const handleDeleteGallery = async (id: string) => {
    setBusy(true);
    try {
      await deleteGalleryItem(token, id);
      setGallery((prev) => prev.filter((i) => i.id !== id));
      if (editingGalleryId === id) resetGalleryForm();
      await onDataChange();
      flash('Item galeri dihapus.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  // --- Letter handler ---
  const handleSaveLetter = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await saveLetter(token, letter);
      setLetter(res.letter);
      await onDataChange();
      flash('Isi surat & halaman utama berhasil disimpan.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  // --- Music playlist handlers (up to 5 tracks) ---
  const resetTrackForm = () => {
    setEditingTrackId(null);
    setMMode('musicbox');
    setMTitle('');
    setMArtist('');
    setMMp3Url('');
    setMSpotifyUrl('');
    setMYoutubeUrl('');
  };

  const startEditTrack = (track: MusicTrack) => {
    setEditingTrackId(track.id);
    setMMode(track.mode);
    setMTitle(track.title);
    setMArtist(track.artist);
    setMMp3Url(track.mp3Url);
    setMSpotifyUrl(track.spotifyUrl);
    setMYoutubeUrl(track.youtubeUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const persistTracks = async (nextTracks: MusicTrack[], successMsg: string) => {
    const res = await saveMusic(token, { tracks: nextTracks } satisfies MusicConfig);
    setTracks(res.music.tracks);
    await onDataChange();
    flash(successMsg);
  };

  const handleAudioUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const res = await uploadMediaFile(token, file);
      setMMode('mp3');
      setMMp3Url(res.url);
      if (!mTitle.trim()) {
        setMTitle(file.name.replace(/\.[^.]+$/, ''));
      }
      flash(`File audio (${formatBytes(res.size)}) diunggah. Klik tombol simpan lagu.`);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSaveTrack = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTrackId && tracks.length >= MAX_TRACKS) {
      setError(`Maksimal ${MAX_TRACKS} lagu dalam playlist.`);
      return;
    }
    setBusy(true);
    try {
      const draft: MusicTrack = {
        id: editingTrackId || `track-${Date.now()}`,
        mode: mMode,
        title: mTitle.trim() || `Lagu ${editingTrackId ? '' : tracks.length + 1}`.trim(),
        artist: mArtist.trim(),
        mp3Url: mMp3Url.trim(),
        spotifyUrl: mSpotifyUrl.trim(),
        youtubeUrl: mYoutubeUrl.trim(),
      };
      const nextTracks = editingTrackId
        ? tracks.map((t) => (t.id === editingTrackId ? draft : t))
        : [...tracks, draft];
      await persistTracks(
        nextTracks,
        editingTrackId ? 'Lagu berhasil diperbarui.' : 'Lagu baru ditambahkan ke playlist.',
      );
      resetTrackForm();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleMoveTrack = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= tracks.length) return;
    const next = [...tracks];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setBusy(true);
    try {
      await persistTracks(next, 'Urutan playlist diperbarui.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTrack = async (id: string) => {
    setBusy(true);
    try {
      const next = tracks.filter((t) => t.id !== id);
      await persistTracks(next, 'Lagu dihapus dari playlist.');
      if (editingTrackId === id) resetTrackForm();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  // --- Timeline handlers ---
  const resetTimelineForm = () => {
    setEditingTlId(null);
    setTDate('');
    setTTitle('');
    setTDesc('');
    setTImageUrl('');
  };

  const handleTimelineUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const compressed = await compressImageFile(file);
      const res = await uploadMediaFile(token, compressed.file);
      setTImageUrl(res.url);
      flash('Foto timeline diunggah.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSaveTimeline = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        dateLabel: tDate.trim() || 'Tanggal Spesial',
        title: tTitle.trim() || 'Momen Penting',
        description: tDesc.trim(),
        imageUrl: tImageUrl.trim(),
      };
      if (editingTlId) {
        const res = await updateTimelineItem(token, editingTlId, payload);
        setTimeline((prev) => prev.map((it) => (it.id === editingTlId ? res.item : it)));
        flash('Timeline berhasil diperbarui.');
      } else {
        const res = await addTimelineItem(token, payload);
        setTimeline((prev) => [...prev, res.item]);
        flash('Item timeline baru ditambahkan.');
      }
      resetTimelineForm();
      await onDataChange();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleMoveTimeline = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= timeline.length) return;
    const next = [...timeline];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setTimeline(next);
    try {
      await reorderTimeline(
        token,
        next.map((i) => i.id),
      );
      await onDataChange();
      flash('Urutan timeline diperbarui.');
    } catch (err) {
      fail(err);
    }
  };

  const handleDeleteTimeline = async (id: string) => {
    setBusy(true);
    try {
      await deleteTimelineItem(token, id);
      setTimeline((prev) => prev.filter((i) => i.id !== id));
      if (editingTlId === id) resetTimelineForm();
      await onDataChange();
      flash('Item timeline dihapus.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  // --- Countdown handler (Owner-only) ---
  const handleSaveCountdownMeta = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await saveCountdown(token, {
        targetIso: countdown.targetIso,
        dateLabel: countdown.dateLabel,
        title: '',
        showRundown: false,
        rundown: [],
      });
      setCountdown(res.countdown);
      await onDataChange();
      flash('Pengaturan hitung mundur berhasil disimpan.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  // --- Quiz handlers ---
  const resetQuizForm = () => {
    setEditingQuizId(null);
    setQText('');
    setQOptions(['', '', '', '']);
    setQCorrect(0);
    setQRight('');
    setQWrong('');
  };

  const handleSaveQuiz = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedOptions = qOptions.map((o) => o.trim()).filter(Boolean);
    if (!qText.trim() || cleanedOptions.length < 2) {
      setError('Pertanyaan wajib diisi dengan minimal 2 pilihan jawaban.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        question: qText.trim(),
        options: cleanedOptions,
        correctIndex: Math.min(cleanedOptions.length - 1, Math.max(0, qCorrect)),
        rightFeedback: qRight.trim() || 'Tepat sekali!',
        wrongFeedback: qWrong.trim() || 'Hampir benar!',
      };
      if (editingQuizId) {
        const res = await updateQuizQuestion(token, editingQuizId, payload);
        setQuiz((prev) => prev.map((it) => (it.id === editingQuizId ? res.item : it)));
        flash('Pertanyaan kuis diperbarui.');
      } else {
        const res = await addQuizQuestion(token, payload);
        setQuiz((prev) => [...prev, res.item]);
        flash('Pertanyaan kuis baru ditambahkan.');
      }
      resetQuizForm();
      await onDataChange();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteQuiz = async (id: string) => {
    setBusy(true);
    try {
      await deleteQuizQuestion(token, id);
      setQuiz((prev) => prev.filter((q) => q.id !== id));
      if (editingQuizId === id) resetQuizForm();
      await onDataChange();
      flash('Pertanyaan kuis dihapus.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  // --- Wishes handler ---
  const handleDeleteWish = async (id: string) => {
    setBusy(true);
    try {
      await deleteWish(token, id);
      setWishes((prev) => prev.filter((w) => w.id !== id));
      flash('Harapan dihapus.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  // --- Privacy & Password handlers ---
  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await saveSettings(token, {
        privacyGateEnabled: privacyEnabled,
        privacyGateHint: privacyHint.trim(),
        privacyCode: privacyCode.trim() || undefined,
      });
      setPrivacyEnabled(res.settings.privacyGateEnabled);
      setPrivacyHint(res.settings.privacyGateHint);
      setHasPrivacyCode(res.settings.hasPrivacyCode);
      setPrivacyCode('');
      await onDataChange();
      flash('Pengaturan privasi berhasil disimpan.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await changeAdminPassword(token, {
        email: pwdEmail.trim(),
        currentPassword: currentPwd,
        newPassword: newPwd,
      });
      setCurrentPwd('');
      setNewPwd('');
      flash('Password admin berhasil diperbarui.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#FDF6F5] text-[#2D1F1D]">
      <InteractiveButterflies mode="edge" />
      {/* Sticky top bar */}
      <header className="sticky top-0 z-30 border-b border-[#EFE0DC] bg-white/97">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[#66524F] transition hover:text-[#BE4B6C]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Lihat Website</span>
            </button>
            <span className="h-4 w-px bg-[#EFE0DC]" aria-hidden="true" />
            <span className="truncate font-serif text-lg font-semibold text-[#2D1F1D]">
              Panel Admin
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#EFE0DC] px-3 py-1.5 text-xs font-medium text-[#66524F] transition hover:bg-[#FDF6F5] hover:text-[#BE4B6C]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar</span>
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2.5 sm:px-6">
          {TAB_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setError('');
              }}
              className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
                tab === item.id
                  ? 'bg-[#BE4B6C] text-white'
                  : 'text-[#66524F] hover:bg-[#FCEEEF] hover:text-[#2D1F1D]'
              }`}
            >
              {item.label}
              {item.id === 'harapan' && wishes.length > 0 ? ` (${wishes.length})` : ''}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Inline feedback alerts */}
        {notice && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#E8D0A9] bg-[#FBF3E7] px-4 py-3 text-sm font-medium text-[#6E4D1F]">
            <Check className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div
            className="mb-6 rounded-xl border border-[#EBBCC8] bg-[#FDF0F3] px-4 py-3 text-sm font-medium text-[#A23A58]"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* TAB: GALERI */}
        {tab === 'galeri' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveGallery}
              className="space-y-4 rounded-2xl border border-[#EFE0DC] bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold">
                  {editingGalleryId ? 'Edit Foto / Video' : 'Tambah Foto / Video'}
                </h2>
                {editingGalleryId && (
                  <button
                    type="button"
                    onClick={resetGalleryForm}
                    className="cursor-pointer text-xs font-medium text-[#BE4B6C] hover:underline"
                  >
                    Batal edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">
                  Unggah File (JPG/PNG/WebP/MP4/WebM)
                </label>
                <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#DFC8C3] bg-[#FDF6F5] px-4 py-4 text-xs font-medium text-[#66524F] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C]">
                  <Upload className="h-4 w-4" />
                  <span>{busy ? 'Mengunggah...' : 'Pilih Foto atau Video dari Perangkat'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                    onChange={handleGalleryUpload}
                    className="hidden"
                    disabled={busy}
                  />
                </label>
                {compressNote && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#9D7132]">{compressNote}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">
                  Atau URL Gambar/Video (opsional)
                </label>
                <input
                  type="text"
                  value={gUrl}
                  onChange={(e) => setGUrl(e.target.value)}
                  placeholder="https://... atau biarkan kosong untuk kartu ilustrasi"
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Jenis Media</label>
                  <select
                    value={gKind}
                    onChange={(e) => setGKind(e.target.value === 'video' ? 'video' : 'image')}
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  >
                    <option value="image">Foto</option>
                    <option value="video">Video</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Ilustrasi Cadangan</label>
                  <select
                    value={gMotif}
                    onChange={(e) => setGMotif(e.target.value as NonNullable<GalleryItem['motif']>)}
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  >
                    {MOTIF_OPTIONS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">Judul Momen</label>
                <input
                  type="text"
                  required
                  value={gTitle}
                  onChange={(e) => setGTitle(e.target.value)}
                  placeholder="Contoh: Liburan Akhir Tahun"
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Tanggal / Label</label>
                  <input
                    type="text"
                    value={gDate}
                    onChange={(e) => setGDate(e.target.value)}
                    placeholder="Contoh: Des 2026"
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Kategori</label>
                  <input
                    type="text"
                    value={gCategory}
                    onChange={(e) => setGCategory(e.target.value)}
                    placeholder="Bersama / Liburan"
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">Caption Singkat</label>
                <input
                  type="text"
                  value={gCaption}
                  onChange={(e) => setGCaption(e.target.value)}
                  placeholder="Satu kalimat hangat di kartu foto"
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">
                  Cerita Panjang (muncul saat diklik)
                </label>
                <textarea
                  rows={3}
                  value={gStory}
                  onChange={(e) => setGStory(e.target.value)}
                  placeholder="Ceritakan kenangan di balik foto ini..."
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#BE4B6C] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#A23A58] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{editingGalleryId ? 'Simpan Perubahan' : 'Tambahkan ke Galeri'}</span>
              </button>
            </form>

            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-semibold">
                    Daftar Galeri ({gallery.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-[#8B7470]">
                    Khusus Owner tersimpan di database cloud dan sinkron di semua perangkat
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="hidden text-xs text-[#8B7470] sm:inline">Gunakan panah untuk atur urutan</span>
                  <button
                    type="button"
                    onClick={() => refreshGallery(false)}
                    disabled={galleryRefreshing}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8D5D0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#66524F] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${galleryRefreshing ? 'animate-spin' : ''}`} />
                    <span>Muat Ulang</span>
                  </button>
                </div>
              </div>

              {gallery.length === 0 ? (
                <div className="rounded-2xl border border-[#EFE0DC] bg-white p-10 text-center text-sm text-[#8B7470]">
                  <ImageIcon className="mx-auto mb-2 h-8 w-8 text-[#D4B5BA]" />
                  Belum ada foto di galeri.
                </div>
              ) : (
                <div className="space-y-3">
                  {gallery.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-4 rounded-xl border border-[#EFE0DC] bg-white p-4 sm:flex-row sm:items-center"
                    >
                      <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg bg-[#FCEEEF] sm:w-28">
                        {item.url ? (
                          item.kind === 'video' ? (
                            <video src={item.url} className="h-full w-full object-cover" muted />
                          ) : (
                            <img
                              src={item.url}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          )
                        ) : (
                          <EditorialMotif motif={item.motif} title="" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-[#8B7470]">
                          <span>{item.dateLabel}</span>
                          <span>·</span>
                          <span>{item.category}</span>
                          <span>·</span>
                          <span>{item.kind === 'video' ? 'Video' : 'Foto'}</span>
                        </div>
                        <h3 className="mt-1 truncate font-serif text-xl font-semibold text-[#2D1F1D]">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-xs text-[#66524F]">{item.caption}</p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMoveGallery(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Pindah ke atas"
                          className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:bg-[#FDF6F5] disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveGallery(idx, 1)}
                          disabled={idx === gallery.length - 1}
                          aria-label="Pindah ke bawah"
                          className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:bg-[#FDF6F5] disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditGallery(item)}
                          aria-label="Edit foto"
                          className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:bg-[#FDF6F5] hover:text-[#BE4B6C]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGallery(item.id)}
                          aria-label="Hapus foto"
                          className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:bg-[#FDF0F3] hover:text-[#BE4B6C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: SURAT & HERO */}
        {tab === 'surat' && (
          <form
            onSubmit={handleSaveLetter}
            className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-[#EFE0DC] bg-white p-6 shadow-sm sm:p-8"
          >
            <h2 className="font-serif text-2xl font-semibold">Editor Surat & Halaman Pembuka</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#66524F]">Nama Penerima</label>
                <input
                  type="text"
                  value={letter.recipientName}
                  onChange={(e) => setLetter({ ...letter, recipientName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#66524F]">Nama Pengirim</label>
                <input
                  type="text"
                  value={letter.senderName}
                  onChange={(e) => setLetter({ ...letter, senderName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#66524F]">Usia</label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={letter.age}
                  onChange={(e) => setLetter({ ...letter, age: Number(e.target.value) || 20 })}
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#66524F]">Tanggal Lahir</label>
                <input
                  type="text"
                  value={letter.birthDateLabel}
                  onChange={(e) => setLetter({ ...letter, birthDateLabel: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#66524F]">Tanggal Perayaan</label>
                <input
                  type="text"
                  value={letter.celebrationDateLabel}
                  onChange={(e) => setLetter({ ...letter, celebrationDateLabel: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#66524F]">Subjudul Amplop Pembuka</label>
              <input
                type="text"
                value={letter.envelopeSubtitle}
                onChange={(e) => setLetter({ ...letter, envelopeSubtitle: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#66524F]">Judul Besar (Hero)</label>
              <input
                type="text"
                value={letter.heroTitle}
                onChange={(e) => setLetter({ ...letter, heroTitle: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#66524F]">Deskripsi Singkat (Hero)</label>
              <textarea
                rows={2}
                value={letter.heroSubtitle}
                onChange={(e) => setLetter({ ...letter, heroSubtitle: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
              />
            </div>

            <div className="border-t border-[#EFE0DC] pt-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Judul Surat</label>
                  <input
                    type="text"
                    value={letter.letterHeading}
                    onChange={(e) => setLetter({ ...letter, letterHeading: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Sapaan Pembuka</label>
                  <input
                    type="text"
                    value={letter.letterGreeting}
                    onChange={(e) => setLetter({ ...letter, letterGreeting: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-medium text-[#66524F]">Isi Surat Lengkap</label>
                <textarea
                  rows={8}
                  value={letter.letterBody}
                  onChange={(e) => setLetter({ ...letter, letterBody: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-3 text-sm leading-relaxed outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Kalimat Penutup</label>
                  <input
                    type="text"
                    value={letter.letterClosing}
                    onChange={(e) => setLetter({ ...letter, letterClosing: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Kutipan Singkat</label>
                  <input
                    type="text"
                    value={letter.closingQuote}
                    onChange={(e) => setLetter({ ...letter, closingQuote: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-lg bg-[#BE4B6C] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#A23A58] disabled:opacity-60"
            >
              Simpan Perubahan Surat
            </button>
          </form>
        )}

        {/* TAB: LAGU LATAR */}
        {tab === 'musik' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveTrack}
              className="space-y-4 rounded-2xl border border-[#EFE0DC] bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Music className="h-5 w-5 text-[#BE4B6C]" />
                  <h2 className="font-serif text-2xl font-semibold">
                    {editingTrackId ? 'Edit Lagu' : 'Tambah Lagu'}
                  </h2>
                </div>
                {editingTrackId && (
                  <button
                    type="button"
                    onClick={resetTrackForm}
                    className="cursor-pointer text-xs font-medium text-[#BE4B6C] hover:underline"
                  >
                    Batal edit
                  </button>
                )}
              </div>

              {!editingTrackId && tracks.length >= MAX_TRACKS ? (
                <p className="rounded-xl border border-[#EFE0DC] bg-[#FDF6F5] p-4 text-xs leading-relaxed text-[#66524F]">
                  Playlist sudah mencapai batas maksimal {MAX_TRACKS} lagu. Hapus atau edit salah satu lagu di samping untuk menggantinya.
                </p>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#66524F]">Sumber Musik</label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'musicbox', label: 'Kotak Musik' },
                          { id: 'mp3', label: 'File MP3' },
                          { id: 'spotify', label: 'Spotify' },
                          { id: 'youtube', label: 'YouTube' },
                        ] as { id: MusicMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setMMode(opt.id)}
                          className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium transition ${
                            mMode === opt.id
                              ? 'border-[#BE4B6C] bg-[#BE4B6C] text-white'
                              : 'border-[#EFE0DC] bg-[#FDF6F5] text-[#66524F] hover:border-[#BE4B6C]/40'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#66524F]">Judul Lagu</label>
                    <input
                      type="text"
                      required
                      value={mTitle}
                      onChange={(e) => setMTitle(e.target.value)}
                      placeholder="Contoh: Lagu Favorit Kita"
                      className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#66524F]">
                      Artis / Keterangan (opsional)
                    </label>
                    <input
                      type="text"
                      value={mArtist}
                      onChange={(e) => setMArtist(e.target.value)}
                      placeholder="Contoh: Nama penyanyi"
                      className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                    />
                  </div>

                  {mMode === 'musicbox' && (
                    <p className="rounded-xl border border-[#EFE0DC] bg-[#FDF6F5] p-3.5 text-xs leading-relaxed text-[#66524F]">
                      Menggunakan aransemen melodi lembut bawaan tanpa perlu file tambahan.
                    </p>
                  )}

                  {mMode === 'mp3' && (
                    <div className="space-y-3 rounded-xl border border-[#EFE0DC] bg-[#FDF6F5] p-3.5">
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#DFC8C3] bg-white px-3 py-3.5 text-xs font-medium text-[#66524F] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C]">
                        <Upload className="h-4 w-4" />
                        <span>{busy ? 'Mengunggah...' : 'Unggah MP3 / WAV / M4A (maks. 15 MB)'}</span>
                        <input
                          type="file"
                          accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,audio/ogg"
                          onChange={handleAudioUpload}
                          className="hidden"
                          disabled={busy}
                        />
                      </label>
                      <div>
                        <label className="block text-xs font-medium text-[#66524F]">URL File Audio</label>
                        <input
                          type="text"
                          value={mMp3Url}
                          onChange={(e) => setMMp3Url(e.target.value)}
                          placeholder="/uploads/... atau https://..."
                          className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                        />
                      </div>
                      {mMp3Url && (
                        <audio controls src={mMp3Url} className="w-full" preload="metadata" />
                      )}
                    </div>
                  )}

                  {mMode === 'spotify' && (
                    <div className="rounded-xl border border-[#EFE0DC] bg-[#FDF6F5] p-3.5">
                      <label className="block text-xs font-medium text-[#66524F]">
                        Link Track / Album / Playlist Spotify
                      </label>
                      <input
                        type="text"
                        value={mSpotifyUrl}
                        onChange={(e) => setMSpotifyUrl(e.target.value)}
                        placeholder="https://open.spotify.com/track/..."
                        className="mt-1.5 w-full rounded-lg border border-[#E8D5D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                      />
                    </div>
                  )}

                  {mMode === 'youtube' && (
                    <div className="rounded-xl border border-[#EFE0DC] bg-[#FDF6F5] p-3.5">
                      <label className="block text-xs font-medium text-[#66524F]">Link Video YouTube</label>
                      <input
                        type="text"
                        value={mYoutubeUrl}
                        onChange={(e) => setMYoutubeUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
                        className="mt-1.5 w-full rounded-lg border border-[#E8D5D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#BE4B6C] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#A23A58] disabled:opacity-60"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{editingTrackId ? 'Simpan Perubahan Lagu' : 'Tambahkan ke Playlist'}</span>
                  </button>
                </>
              )}
            </form>

            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-semibold tabular-nums">
                    Playlist Lagu ({tracks.length} / {MAX_TRACKS})
                  </h2>
                  <p className="mt-0.5 text-xs text-[#8B7470]">
                    Khusus Owner tersimpan di database cloud dan sinkron di semua perangkat
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="hidden text-xs text-[#8B7470] sm:inline">Atur urutan putar dengan panah</span>
                  <button
                    type="button"
                    onClick={() => refreshMusic(false)}
                    disabled={musicRefreshing}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8D5D0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#66524F] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${musicRefreshing ? 'animate-spin' : ''}`} />
                    <span>Muat Ulang</span>
                  </button>
                </div>
              </div>

              {tracks.length === 0 ? (
                <div className="rounded-2xl border border-[#EFE0DC] bg-white p-10 text-center text-sm text-[#8B7470]">
                  <Music className="mx-auto mb-2 h-8 w-8 text-[#D4B5BA]" />
                  Belum ada lagu di playlist. Saat kosong, Kotak Musik bawaan akan otomatis diputar.
                </div>
              ) : (
                <div className="space-y-3">
                  {tracks.map((track, idx) => (
                    <div
                      key={track.id}
                      className="flex flex-col gap-3 rounded-xl border border-[#EFE0DC] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FCEEEF] font-serif text-lg font-semibold text-[#BE4B6C] tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate font-serif text-xl font-semibold text-[#2D1F1D]">
                            {track.title}
                          </h3>
                          <p className="truncate text-xs text-[#8B7470]">
                            {track.artist ? `${track.artist} · ` : ''}
                            {track.mode === 'musicbox'
                              ? 'Kotak Musik'
                              : track.mode === 'mp3'
                                ? 'File MP3'
                                : track.mode === 'spotify'
                                  ? 'Spotify'
                                  : 'YouTube'}
                            {idx === 0 ? ' · Lagu pembuka' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMoveTrack(idx, -1)}
                          disabled={busy || idx === 0}
                          aria-label="Pindah ke atas"
                          className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:bg-[#FDF6F5] disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveTrack(idx, 1)}
                          disabled={busy || idx === tracks.length - 1}
                          aria-label="Pindah ke bawah"
                          className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:bg-[#FDF6F5] disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditTrack(track)}
                          disabled={busy}
                          aria-label="Edit lagu"
                          className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:bg-[#FDF6F5] hover:text-[#BE4B6C]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTrack(track.id)}
                          disabled={busy}
                          aria-label="Hapus lagu"
                          className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:bg-[#FDF0F3] hover:text-[#BE4B6C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: TIMELINE */}
        {tab === 'timeline' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveTimeline}
              className="space-y-4 rounded-2xl border border-[#EFE0DC] bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold">
                  {editingTlId ? 'Edit Timeline' : 'Tambah Momen Timeline'}
                </h2>
                {editingTlId && (
                  <button
                    type="button"
                    onClick={resetTimelineForm}
                    className="cursor-pointer text-xs font-medium text-[#BE4B6C] hover:underline"
                  >
                    Batal edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">Tanggal / Periode</label>
                <input
                  type="text"
                  required
                  value={tDate}
                  onChange={(e) => setTDate(e.target.value)}
                  placeholder="Contoh: 12 Mei 2024"
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">Judul Momen</label>
                <input
                  type="text"
                  required
                  value={tTitle}
                  onChange={(e) => setTTitle(e.target.value)}
                  placeholder="Contoh: Pertama Kali Jalan Bareng"
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">Deskripsi Singkat</label>
                <textarea
                  rows={4}
                  value={tDesc}
                  onChange={(e) => setTDesc(e.target.value)}
                  placeholder="Ceritakan singkat mengapa tanggal ini berarti..."
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">Foto Pendukung (opsional)</label>
                <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#DFC8C3] bg-[#FDF6F5] px-3 py-3 text-xs font-medium text-[#66524F] hover:border-[#BE4B6C]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Unggah Foto Timeline</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleTimelineUpload}
                    className="hidden"
                    disabled={busy}
                  />
                </label>
                <input
                  type="text"
                  value={tImageUrl}
                  onChange={(e) => setTImageUrl(e.target.value)}
                  placeholder="Atau tempel URL gambar..."
                  className="mt-2 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#BE4B6C] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#A23A58] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{editingTlId ? 'Simpan Perubahan' : 'Tambahkan ke Timeline'}</span>
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              <h2 className="font-serif text-2xl font-semibold">
                Urutan Timeline ({timeline.length})
              </h2>
              {timeline.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-[#EFE0DC] bg-white p-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#BE4B6C] tabular-nums">{item.dateLabel}</p>
                    <h3 className="mt-0.5 font-serif text-xl font-semibold text-[#2D1F1D]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#66524F]">{item.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMoveTimeline(idx, -1)}
                      disabled={idx === 0}
                      className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveTimeline(idx, 1)}
                      disabled={idx === timeline.length - 1}
                      className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTlId(item.id);
                        setTDate(item.dateLabel);
                        setTTitle(item.title);
                        setTDesc(item.description);
                        setTImageUrl(item.imageUrl || '');
                      }}
                      className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:text-[#BE4B6C]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTimeline(item.id)}
                      className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:text-[#BE4B6C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: COUNTDOWN (KHUSUS OWNER) */}
        {tab === 'countdown' && (
          <div className="mx-auto max-w-xl">
            <form
              onSubmit={handleSaveCountdownMeta}
              className="space-y-4 rounded-2xl border border-[#EFE0DC] bg-white p-5 shadow-sm sm:p-7"
            >
              <div className="flex items-center gap-2.5">
                <CalendarHeart className="h-5 w-5 text-[#BE4B6C]" />
                <h2 className="font-serif text-2xl font-semibold">Menuju Hari Spesial</h2>
              </div>
              <p className="text-xs leading-relaxed text-[#66524F]">
                Hanya Owner yang dapat mengubah tanggal hitung mundur ini. Sheril hanya bisa melihat tampilannya.
              </p>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">
                  Tanggal dan Jam Target
                </label>
                <input
                  type="datetime-local"
                  required
                  value={countdown.targetIso}
                  onChange={(e) => setCountdown((prev) => ({ ...prev, targetIso: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">
                  Label Tanggal (ditampilkan di bawah judul)
                </label>
                <input
                  type="text"
                  required
                  value={countdown.dateLabel}
                  onChange={(e) => setCountdown((prev) => ({ ...prev, dateLabel: e.target.value }))}
                  placeholder="Contoh 1 Januari 2027"
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#BE4B6C] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#A23A58] disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                <span>Simpan Pengaturan Hitung Mundur</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB: KUIS */}
        {tab === 'kuis' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveQuiz}
              className="space-y-4 rounded-2xl border border-[#EFE0DC] bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold">
                  {editingQuizId ? 'Edit Pertanyaan' : 'Tambah Pertanyaan Kuis'}
                </h2>
                {editingQuizId && (
                  <button
                    type="button"
                    onClick={resetQuizForm}
                    className="cursor-pointer text-xs font-medium text-[#BE4B6C] hover:underline"
                  >
                    Batal edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">Pertanyaan</label>
                <textarea
                  rows={2}
                  required
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Contoh: Di mana pertama kali kita ketemu?"
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#66524F]">
                  Pilihan Jawaban (pilih bulatan untuk jawaban benar)
                </label>
                {qOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={qCorrect === idx}
                      onChange={() => setQCorrect(idx)}
                      aria-label={`Tandai pilihan ${idx + 1} benar`}
                      className="h-4 w-4 accent-[#BE4B6C]"
                    />
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const copy = [...qOptions];
                        copy[idx] = e.target.value;
                        setQOptions(copy);
                      }}
                      placeholder={`Pilihan ${idx + 1}${idx >= 2 ? ' (opsional)' : ''}`}
                      className="w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-1.5 text-sm outline-none focus:border-[#BE4B6C]"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">
                  Tanggapan Saat Jawaban Benar
                </label>
                <input
                  type="text"
                  value={qRight}
                  onChange={(e) => setQRight(e.target.value)}
                  placeholder="Tanggapan manis atau lucu..."
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">
                  Tanggapan Saat Jawaban Salah
                </label>
                <input
                  type="text"
                  value={qWrong}
                  onChange={(e) => setQWrong(e.target.value)}
                  placeholder="Tanggapan jahil atau hangat..."
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#BE4B6C] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#A23A58] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{editingQuizId ? 'Simpan Pertanyaan' : 'Tambahkan Pertanyaan'}</span>
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-semibold">
                    Daftar Pertanyaan ({quiz.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-[#8B7470]">
                    Khusus Owner tersimpan di database cloud dan sinkron di semua perangkat
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refreshQuiz(false)}
                  disabled={quizRefreshing}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8D5D0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#66524F] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C] disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${quizRefreshing ? 'animate-spin' : ''}`} />
                  <span>Muat Ulang</span>
                </button>
              </div>
              {quiz.map((q, idx) => (
                <div key={q.id} className="rounded-xl border border-[#EFE0DC] bg-white p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#BE4B6C] tabular-nums">Pertanyaan {idx + 1}</p>
                      <h3 className="mt-1 font-serif text-xl font-semibold text-[#2D1F1D]">
                        {q.question}
                      </h3>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuizId(q.id);
                          setQText(q.question);
                          const padded = [...q.options];
                          while (padded.length < 4) padded.push('');
                          setQOptions(padded.slice(0, 4));
                          setQCorrect(q.correctIndex);
                          setQRight(q.rightFeedback);
                          setQWrong(q.wrongFeedback);
                        }}
                        className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:text-[#BE4B6C]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuiz(q.id)}
                        className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#66524F] hover:text-[#BE4B6C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <ul className="mt-3 space-y-1 text-xs text-[#66524F]">
                    {q.options.map((opt, oi) => (
                      <li
                        key={oi}
                        className={oi === q.correctIndex ? 'font-semibold text-[#6E4D1F]' : ''}
                      >
                        {oi === q.correctIndex ? '✓ ' : '· '}
                        {opt}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: HARAPAN (MAKE A WISH) */}
        {tab === 'harapan' && (
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-semibold">
                  Doa dan Harapan ({wishes.length})
                </h2>
                <p className="mt-0.5 text-xs text-[#8B7470]">
                  Tersimpan aman di database cloud agar tetap ada saat halaman dimuat ulang dan bisa dilihat Owner di semua perangkat
                </p>
              </div>
              <button
                type="button"
                onClick={() => refreshWishes(false)}
                disabled={wishesRefreshing}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8D5D0] bg-white px-3.5 py-2 text-xs font-medium text-[#66524F] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${wishesRefreshing ? 'animate-spin' : ''}`} />
                <span>Muat Ulang</span>
              </button>
            </div>

            {wishes.length === 0 ? (
              <div className="rounded-2xl border border-[#EFE0DC] bg-white p-12 text-center text-sm text-[#8B7470]">
                <Heart className="mx-auto mb-3 h-8 w-8 text-[#D4B5BA]" />
                Belum ada doa yang masuk. Saat Sheril menulis dan menyimpan doa di halaman utama semuanya akan langsung tersimpan rapi di sini.
              </div>
            ) : (
              wishes.map((w) => (
                <article
                  key={w.id}
                  className="rounded-2xl border border-[#EFE0DC] bg-white p-6 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#8B7470] tabular-nums">
                        {w.author} ·{' '}
                        {new Date(w.createdAt).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {w.candlesBlown} lilin ditiup
                      </p>
                      <p className="mt-3 text-base leading-relaxed text-[#2D1F1D] whitespace-pre-line">
                        “{w.message}”
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteWish(w.id)}
                      aria-label="Hapus harapan"
                      className="cursor-pointer rounded-lg border border-[#EFE0DC] p-2 text-[#8B7470] hover:bg-[#FDF0F3] hover:text-[#BE4B6C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {/* TAB: PRIVASI */}
        {tab === 'privasi' && (
          <div className="mx-auto max-w-2xl space-y-6">
            <form
              onSubmit={handleSaveSettings}
              className="space-y-4 rounded-2xl border border-[#EFE0DC] bg-white p-6 shadow-sm sm:p-7"
            >
              <div className="flex items-center gap-2.5">
                <Shield className="h-5 w-5 text-[#BE4B6C]" />
                <h2 className="font-serif text-2xl font-semibold">Kode Rahasia Halaman Utama</h2>
              </div>
              <p className="text-xs leading-relaxed text-[#66524F]">
                Opsional: aktifkan kode rahasia (misalnya tanggal lahir Sheril `01012007`) agar hanya Sheril yang bisa membuka isi kejutan ini.
              </p>

              <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-[#2D1F1D]">
                <input
                  type="checkbox"
                  checked={privacyEnabled}
                  onChange={(e) => setPrivacyEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#BE4B6C]"
                />
                <span>Aktifkan kunci kode rahasia pada halaman utama</span>
              </label>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">
                  {hasPrivacyCode ? 'Ubah Kode Rahasia (kosongkan jika tidak diganti)' : 'Kode Rahasia Baru'}
                </label>
                <input
                  type="password"
                  value={privacyCode}
                  onChange={(e) => setPrivacyCode(e.target.value)}
                  placeholder="Contoh: 01012007"
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66524F]">Petunjuk untuk Sheril</label>
                <input
                  type="text"
                  value={privacyHint}
                  onChange={(e) => setPrivacyHint(e.target.value)}
                  placeholder="Tanggal lahir Sheril (DDMMYYYY)"
                  className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="cursor-pointer rounded-lg bg-[#BE4B6C] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#A23A58] disabled:opacity-60"
              >
                Simpan Pengaturan Privasi
              </button>
            </form>

            {!envManaged && (
              <form
                onSubmit={handleChangePassword}
                className="space-y-4 rounded-2xl border border-[#EFE0DC] bg-white p-6 shadow-sm sm:p-7"
              >
                <h2 className="font-serif text-2xl font-semibold">Ubah Kredensial Admin</h2>
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Email Admin</label>
                  <input
                    type="email"
                    value={pwdEmail}
                    onChange={(e) => setPwdEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Password Saat Ini</label>
                  <input
                    type="password"
                    required
                    value={currentPwd}
                    onChange={(e) => setCurrentPwd(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#66524F]">Password Baru</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="mt-1 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-2 text-sm outline-none focus:border-[#BE4B6C]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="cursor-pointer rounded-lg border border-[#BE4B6C] px-6 py-2.5 text-sm font-medium text-[#BE4B6C] transition hover:bg-[#BE4B6C] hover:text-white disabled:opacity-60"
                >
                  Perbarui Password Admin
                </button>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
