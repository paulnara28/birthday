import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Cake,
  Flower2,
  Gift,
  Heart,
  Music,
  RotateCcw,
  Star,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import type { GalleryItem } from '../types';
import { launchConfetti } from '../lib/confetti';
import { useLanguage, type TranslationDict } from '../lib/i18n';

interface MemoryMatchingGameProps {
  gallery: GalleryItem[];
}

type MotifKey = keyof TranslationDict['memory']['motifs'];

interface CardPairSource {
  pairKey: string;
  label: string;
  motifKey?: MotifKey;
  imageUrl?: string;
  Icon?: LucideIcon;
  accent?: string;
}

interface BoardCard extends CardPairSource {
  uid: string;
}

const FALLBACK_PAIRS: CardPairSource[] = [
  { pairKey: 'motif-heart', label: 'Kasih', motifKey: 'heart', Icon: Heart, accent: '#BE4B6C' },
  { pairKey: 'motif-flower', label: 'Sakura', motifKey: 'flower', Icon: Flower2, accent: '#D87595' },
  { pairKey: 'motif-cake', label: 'Kue', motifKey: 'cake', Icon: Cake, accent: '#C8984E' },
  { pairKey: 'motif-gift', label: 'Hadiah', motifKey: 'gift', Icon: Gift, accent: '#BE4B6C' },
  { pairKey: 'motif-music', label: 'Melodi', motifKey: 'music', Icon: Music, accent: '#B4843E' },
  { pairKey: 'motif-star', label: 'Bintang', motifKey: 'star', Icon: Star, accent: '#C8984E' },
  { pairKey: 'motif-sun', label: 'Mentari', motifKey: 'sun', Icon: Sun, accent: '#D08D42' },
];

const PAIR_COUNT = 6;

