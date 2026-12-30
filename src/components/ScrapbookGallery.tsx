import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Play, X } from 'lucide-react';
import type { GalleryItem } from '../types';
import { EditorialMotif } from './EditorialMotif';
import { BotanicalDivider } from './BotanicalDivider';
import { SectionLabel } from './SectionLabel';
import { ScrollReveal } from './ScrollEffects';
import { useLanguage } from '../lib/i18n';

interface ScrapbookGalleryProps {
  items: GalleryItem[];
  senderName?: string;
}

const ALL_CAT = '__all__';
const INITIAL_VISIBLE_COUNT = 6;
const MAX_VISIBLE_DOTS = 7;

export function ScrapbookGallery({ items, senderName = 'Nara' }: ScrapbookGalleryProps) {
  const { t } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<string>(ALL_CAT);
  const [showAll, setShowAll] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const [mediaOrientations, setMediaOrientations] = useState<
    Record<string, 'portrait' | 'landscape' | 'square'>
  >({});

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return [ALL_CAT, ...Array.from(set)];
  }, [items]);

  const effectiveCategory = categories.includes(activeCategory) ? activeCategory : ALL_CAT;

  const filtered = useMemo(() => {
    if (effectiveCategory === ALL_CAT) return items;
    return items.filter((item) => item.category === effectiveCategory);
  }, [items, effectiveCategory]);

  const hasMore = filtered.length > INITIAL_VISIBLE_COUNT;
  const visibleItems = useMemo(
    () => (showAll ? filtered : filtered.slice(0, INITIAL_VISIBLE_COUNT)),
    [filtered, showAll],
  );

  const selectedItem = selectedIndex !== null ? filtered[selectedIndex] : null;
  const selectedOrientation = selectedItem ? mediaOrientations[selectedItem.id] || 'landscape' : 'landscape';

  const recordOrientation = (id: string, w: number, h: number) => {
    if (!w || !h) return;
    const ratio = w / h;
    const orientation: 'portrait' | 'landscape' | 'square' =
      ratio < 0.88 ? 'portrait' : ratio > 1.18 ? 'landscape' : 'square';
    setMediaOrientations((prev) => (prev[id] === orientation ? prev : { ...prev, [id]: orientation }));
  };

  useEffect(() => {
    if (selectedIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      }
      if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) => (prev === null ? null : (prev - 1 + filtered.length) % filtered.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedIndex, filtered.length]);

  const modalMaxWidth =
    selectedOrientation === 'portrait'
      ? 'max-w-[860px]'
      : selectedOrientation === 'square'
        ? 'max-w-[920px]'
        : 'max-w-5xl';

  // Sliding dot window so 45+ photos never overflow horizontally on mobile
  const dotWindow = useMemo(() => {
    const total = filtered.length;
    if (total <= MAX_VISIBLE_DOTS) {
      return { start: 0, end: total };
    }
    const current = selectedIndex ?? 0;
    const half = Math.floor(MAX_VISIBLE_DOTS / 2);
    let start = Math.max(0, current - half);
    let end = start + MAX_VISIBLE_DOTS;
    if (end > total) {
      end = total;
      start = Math.max(0, end - MAX_VISIBLE_DOTS);
    }
    return { start, end };
  }, [filtered.length, selectedIndex]);

  return (
    <section id="galeri" className="cotton-paper scroll-mt-20 border-t border-[#EFE0DC] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal variant="fade-up" className="flex flex-col items-center gap-5 text-center sm:gap-6">
          <div>
            <SectionLabel>{t.gallery.badge}</SectionLabel>
            <h2 className="heading-editorial mt-2 pb-1 text-[1.65rem] font-semibold leading-[1.2] sm:text-[2.45rem]">
              {t.gallery.title}
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-[13.5px] leading-relaxed text-[#66524F] sm:mt-3 sm:text-base">
              {t.gallery.subtitle}
            </p>
          </div>

          <div className="w-full max-w-xs">
            <BotanicalDivider />
          </div>

          {categories.length > 2 && (
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#EED9D6] bg-white/95 p-1.5 shadow-[0_10px_26px_-18px_rgba(178,88,110,0.34)] [scrollbar-width:none] sm:flex-wrap sm:justify-center">
              {categories.map((cat) => {
                const isActive = effectiveCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat);
                      setShowAll(false);
                      setSelectedIndex(null);
                    }}
                    className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium tracking-[0.02em] transition-all duration-300 sm:px-4 ${
                      isActive
                        ? 'bg-gradient-to-r from-[#BE4B6C] to-[#A63D5C] text-white shadow-[0_8px_18px_-8px_rgba(166,61,92,0.62)]'
                        : 'text-[#6E5652] hover:bg-[#FCEEEF]/80 hover:text-[#B84E6F]'
                    }`}
                  >
                    {cat === ALL_CAT ? t.common.all : cat}
                  </button>
                );
              })}
            </div>
          )}
        </ScrollReveal>

        {filtered.length === 0 ? (
          <div className="pressed-frame mt-10 rounded-[24px] border border-[#EED9DC] bg-white/90 p-10 text-center font-serif text-base italic text-[#8B7470] sm:p-12">
            {t.gallery.emptyCategory(senderName)}
          </div>
        ) : (
          <>
            <div
              className={`mt-8 grid gap-3 sm:mt-12 sm:gap-6 lg:gap-7 ${
                visibleItems.length === 1
                  ? 'mx-auto max-w-md grid-cols-1'
                  : visibleItems.length === 2 || visibleItems.length === 4
                    ? 'mx-auto max-w-4xl grid-cols-2 sm:gap-8'
                    : 'grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {visibleItems.map((item, idx) => {
                const hasValidUrl = Boolean(item.url) && !brokenUrls[item.id];
                const isPairGrid = visibleItems.length === 2 || visibleItems.length === 4;
              return (
                <ScrollReveal
                  key={`${effectiveCategory}-${item.id}`}
                  variant="fade-up"
                  delay={(idx % (isPairGrid ? 2 : 3)) * 55}
                  duration={680}
                  className="h-full"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className="pressed-frame group relative flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-[18px] border border-[#EED9DC] bg-gradient-to-b from-white via-[#FFFBFC] to-[#FCF1F4]/85 p-2 pb-3 text-left transition-all duration-500 ease-out hover:z-10 hover:-translate-y-1.5 hover:border-[#DFBE82] hover:shadow-[0_24px_46px_-22px_rgba(166,61,92,0.34)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8984E] sm:rounded-[24px] sm:p-3.5 sm:pb-5"
                  >
                    {/* Subtle champagne-gold top hairline */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[#DFBE82]/80 to-transparent sm:inset-x-6"
                    />
                    {/* Sweeping light sheen on hover */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[18px] sm:rounded-[24px]">
                      <div className="h-full w-1/3 -translate-x-[140%] skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/55 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-[420%]" />
                    </div>

                    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[12px] border border-[#F2E2E5]/80 bg-[#FCEEEF] sm:rounded-[16px]">
                      {hasValidUrl ? (
                        item.kind === 'video' ? (
                          <div className="relative h-full w-full">
                            <video
                              src={item.url}
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                              muted
                              playsInline
                              preload="metadata"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-[#2D1F1D]/20 transition duration-300 group-hover:bg-[#2D1F1D]/30">
                              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#BE4B6C] shadow-md transition-transform duration-300 group-hover:scale-110 sm:h-12 sm:w-12">
                                <Play className="h-4 w-4 fill-current pl-0.5 sm:h-5 sm:w-5" />
                              </span>
                            </div>
                          </div>
                        ) : (
                          <>
                            <img
                              src={item.url}
                              alt={item.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              onLoad={(e) => {
                                recordOrientation(
                                  item.id,
                                  e.currentTarget.naturalWidth,
                                  e.currentTarget.naturalHeight,
                                );
                              }}
                              onError={() => setBrokenUrls((prev) => ({ ...prev, [item.id]: true }))}
                              className="h-full w-full object-cover object-[50%_26%] transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2D1F1D]/16 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                            />
                          </>
                        )
                      ) : (
                        <EditorialMotif motif={item.motif} title={item.title} dateLabel={item.dateLabel} />
                      )}
                    </div>

                    <div className="relative mt-2.5 flex flex-1 flex-col px-0.5 sm:mt-4 sm:px-1.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-medium uppercase tracking-[0.09em] text-[#9A7A72] sm:gap-2 sm:text-[10.5px] sm:tracking-[0.13em]">
                        <span className="truncate">{item.dateLabel}</span>
                        <span aria-hidden="true" className="hidden h-1 w-1 rotate-45 bg-[#C8984E] sm:inline-block" />
                        <span className="hidden text-[#B84E6F] sm:inline">{item.category}</span>
                      </div>
                      <h3 className="heading-editorial mt-1 line-clamp-2 pb-0.5 text-[14px] font-semibold leading-[1.24] transition-colors sm:mt-2 sm:text-[1.35rem] sm:leading-[1.25]">
                        {item.title}
                      </h3>
                      <div className="mt-1.5 flex flex-1 items-end justify-between gap-2 sm:mt-2 sm:gap-3">
                        <p className="line-clamp-2 flex-1 text-[11px] leading-snug text-[#6E5652] sm:text-[13.5px] sm:leading-relaxed">
                          {item.caption}
                        </p>
                        <span
                          aria-hidden="true"
                          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E6CA96] bg-gradient-to-b from-white to-[#FDF5EA] text-[#B8863B] shadow-[0_6px_14px_-8px_rgba(200,152,78,0.45)] transition-all duration-300 group-hover:translate-x-0.5 group-hover:border-transparent group-hover:bg-gradient-to-r group-hover:from-[#BE4B6C] group-hover:to-[#A63D5C] group-hover:text-white group-hover:shadow-[0_8px_18px_-8px_rgba(166,61,92,0.6)] sm:flex"
                        >
                          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                </ScrollReveal>
              );
            })}
            </div>

            {hasMore && (
              <div className="mt-9 flex justify-center sm:mt-11">
                <button
                  type="button"
                  onClick={() => {
                    if (showAll) {
                      setShowAll(false);
                      document.getElementById('galeri')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                      setShowAll(true);
                    }
                  }}
                  aria-expanded={showAll}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[#E5C9C6] bg-white/95 px-6 py-2.5 text-sm font-medium text-[#A63D5C] shadow-[0_10px_24px_-14px_rgba(166,61,92,0.38)] transition duration-200 hover:-translate-y-0.5 hover:border-[#C8984E] hover:bg-gradient-to-r hover:from-[#BE4B6C] hover:to-[#A63D5C] hover:text-white hover:shadow-[0_14px_28px_-14px_rgba(166,61,92,0.52)]"
                >
                  <span>{showAll ? t.gallery.showLess : t.gallery.viewAll(filtered.length)}</span>
                  {showAll ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Museum-grade Lightbox Modal rendered via portal above sticky navbar */}
      {selectedItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#231416]/82 p-3 sm:p-7"
            role="dialog"
            aria-modal="true"
            aria-label={selectedItem.title}
            onClick={() => setSelectedIndex(null)}
          >
            <div
              className={`animate-fade-up relative flex max-h-[92vh] w-full ${modalMaxWidth} flex-col overflow-hidden rounded-[24px] border border-[#EBD6D2] bg-white shadow-[0_34px_90px_-28px_rgba(24,12,15,0.68)] sm:max-h-[88vh] sm:rounded-[28px] md:flex-row`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Delicate champagne-gold top hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 top-0 z-30 h-px bg-gradient-to-r from-transparent via-[#DFBE82] to-transparent"
              />

              {/* Close button */}
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                aria-label={t.gallery.closeModalAria}
                className="absolute top-3 right-3 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E9D3CE] bg-white text-[#5B4542] shadow-[0_8px_18px_-10px_rgba(45,25,28,0.35)] transition hover:border-[#C8984E] hover:bg-[#FCEEEF] hover:text-[#B84E6F] sm:top-3.5 sm:right-3.5"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Left matte museum frame stage */}
              <div className="relative flex max-h-[50vh] min-h-[220px] flex-1 items-center justify-center bg-gradient-to-b from-[#FCF6F4] via-[#F9EFEA] to-[#F4E6E2] p-4 sm:p-7 md:max-h-[88vh] md:min-h-[460px]">
                {/* Subtle inner botanical frame border */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2.5 rounded-[18px] border border-[#E6D0C9]/65 sm:inset-4 sm:rounded-[20px]"
                />

                {selectedItem.url && !brokenUrls[selectedItem.id] ? (
                  selectedItem.kind === 'video' ? (
                    <video
                      src={selectedItem.url}
                      controls
                      autoPlay
                      playsInline
                      onLoadedMetadata={(e) =>
                        recordOrientation(
                          selectedItem.id,
                          e.currentTarget.videoWidth,
                          e.currentTarget.videoHeight,
                        )
                      }
                      className="relative z-10 h-auto max-h-[42vh] w-auto max-w-full rounded-[16px] bg-black object-contain shadow-[0_18px_40px_-14px_rgba(45,25,28,0.38)] md:max-h-[76vh]"
                    />
                  ) : (
                    <div className="relative z-10 flex items-center justify-center overflow-hidden rounded-[18px] border border-white bg-white p-1 shadow-[0_20px_48px_-18px_rgba(64,34,40,0.38)] sm:rounded-[20px] sm:p-1.5">
                      <img
                        src={selectedItem.url}
                        alt={selectedItem.title}
                        referrerPolicy="no-referrer"
                        onLoad={(e) =>
                          recordOrientation(
                            selectedItem.id,
                            e.currentTarget.naturalWidth,
                            e.currentTarget.naturalHeight,
                          )
                        }
                        className="block h-auto max-h-[40vh] w-auto max-w-full rounded-[14px] object-contain md:max-h-[72vh]"
                      />
                    </div>
                  )
                ) : (
                  <div className="relative z-10 aspect-[4/3] w-full max-w-md overflow-hidden rounded-[18px] shadow-sm">
                    <EditorialMotif
                      motif={selectedItem.motif}
                      title={selectedItem.title}
                      dateLabel={selectedItem.dateLabel}
                    />
                  </div>
                )}

                {filtered.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIndex((prev) =>
                          prev === null ? null : (prev - 1 + filtered.length) % filtered.length,
                        )
                      }
                      aria-label={t.gallery.prevAria}
                      className="absolute left-2.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#E8D2CD] bg-white text-[#4E3936] shadow-[0_8px_18px_-10px_rgba(45,25,28,0.38)] transition hover:border-[#C8984E] hover:bg-[#FFF9F8] hover:text-[#B84E6F] sm:left-4 sm:h-10 sm:w-10"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIndex((prev) => (prev === null ? null : (prev + 1) % filtered.length))
                      }
                      aria-label={t.gallery.nextAria}
                      className="absolute right-2.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#E8D2CD] bg-white text-[#4E3936] shadow-[0_8px_18px_-10px_rgba(45,25,28,0.38)] transition hover:border-[#C8984E] hover:bg-[#FFF9F8] hover:text-[#B84E6F] sm:right-4 sm:h-10 sm:w-10"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Right refined editorial story column */}
              <div className="flex max-h-[42vh] w-full shrink-0 flex-col justify-between overflow-y-auto border-t border-[#F0DDD9] bg-gradient-to-b from-white to-[#FFFBF9] p-5 sm:p-7 md:max-h-[88vh] md:w-[340px] md:border-t-0 md:border-l md:p-8 lg:w-[360px]">
                <div className="md:pr-8">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-medium uppercase tracking-[0.13em] text-[#9A7A72] sm:text-[10.5px] sm:tracking-[0.14em]">
                    <span>{selectedItem.dateLabel}</span>
                    <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-[#C8984E]" />
                    <span className="text-[#B84E6F]">{selectedItem.category}</span>
                  </div>

                  <h3 className="heading-editorial mt-2 pb-0.5 text-[1.4rem] font-semibold leading-[1.2] sm:mt-2.5 sm:text-[1.85rem]">
                    {selectedItem.title}
                  </h3>

                  <p className="mt-3 border-l-2 border-[#DFBE82] pl-3 font-serif text-[14.5px] italic leading-relaxed text-[#5E4744] sm:mt-4 sm:pl-3.5 sm:text-base">
                    {selectedItem.caption}
                  </p>

                  {selectedItem.story && (
                    <p className="mt-4 text-[13.5px] leading-[1.75] text-[#66524F] whitespace-pre-line sm:mt-5 sm:text-[14.5px] sm:leading-[1.8]">
                      {selectedItem.story}
                    </p>
                  )}
                </div>

                {/* Elegant bottom sliding pagination dots + counter */}
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#F1DFDC] pt-3.5 sm:mt-7 sm:pt-4">
                  <span className="text-xs font-medium tracking-[0.06em] text-[#8B7470] tabular-nums">
                    {(selectedIndex ?? 0) + 1} / {filtered.length}
                  </span>

                  {filtered.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      {filtered.slice(dotWindow.start, dotWindow.end).map((entry, offset) => {
                        const idx = dotWindow.start + offset;
                        const active = idx === selectedIndex;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => setSelectedIndex(idx)}
                            aria-label={`${idx + 1} / ${filtered.length}`}
                            className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                              active
                                ? 'w-6 bg-gradient-to-r from-[#C8984E] to-[#BE4B6C]'
                                : 'w-2 bg-[#E9D3D6] hover:bg-[#D4A4B2]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
