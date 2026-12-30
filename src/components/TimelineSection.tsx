import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import type { TimelineItem } from '../types';
import { BotanicalDivider } from './BotanicalDivider';
import { SectionLabel } from './SectionLabel';
import { Metamorphosis3DStage } from './Metamorphosis3DStage';
import { ScrollProgressLine, ScrollReveal } from './ScrollEffects';
import { useLanguage } from '../lib/i18n';

interface TimelineSectionProps {
  items: TimelineItem[];
  senderName?: string;
}

export function TimelineSection({ items, senderName = 'Nara' }: TimelineSectionProps) {
  const { t } = useLanguage();
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [activeIdx, setActiveIdx] = useState(0);

  const safeActiveIdx = Math.min(activeIdx, Math.max(0, items.length - 1));
  const stageVisualIdx = Math.min(safeActiveIdx, 3);

  return (
    <section
      id="perjalanan"
      className="sage-paper relative scroll-mt-20 overflow-hidden border-t border-[#EFE0DC] py-16 sm:py-24"
    >
      {/* Decorative corner cherry blossom branches */}
      <svg
        viewBox="0 0 260 150"
        className="pointer-events-none absolute top-4 left-0 hidden h-28 w-48 opacity-80 sm:block"
        fill="none"
        aria-hidden="true"
      >
        <path d="M-8 34 C56 38, 118 46, 178 68" stroke="#9B7266" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M72 40 C98 22, 128 18, 152 28" stroke="#9B7266" strokeWidth="1.6" strokeLinecap="round" />
        {[
          { x: 96, y: 26, c: '#F5B5C6', r: 0.9 },
          { x: 148, y: 28, c: '#FBE3EA', r: 0.78 },
          { x: 176, y: 66, c: '#EC9CB3', r: 0.95 },
          { x: 52, y: 40, c: '#F7C9D6', r: 0.8 },
        ].map((f, i) => (
          <g key={i} transform={`translate(${f.x}, ${f.y}) scale(${f.r})`}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse key={deg} cx="0" cy="-6" rx="4.2" ry="6.2" fill={f.c} transform={`rotate(${deg})`} />
            ))}
            <circle cx="0" cy="0" r="2.4" fill="#C8984E" />
          </g>
        ))}
      </svg>

      <svg
        viewBox="0 0 260 150"
        className="pointer-events-none absolute top-4 right-0 hidden h-28 w-48 opacity-80 sm:block"
        fill="none"
        aria-hidden="true"
      >
        <path d="M268 34 C204 38, 142 46, 82 68" stroke="#9B7266" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M188 40 C162 22, 132 18, 108 28" stroke="#9B7266" strokeWidth="1.6" strokeLinecap="round" />
        {[
          { x: 164, y: 26, c: '#F5B5C6', r: 0.9 },
          { x: 112, y: 28, c: '#FBE3EA', r: 0.78 },
          { x: 84, y: 66, c: '#EC9CB3', r: 0.95 },
          { x: 208, y: 40, c: '#F7C9D6', r: 0.8 },
        ].map((f, i) => (
          <g key={i} transform={`translate(${f.x}, ${f.y}) scale(${f.r})`}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse key={deg} cx="0" cy="-6" rx="4.2" ry="6.2" fill={f.c} transform={`rotate(${deg})`} />
            ))}
            <circle cx="0" cy="0" r="2.4" fill="#C8984E" />
          </g>
        ))}
      </svg>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal variant="fade-up" className="text-center">
          <SectionLabel>{t.timeline.badge}</SectionLabel>
          <h2 className="heading-editorial mt-2 pb-1 text-[1.65rem] font-semibold leading-[1.2] sm:text-[2.45rem]">
            {t.timeline.title}
          </h2>
          <p className="mx-auto mt-2.5 max-w-2xl whitespace-pre-line text-[13.5px] leading-relaxed text-[#66524F] sm:mt-3 sm:text-base">
            {t.timeline.subtitle}
          </p>
          <div className="mt-5">
            <BotanicalDivider />
          </div>
        </ScrollReveal>

        {items.length === 0 ? (
          <div className="pressed-frame mx-auto mt-10 max-w-2xl rounded-[20px] border border-[#F1DFE2] bg-white p-8 text-center text-sm text-[#8B7470] sm:mt-12 sm:p-10">
            {t.timeline.empty(senderName)}
          </div>
        ) : (
          <div className="mt-9 grid grid-cols-1 items-start gap-7 sm:mt-12 sm:gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left column: Sticky interactive 3D metamorphosis stage */}
            <ScrollReveal variant="scale" duration={860} className="lg:sticky lg:top-24 lg:col-span-6">
              <div className="pressed-frame rounded-[22px] border border-[#EFE0DC] bg-white p-3.5 sm:rounded-[26px] sm:p-5">
                <Metamorphosis3DStage activeStage={stageVisualIdx} />

                <div className="mt-4 flex flex-col gap-3 sm:mt-4.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  {/* Centered stage status badge + clickable stage progress dots */}
                  <div className="order-1 flex flex-col items-center gap-2 sm:order-2 sm:gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0DCC9] bg-[#FCF7F0] px-3.5 py-1 text-[11px] font-medium tracking-[0.015em] text-[#B07E36] tabular-nums sm:border-transparent sm:bg-transparent sm:px-1 sm:py-0 sm:text-xs">
                      {t.timeline.phaseLabel(safeActiveIdx + 1, items.length, t.timeline.stages[safeActiveIdx])}
                    </span>
                    <div
                      role="tablist"
                      aria-label={t.timeline.title}
                      className="flex items-center justify-center gap-1.5"
                    >
                      {items.map((item, idx) => {
                        const active = idx === safeActiveIdx;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-label={t.timeline.selectAria(idx + 1, item.title)}
                            onClick={() => setActiveIdx(idx)}
                            className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                              active
                                ? 'w-6 bg-gradient-to-r from-[#BE4B6C] to-[#C8984E]'
                                : 'w-1.5 bg-[#E6CFCB] hover:bg-[#D5B0AB]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Balanced side-by-side Prev/Next pills on mobile, split flanks on sm+ */}
                  <div className="order-2 grid grid-cols-2 gap-2.5 sm:order-1 sm:contents">
                    <button
                      type="button"
                      onClick={() => setActiveIdx((p) => (p - 1 + items.length) % items.length)}
                      className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#EED9D6] bg-[#FDF6F5] px-4 py-2 text-xs font-medium text-[#5E4945] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-10px_rgba(178,88,110,0.28)] transition hover:border-[#D5AC69] hover:bg-[#FFF9F8] hover:text-[#BE4B6C] sm:order-1 sm:min-h-[38px] sm:w-auto sm:px-3.5"
                    >
                      <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.timeline.prev}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveIdx((p) => (p + 1) % items.length)}
                      className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#EED9D6] bg-[#FDF6F5] px-4 py-2 text-xs font-medium text-[#5E4945] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-10px_rgba(178,88,110,0.28)] transition hover:border-[#D5AC69] hover:bg-[#FFF9F8] hover:text-[#BE4B6C] sm:order-3 sm:min-h-[38px] sm:w-auto sm:px-3.5"
                    >
                      <span>{t.timeline.next}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Right column: Single unified interactive vertical rundown list */}
            <div className="relative lg:col-span-6">
              {/* Interactive scroll-drawn gold-to-rose thread connecting the rundown nodes */}
              <ScrollProgressLine className="absolute top-6 bottom-6 left-[15px] sm:left-[19px]" />

              <ol className="space-y-3.5 sm:space-y-4">
                {items.map((item, idx) => {
                  const isOpen = idx === safeActiveIdx;
                  const hasImage = Boolean(item.imageUrl) && !brokenImages[item.id];
                  const stageName = t.timeline.stages[idx];
                  return (
                    <li key={item.id} className="relative pl-10 sm:pl-12">
                      {/* Node badge seated along the gold vertical thread */}
                      <button
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        aria-label={t.timeline.selectAria(idx + 1, item.title)}
                        className={`absolute top-4 left-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 font-serif text-xs font-semibold tabular-nums transition sm:h-10 sm:w-10 sm:text-sm ${
                          isOpen
                            ? 'border-[#F5E0B5] bg-[#BE4B6C] text-white shadow-[0_6px_14px_-6px_rgba(190,75,108,0.6)]'
                            : 'border-[#E5C994] bg-white text-[#C8984E] hover:border-[#BE4B6C]'
                        }`}
                      >
                        {idx + 1}
                      </button>

                      {/* Expandable single rundown item */}
                      <ScrollReveal variant="fade-left" delay={idx * 85} duration={720}>
                      <div
                        className={`pressed-frame overflow-hidden rounded-[20px] border bg-white transition ${
                          isOpen
                            ? 'border-[#C8984E] ring-2 ring-[#C8984E]/15'
                            : 'border-[#F1DFE2] hover:border-[#E5C994]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveIdx(idx)}
                          aria-expanded={isOpen}
                          className="flex w-full cursor-pointer items-start justify-between gap-4 px-5 py-4 text-left sm:px-6"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-medium text-[#C8984E] tabular-nums">
                                {item.dateLabel}
                              </span>
                              {stageName && (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    isOpen
                                      ? 'bg-[#FDF0F3] text-[#BE4B6C]'
                                      : 'bg-[#FBF5EE] text-[#9E7840]'
                                  }`}
                                >
                                  {stageName}
                                </span>
                              )}
                            </div>
                            <h3 className="mt-1 font-serif text-xl font-semibold text-[#2D1F1D] sm:text-2xl">
                              {item.title}
                            </h3>
                          </div>
                          <ChevronDown
                            className={`mt-1 h-4 w-4 shrink-0 text-[#C8984E] transition-transform duration-300 ${
                              isOpen ? 'rotate-180 text-[#BE4B6C]' : ''
                            }`}
                          />
                        </button>

                        {isOpen && (
                          <div className="animate-fade-up border-t border-[#F4E6E3] px-5 pt-3.5 pb-5 sm:px-6">
                            <p className="text-sm leading-relaxed text-[#66524F] whitespace-pre-line">
                              {item.description}
                            </p>
                            {hasImage && (
                              <div className="mt-4 max-w-xs overflow-hidden rounded-xl border border-[#F1DFE2] bg-[#FDF6F5] p-1.5">
                                <img
                                  src={item.imageUrl}
                                  alt={item.title}
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                                  }
                                  className="aspect-[4/3] w-full rounded-lg object-cover"
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      </ScrollReveal>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