function shuffleArray<T>(list: T[]): T[] {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function getUniqueAlbumPhotos(gallery: GalleryItem[]): GalleryItem[] {
  const seen = new Set<string>();
  const unique: GalleryItem[] = [];
  for (const item of gallery) {
    if (item.kind !== 'image' || !item.url) continue;
    const key = item.url.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
  }
  return unique;
}

function buildDeck(gallery: GalleryItem[]): BoardCard[] {
  const uniquePhotos = getUniqueAlbumPhotos(gallery);
  const pickedPhotos = shuffleArray(uniquePhotos).slice(0, PAIR_COUNT);
  const photoSources: CardPairSource[] = pickedPhotos.map((item) => ({
    pairKey: `img-${item.id}`,
    label: item.title || 'Kenangan',
    imageUrl: item.url,
  }));

  const needed = Math.max(0, PAIR_COUNT - photoSources.length);
  const sources = [...photoSources, ...FALLBACK_PAIRS.slice(0, needed)];

  const doubled: BoardCard[] = [];
  sources.forEach((src) => {
    doubled.push({ ...src, uid: `${src.pairKey}-a` });
    doubled.push({ ...src, uid: `${src.pairKey}-b` });
  });
  return shuffleArray(doubled);
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function MemoryMatchingGame({ gallery }: MemoryMatchingGameProps) {
  const { t } = useLanguage();
  const uniquePhotos = useMemo(() => getUniqueAlbumPhotos(gallery), [gallery]);
  const gallerySignature = useMemo(
    () => uniquePhotos.map((p) => p.url).join('|'),
    [uniquePhotos],
  );
  const hasCustomPhotos = uniquePhotos.length > 0;

  const [deck, setDeck] = useState<BoardCard[]>(() => buildDeck(gallery));
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedKeys, setMatchedKeys] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [started, setStarted] = useState(false);
  const [locked, setLocked] = useState(false);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const mismatchTimerRef = useRef<number | null>(null);
  const lastSignatureRef = useRef<string>(gallerySignature);

  // Rebuild deck automatically whenever album photo pool changes (e.g. async load)
  useEffect(() => {
    if (lastSignatureRef.current === gallerySignature) return;
    lastSignatureRef.current = gallerySignature;
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    setDeck(buildDeck(gallery));
    setFlippedUids([]);
    setMatchedKeys([]);
    setMoves(0);
    setElapsedSec(0);
    setStarted(false);
    setLocked(false);
  }, [gallery, gallerySignature]);

  const won = matchedKeys.length === PAIR_COUNT;

  useEffect(() => {
    if (!started || won) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, won]);

  useEffect(() => {
    return () => {
      if (mismatchTimerRef.current !== null) {
        window.clearTimeout(mismatchTimerRef.current);
      }
    };
  }, []);

  const handleRestart = () => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    setDeck(buildDeck(gallery));
    setFlippedUids([]);
    setMatchedKeys([]);
    setMoves(0);
    setElapsedSec(0);
    setStarted(false);
    setLocked(false);
  };

  const handleFlip = (card: BoardCard) => {
    if (locked || won) return;
    if (flippedUids.includes(card.uid) || matchedKeys.includes(card.pairKey)) return;

    if (!started) setStarted(true);

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length < 2) return;

    setMoves((m) => m + 1);
    const first = deck.find((c) => c.uid === nextFlipped[0]);
    if (first && first.pairKey === card.pairKey) {
      const nextMatched = [...matchedKeys, card.pairKey];
      setMatchedKeys(nextMatched);
      setFlippedUids([]);
      if (nextMatched.length === PAIR_COUNT) {
        launchConfetti(2800, 120);
      }
    } else {
      setLocked(true);
      mismatchTimerRef.current = window.setTimeout(() => {
        setFlippedUids([]);
        setLocked(false);
        mismatchTimerRef.current = null;
      }, 720);
    }
  };

  return (
    <div>
      {/* Stats bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 text-[11px] text-[#8B7470] tabular-nums sm:gap-3 sm:text-xs">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span>
            {t.memory.pairs}{' '}
            <strong className="font-semibold text-[#2D1F1D]">
              {matchedKeys.length} / {PAIR_COUNT}
            </strong>
          </span>
          <span>
            {t.memory.moves}{' '}
            <strong className="font-semibold text-[#2D1F1D]">{moves}</strong>
          </span>
          <span>
            {t.memory.time}{' '}
            <strong className="font-semibold text-[#2D1F1D]">
              {formatClock(elapsedSec)}
            </strong>
          </span>
        </div>
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-[#F0DCE0] bg-[#FFF8F7] px-3 py-1 text-[11px] font-medium text-[#BE4B6C] transition hover:border-[#E5C994] hover:bg-[#FCEEEF] sm:text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{t.memory.shuffle}</span>
        </button>
      </div>

      {!hasCustomPhotos && (
        <p className="mt-2.5 text-[11px] text-[#9E8782]">
          {t.memory.photoNote}
        </p>
      )}

      {won ? (
        <div className="animate-fade-up py-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#EBD5B3] bg-[#FBF5EE] text-[#C8984E]">
            <Heart className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-serif text-2xl font-semibold text-[#2D1F1D] sm:text-3xl">
            {t.memory.wonTitle}
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#66524F]">
            {t.memory.wonSummary(moves, formatClock(elapsedSec))}
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="#harapan"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#BE4B6C] px-6 py-2.5 text-sm font-medium text-white shadow-[0_8px_18px_-8px_rgba(190,75,108,0.55)] transition hover:bg-[#A23A58] sm:w-auto"
            >
              <span>{t.memory.toCake}</span>
              <ArrowDown className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#EFE0DC] bg-white px-5 py-2.5 text-sm font-medium text-[#66524F] transition hover:bg-[#FCEEEF] sm:w-auto"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.memory.playAgain}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-5 sm:grid-cols-4 sm:gap-3.5">
          {deck.map((card) => {
            const isMatched = matchedKeys.includes(card.pairKey);
            const isFlipped = isMatched || flippedUids.includes(card.uid);
            const Icon = card.Icon;
            const cardLabel = card.motifKey ? t.memory.motifs[card.motifKey] : card.label;
            const showPhoto = Boolean(card.imageUrl) && !brokenUrls[card.imageUrl || ''];
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(card)}
                disabled={isMatched}
                aria-label={isFlipped ? cardLabel : t.memory.hiddenCardAria}
                className="group relative aspect-[4/5] w-full cursor-pointer [perspective:900px] focus:outline-none disabled:cursor-default"
              >
                <div
                  className={`relative h-full w-full transition-transform duration-400 [transform-style:preserve-3d] ${
                    isFlipped ? '[transform:rotateY(180deg)]' : ''
                  }`}
                >
                  {/* Card back */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-[#F0DCE0] bg-[linear-gradient(155deg,#FFF5F4_0%,#FAD6E1_100%)] shadow-xs transition group-hover:border-[#E5C994] [backface-visibility:hidden] sm:rounded-2xl">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#EBD5B3] bg-white/90 text-[#C8984E] sm:h-9 sm:w-9">
                      <Heart className="h-3.5 w-3.5 fill-[#FCE0E8] text-[#BE4B6C] sm:h-4 sm:w-4" />
                    </div>
                  </div>

                  {/* Card face */}
                  <div
                    className={`absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-xl border bg-white p-1 text-center shadow-xs [backface-visibility:hidden] [transform:rotateY(180deg)] sm:rounded-2xl sm:p-1.5 ${
                      isMatched
                        ? 'border-[#C8984E] ring-2 ring-[#C8984E]/25'
                        : 'border-[#F0DCE0]'
                    }`}
                  >
                    {showPhoto ? (
                      <div className="relative h-full w-full overflow-hidden rounded-lg sm:rounded-xl">
                        <img
                          src={card.imageUrl}
                          alt={cardLabel}
                          loading="lazy"
                          onError={() => {
                            if (card.imageUrl) {
                              setBrokenUrls((prev) => ({ ...prev, [card.imageUrl!]: true }));
                            }
                          }}
                          className="h-full w-full object-cover object-[50%_25%]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#241317]/65 via-[#241317]/20 to-transparent px-1.5 pt-4 pb-1"
                        >
                          <span className="line-clamp-1 block text-[9.5px] font-medium leading-tight text-white drop-shadow-xs sm:text-[10.5px]">
                            {cardLabel}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F0DCE0] bg-[#FDF6F5] sm:h-11 sm:w-11">
                          {Icon && (
                            <Icon
                              className="h-4 w-4 sm:h-5 sm:w-5"
                              style={{ color: card.accent || '#BE4B6C' }}
                            />
                          )}
                        </div>
                        <span className="mt-1.5 line-clamp-1 font-serif text-xs font-semibold text-[#2D1F1D] sm:mt-2 sm:text-sm">
                          {cardLabel}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
