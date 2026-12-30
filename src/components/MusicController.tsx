import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ListMusic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MusicConfig, MusicTrack } from '../types';
import { MusicBoxPlayer } from '../lib/musicBox';
import { useLanguage } from '../lib/i18n';

interface MusicControllerProps {
  music: MusicConfig;
  isPlaying: boolean;
  onTogglePlay: () => void;
  autoStarted: boolean;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00.00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}.${String(secs).padStart(2, '0')}`;
}

function padTrack(num: number): string {
  return String(num).padStart(2, '0');
}

function EqualizerBars({ tone = 'gold', heightClass = 'h-3' }: { tone?: 'gold' | 'rose' | 'light'; heightClass?: string }) {
  const colorA =
    tone === 'light'
      ? 'bg-[#FCE9C8]'
      : tone === 'rose'
        ? 'bg-[#BE4B6C]'
        : 'bg-[#C8984E]';
  const colorB =
    tone === 'light'
      ? 'bg-white'
      : tone === 'rose'
        ? 'bg-[#C8984E]'
        : 'bg-[#BE4B6C]';
  return (
    <span className={`inline-flex ${heightClass} items-end gap-[2px]`} aria-hidden="true">
      <span className={`animate-eq-bar h-full w-[2px] rounded-full ${colorA}`} />
      <span
        className={`animate-eq-bar h-full w-[2px] rounded-full ${colorB}`}
        style={{ animationDelay: '0.22s' }}
      />
      <span
        className={`animate-eq-bar h-full w-[2px] rounded-full ${colorA}`}
        style={{ animationDelay: '0.44s' }}
      />
    </span>
  );
}

export function MusicController({ music, isPlaying, onTogglePlay, autoStarted }: MusicControllerProps) {
  const { t } = useLanguage();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicBoxRef = useRef<MusicBoxPlayer | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [brokenTrackIds, setBrokenTrackIds] = useState<Record<string, boolean>>({});
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const fallbackTrack = useMemo<MusicTrack>(
    () => ({
      id: 'fallback-musicbox',
      mode: 'musicbox',
      title: t.music.fallbackTitle,
      artist: t.music.fallbackArtist,
      mp3Url: '',
      spotifyUrl: '',
      youtubeUrl: '',
    }),
    [t.music.fallbackArtist, t.music.fallbackTitle],
  );

  const tracks = useMemo<MusicTrack[]>(() => {
    const list = Array.isArray(music.tracks) ? music.tracks : [];
    return list.length > 0 ? list : [fallbackTrack];
  }, [music.tracks, fallbackTrack]);

  // Keep activeIndex within bounds if Paul deletes a track
  useEffect(() => {
    if (activeIndex >= tracks.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, tracks.length]);

  // Close drawer nicely on Escape key
  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen]);

  const currentTrack = tracks[activeIndex] || tracks[0];
  const hasMultiple = tracks.length > 1;
  const isCurrentBroken =
    currentTrack.mode === 'mp3' &&
    (!currentTrack.mp3Url || Boolean(brokenTrackIds[currentTrack.id]));
  const effectiveMode = isCurrentBroken ? 'musicbox' : currentTrack.mode;
  const isEmbed =
    (effectiveMode === 'spotify' && Boolean(currentTrack.spotifyEmbedUrl)) ||
    (effectiveMode === 'youtube' && Boolean(currentTrack.youtubeEmbedUrl));

  // Reset broken-track fallback whenever playlist URLs change from Admin updates
  const tracksSignature = useMemo(
    () => tracks.map((tr) => `${tr.id}:${tr.mode}:${tr.mp3Url || ''}`).join('|'),
    [tracks],
  );
  useEffect(() => {
    setBrokenTrackIds({});
    setAudioError('');
  }, [tracksSignature]);

  // Reset scrubber when switching tracks
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
  }, [currentTrack.id, currentTrack.mp3Url]);

  // Manage Web Audio Music Box (active for musicbox mode OR seamless fallback for missing audio)
  useEffect(() => {
    if (!autoStarted || effectiveMode !== 'musicbox') {
      musicBoxRef.current?.stop();
      return;
    }
    if (!musicBoxRef.current) {
      musicBoxRef.current = new MusicBoxPlayer();
    }
    musicBoxRef.current.setMuted(muted);
    if (isPlaying) {
      musicBoxRef.current.start();
    } else {
      musicBoxRef.current.stop();
    }
    return () => {
      musicBoxRef.current?.stop();
    };
  }, [autoStarted, effectiveMode, currentTrack.id, isPlaying, muted]);

  useEffect(() => {
    return () => {
      musicBoxRef.current?.dispose();
    };
  }, []);

  // Manage MP3/M4A HTML5 Audio element
  useEffect(() => {
    const el = audioRef.current;
    if (!el || effectiveMode !== 'mp3' || !currentTrack.mp3Url) return;
    el.muted = muted;
    if (isPlaying && autoStarted) {
      setAudioError('');
      el.play().catch((err: unknown) => {
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError') {
          setAudioError(t.music.replayError);
          return;
        }
        if (errName === 'NotSupportedError') {
          setBrokenTrackIds((prev) => ({ ...prev, [currentTrack.id]: true }));
          setAudioError(t.music.fileMissingFallback);
        }
      });
    } else {
      el.pause();
    }
  }, [
    autoStarted,
    effectiveMode,
    currentTrack.mp3Url,
    currentTrack.id,
    isPlaying,
    muted,
    t.music.replayError,
    t.music.fileMissingFallback,
  ]);

  const goPrev = () => {
    setAudioError('');
    setActiveIndex((prev) => (prev - 1 + tracks.length) % tracks.length);
  };

  const goNext = () => {
    setAudioError('');
    setActiveIndex((prev) => (prev + 1) % tracks.length);
  };

  const selectTrack = (idx: number) => {
    setAudioError('');
    setActiveIndex(idx);
    if (!isPlaying) {
      onTogglePlay();
    }
  };

  const handleSeek = (value: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(duration) || duration <= 0) return;
    el.currentTime = value;
    setCurrentTime(value);
  };

  const progressPct =
    effectiveMode === 'mp3' && duration > 0
      ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
      : 0;

  if (!autoStarted) return null;

  return (
    <>
      {effectiveMode === 'mp3' && currentTrack.mp3Url && (
        <audio
          key={`${currentTrack.id}:${currentTrack.mp3Url}`}
          ref={audioRef}
          src={currentTrack.mp3Url}
          loop={!hasMultiple}
          preload="auto"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onDurationChange={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime || 0);
          }}
          onCanPlay={() => {
            if (isPlaying && autoStarted) {
              audioRef.current?.play().catch(() => {});
            }
          }}
          onEnded={() => {
            if (hasMultiple) goNext();
          }}
          onError={() => {
            setBrokenTrackIds((prev) => ({ ...prev, [currentTrack.id]: true }));
            setAudioError(t.music.fileMissingFallback);
          }}
        />
      )}

      {/* Elegant floating music dock + frosted velvet-rose player drawer */}
      <div
        ref={rootRef}
        className="fixed right-3.5 bottom-3.5 z-40 flex flex-col items-end gap-2.5 sm:right-5 sm:bottom-5"
      >
        {panelOpen && (
          <div className="animate-fade-up relative w-[min(324px,calc(100vw-1.5rem))] overflow-hidden rounded-[26px] border border-[#EEDAD6]/90 bg-gradient-to-b from-[#FFFCFB]/97 via-[#FFF8F6]/97 to-[#FCEEF1]/96 shadow-[0_26px_64px_-18px_rgba(116,42,66,0.36),0_8px_20px_-10px_rgba(200,152,78,0.18)] backdrop-blur-2xl">
            {/* Soft ambient sakura glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-[#F6C8D6]/35 blur-2xl"
            />
            {/* Delicate champagne-gold top hairline */}
            <div
              aria-hidden="true"
              className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#DFBE82]/85 to-transparent"
            />

            {/* Header with rotating vinyl disc emblem + title */}
            <div className="relative flex items-center gap-3 px-4 pt-4 pb-3">
              {/* Miniature rotating vinyl disc */}
              <div
                aria-hidden="true"
                className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-[0_8px_20px_-8px_rgba(92,34,52,0.55)] ring-1 ring-[#E5C994]/50"
              >
                <div
                  className="animate-vinyl-spin flex h-full w-full items-center justify-center rounded-full bg-[radial-gradient(circle_at_center,#4A2431_0%,#2C1820_42%,#3D212B_62%,#1F1016_100%)]"
                  style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
                >
                  {/* Concentric groove rings */}
                  <span className="absolute inset-1.5 rounded-full border border-white/10" />
                  <span className="absolute inset-2.5 rounded-full border border-white/10" />
                  {/* Subtle champagne sheen */}
                  <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_30deg,transparent_0deg,rgba(247,225,181,0.16)_45deg,transparent_95deg,transparent_210deg,rgba(247,225,181,0.14)_250deg,transparent_300deg)]" />
                  {/* Center blush-gold label */}
                  <span className="relative flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[#E5C994] bg-gradient-to-br from-[#FBE7ED] to-[#D97C98]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2D1F1D]" />
                  </span>
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-serif text-[18px] leading-snug font-semibold tracking-[-0.01em] text-[#2D1F1D]">
                  {currentTrack.title}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium tracking-[0.015em] text-[#8B7470]">
                  {currentTrack.artist || t.music.modes[currentTrack.mode]}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                aria-label={t.music.collapseAria}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center self-start rounded-full border border-[#EFE0DC]/80 bg-white/80 text-[#7A635E] transition hover:border-[#D5AC69] hover:bg-white hover:text-[#AE3E60]"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>

            {/* Inline embed player when expanded */}
            {isEmbed && isPlaying && (
              <div className="mx-4 mb-3 overflow-hidden rounded-2xl border border-[#EEDAD6] bg-[#FDF6F5] shadow-inner">
                {currentTrack.mode === 'spotify' && currentTrack.spotifyEmbedUrl && (
                  <iframe
                    key={currentTrack.id}
                    title={currentTrack.title || 'Spotify Player'}
                    src={currentTrack.spotifyEmbedUrl}
                    width="100%"
                    height="80"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="block border-0"
                  />
                )}
                {currentTrack.mode === 'youtube' && currentTrack.youtubeEmbedUrl && (
                  <iframe
                    key={currentTrack.id}
                    title={currentTrack.title || 'YouTube Player'}
                    src={currentTrack.youtubeEmbedUrl}
                    width="100%"
                    height="152"
                    allow="autoplay; encrypted-media; picture-in-picture"
                    loading="lazy"
                    className="block border-0"
                  />
                )}
              </div>
            )}

            {/* Interactive progress bar for audio files */}
            {!isEmbed && effectiveMode === 'mp3' && (
              <div className="px-4 pb-2">
                <div className="relative flex h-4 items-center">
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#EFE0DC]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#BE4B6C] via-[#C96480] to-[#C8984E] transition-[width] duration-150"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={duration > 0 ? duration : 100}
                    step={0.5}
                    value={duration > 0 ? Math.min(currentTime, duration) : 0}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    disabled={duration <= 0}
                    aria-label={currentTrack.title}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-medium text-[#9A837E] tabular-nums">
                  <span>{formatTime(currentTime)}</span>
                  <span>{duration > 0 ? formatTime(duration) : '--.--'}</span>
                </div>
              </div>
            )}

            {/* Ambient subtle divider line for music box mode */}
            {!isEmbed && effectiveMode === 'musicbox' && (
              <div className="px-4 pb-2">
                <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-[#F1DFE2]">
                  {isPlaying && (
                    <div className="animate-shimmer-sweep h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#C8984E] to-transparent" />
                  )}
                </div>
              </div>
            )}

            {/* Balanced playback transport controls */}
            <div className="relative flex items-center justify-between px-4 pt-1 pb-4">
              <span className="min-w-[44px] text-[11px] font-medium tracking-[0.06em] text-[#9A837E] tabular-nums">
                {padTrack(activeIndex + 1)} / {padTrack(tracks.length)}
              </span>

              <div className="flex items-center gap-2">
                {hasMultiple && (
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={t.music.prevAria}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-transparent text-[#5E4945] transition hover:border-[#EEDAD6] hover:bg-white/90 hover:text-[#AE3E60]"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? t.music.pauseAria : t.music.playAria}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#E5C994]/40 bg-gradient-to-br from-[#C45071] via-[#B44364] to-[#9B3352] text-white shadow-[0_12px_26px_-10px_rgba(166,61,92,0.72),inset_0_1px_0_rgba(255,255,255,0.3)] transition duration-200 hover:-translate-y-[1px] hover:brightness-105"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 pl-0.5" />}
                </button>
                {hasMultiple && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={t.music.nextAria}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-transparent text-[#5E4945] transition hover:border-[#EEDAD6] hover:bg-white/90 hover:text-[#AE3E60]"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex min-w-[44px] justify-end">
                {!isEmbed && (
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? t.music.unmuteAria : t.music.muteAria}
                    className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                      muted
                        ? 'border-[#E8CDD2] bg-[#FCEEEF] text-[#AE3E60]'
                        : 'border-transparent text-[#6E5854] hover:border-[#EEDAD6] hover:bg-white/90 hover:text-[#AE3E60]'
                    }`}
                  >
                    {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                )}
              </div>
            </div>

            {/* Refined scrollable playlist */}
            {hasMultiple && (
              <div className="border-t border-[#F0DCD9]/90 bg-white/75 backdrop-blur-md">
                <div className="flex items-center justify-center gap-2 px-4 py-2">
                  <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-transparent to-[#EEDAD6]" />
                  <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-[#C8984E]" />
                  <span className="text-[10px] font-semibold tracking-[0.14em] text-[#8B7470] uppercase">
                    {tracks.length} {t.music.modes.mp3}
                  </span>
                  <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-[#C8984E]" />
                  <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-l from-transparent to-[#EEDAD6]" />
                </div>

                <div className="max-h-52 overflow-y-auto px-2 pb-2">
                  <div className="space-y-0.5">
                    {tracks.map((track, idx) => {
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => selectTrack(idx)}
                          className={`group relative flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left transition duration-150 ${
                            active
                              ? 'bg-gradient-to-r from-[#FDF0F3] to-[#FCE9EF]/70 text-[#A9395A] ring-1 ring-[#F0CCD7]/60'
                              : 'text-[#3B2A27] hover:bg-[#FDF6F5]'
                          }`}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-[#BE4B6C] to-[#C8984E]"
                            />
                          )}

                          <span className="flex h-6 w-6 shrink-0 items-center justify-center text-[11px] font-semibold tabular-nums">
                            {active && isPlaying ? (
                              <EqualizerBars tone="rose" heightClass="h-3" />
                            ) : (
                              <span className={active ? 'text-[#AE3E60]' : 'text-[#A08A84] group-hover:text-[#AE3E60]'}>
                                {padTrack(idx + 1)}
                              </span>
                            )}
                          </span>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-medium leading-tight">
                              {track.title}
                            </p>
                            <p className="mt-0.5 truncate text-[10px] text-[#8B7470]">
                              {track.artist || t.music.modes[track.mode]}
                            </p>
                          </div>

                          {active && isPlaying && (
                            <span className="shrink-0 text-[9px] font-semibold tracking-[0.06em] text-[#C8984E] uppercase">
                              {t.music.nowPlaying}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {(isCurrentBroken ? t.music.fileMissingFallback : audioError) && (
              <p className="border-t border-[#F0DCD9] bg-[#FDF0F3] px-4 py-2 text-[10.5px] font-medium leading-relaxed text-[#A23A58]">
                {isCurrentBroken ? t.music.fileMissingFallback : audioError}
              </p>
            )}
          </div>
        )}

        {/* Elegant frosted floating music pill */}
        <div className="flex items-center gap-1 rounded-full border border-[#EBD5D1]/90 bg-[#FFFCFB]/90 p-1 shadow-[0_14px_34px_-12px_rgba(143,61,87,0.38),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl transition duration-200 hover:border-[#D9B684]">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? t.music.pauseAria : t.music.playAria}
            title={currentTrack.title}
            className="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E5C994]/35 bg-gradient-to-br from-[#C45071] to-[#9E3654] text-white shadow-[0_8px_18px_-8px_rgba(166,61,92,0.68)] transition hover:brightness-105"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 pl-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen((o) => !o)}
            aria-label={panelOpen ? t.music.closeListAria : t.music.openListAria}
            aria-expanded={panelOpen}
            title={currentTrack.title}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-full pr-3 pl-2 text-[11px] font-medium text-[#5A4642] transition hover:bg-[#FCEEEF]/80 hover:text-[#AE3E60]"
          >
            {isPlaying ? (
              <EqualizerBars tone="gold" heightClass="h-3" />
            ) : (
              <ListMusic className="h-3.5 w-3.5 shrink-0 text-[#C8984E]" />
            )}
            <span className="hidden max-w-[116px] truncate sm:inline">{currentTrack.title}</span>
            {hasMultiple && (
              <span className="text-[10.5px] font-semibold tracking-[0.04em] text-[#8B7470] tabular-nums">
                {padTrack(activeIndex + 1)}/{padTrack(tracks.length)}
              </span>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
