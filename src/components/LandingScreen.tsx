import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { launchConfetti } from '../lib/confetti';
import { InteractiveButterflies } from './InteractiveButterflies';
import { Envelope3D } from './Envelope3D';
import { LanguageSwitcher } from './LanguageSwitcher';
import { localizePrivacyHint, useLanguage } from '../lib/i18n';

const FLOATING_PETALS = [
  { left: '8%', top: '12%', dur: '11s', delay: '0s', size: 12, color: '#F5B9C9' },
  { left: '22%', top: '6%', dur: '13s', delay: '2.2s', size: 9, color: '#FAD5DF' },
  { left: '38%', top: '4%', dur: '12s', delay: '4.1s', size: 11, color: '#F3C7D4' },
  { left: '66%', top: '8%', dur: '10.5s', delay: '1.2s', size: 10, color: '#F7D2DC' },
  { left: '81%', top: '14%', dur: '12.5s', delay: '3.4s', size: 13, color: '#F4B4C6' },
  { left: '92%', top: '6%', dur: '14s', delay: '0.8s', size: 9, color: '#FCE0E7' },
  { left: '14%', top: '28%', dur: '13.5s', delay: '5s', size: 10, color: '#F3DEC0' },
  { left: '76%', top: '32%', dur: '11.5s', delay: '2.8s', size: 10, color: '#F5C9D7' },
];

interface LandingScreenProps {
  recipientName: string;
  senderName: string;
  age: number;
  celebrationDateLabel: string;
  subtitle: string;
  locked: boolean;
  privacyGateHint: string;
  onUnlock: (code: string) => Promise<void>;
  onOpenGift: () => void;
  onNavigateAdmin: () => void;
}

export function LandingScreen({
  recipientName,
  senderName,
  age,
  celebrationDateLabel,
  subtitle,
  locked,
  privacyGateHint,
  onUnlock,
  onOpenGift,
  onNavigateAdmin,
}: LandingScreenProps) {
  const { lang, t } = useLanguage();
  const [opening, setOpening] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [code, setCode] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [showPrelude, setShowPrelude] = useState(false);
  const [showLangHint, setShowLangHint] = useState(true);
  const wasLockedRef = useRef(locked);
  const preludeTimerRef = useRef<number | null>(null);
  const openTimersRef = useRef<number[]>([]);

  const dismissPrelude = () => {
    if (preludeTimerRef.current !== null) {
      window.clearTimeout(preludeTimerRef.current);
      preludeTimerRef.current = null;
    }
    setShowPrelude(false);
  };

  // Trigger a brief emotional welcome interlude right after unlocking the passcode gate
  useEffect(() => {
    if (wasLockedRef.current && !locked) {
      setShowPrelude(true);
      launchConfetti(2800, 95);
      preludeTimerRef.current = window.setTimeout(() => {
        setShowPrelude(false);
        preludeTimerRef.current = null;
      }, 10500);
    }
    wasLockedRef.current = locked;
  }, [locked]);

  useEffect(() => {
    return () => {
      if (preludeTimerRef.current !== null) {
        window.clearTimeout(preludeTimerRef.current);
      }
      openTimersRef.current.forEach((id) => window.clearTimeout(id));
      openTimersRef.current = [];
    };
  }, []);

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    launchConfetti(4800, 140);
    const bloomId = window.setTimeout(() => {
      setFadingOut(true);
    }, 4200);
    const switchId = window.setTimeout(() => {
      onOpenGift();
    }, 5000);
    openTimersRef.current.push(bloomId, switchId);
  };

  const handleUnlockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    if (!code.trim()) {
      setUnlockError(t.landing.codeRequired);
      return;
    }
    setUnlocking(true);
    try {
      await onUnlock(code.trim());
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : t.landing.codeInvalid);
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <div className="cotton-paper relative flex min-h-screen w-full flex-col justify-between overflow-hidden px-4 py-6 text-[#2D1F1D] sm:px-6 sm:py-8">
      {/* Arching pink sakura blossom branches in top corners */}
      <svg
        viewBox="0 0 360 220"
        className="animate-branch-sway pointer-events-none absolute top-0 left-0 h-36 w-52 opacity-90 sm:h-56 sm:w-84"
        fill="none"
        aria-hidden="true"
      >
        <path d="M-12 -6 C68 38, 126 68, 224 94" stroke="#8C6358" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M62 32 C98 18, 134 22, 168 42" stroke="#9B7266" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M126 62 C142 92, 164 114, 198 130" stroke="#9B7266" strokeWidth="1.9" strokeLinecap="round" />
        {/* Soft dusty rose & champagne buds */}
        <path d="M46 28 C40 6, 58 2, 72 22 C60 32, 52 32, 46 28 Z" fill="#F2BAC8" fillOpacity="0.58" />
        <path d="M98 52 C90 76, 110 82, 122 60 C112 52, 104 50, 98 52 Z" fill="#E89CB1" fillOpacity="0.52" />
        <path d="M156 76 C158 54, 178 52, 184 74 C172 80, 162 80, 156 76 Z" fill="#F7CCD8" fillOpacity="0.62" />
        <path d="M192 92 C214 96, 222 80, 206 72 C196 76, 192 84, 192 92 Z" fill="#DFB062" fillOpacity="0.34" />
        {/* Sakura blossoms */}
        {[
          { x: 112, y: 26, c: '#F5B5C6', r: 1.15 },
          { x: 168, y: 42, c: '#FCE1E8', r: 0.96 },
          { x: 224, y: 94, c: '#EC9CB3', r: 1.1 },
          { x: 186, y: 122, c: '#F8C9D6', r: 0.9 },
          { x: 64, y: 44, c: '#FDE8EE', r: 0.85 },
          { x: 34, y: 18, c: '#F3A8BC', r: 1.05 },
        ].map((f, i) => (
          <g key={i} transform={`translate(${f.x}, ${f.y}) scale(${f.r})`}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-7"
                rx="5"
                ry="7.4"
                fill={f.c}
                stroke="#FFFFFF"
                strokeOpacity="0.72"
                strokeWidth="0.6"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="3" fill="#C8984E" />
            <circle cx="0" cy="0" r="1.3" fill="#FFF3D4" />
          </g>
        ))}
      </svg>

      <svg
        viewBox="0 0 360 220"
        className="animate-branch-sway-right pointer-events-none absolute top-0 right-0 h-36 w-52 opacity-90 sm:h-56 sm:w-84"
        fill="none"
        aria-hidden="true"
      >
        <path d="M372 -6 C292 38, 234 68, 136 94" stroke="#8C6358" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M298 32 C262 18, 226 22, 192 42" stroke="#9B7266" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M234 62 C218 92, 196 114, 162 130" stroke="#9B7266" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M314 28 C320 6, 302 2, 288 22 C300 32, 308 32, 314 28 Z" fill="#F2BAC8" fillOpacity="0.58" />
        <path d="M262 52 C270 76, 250 82, 238 60 C248 52, 256 50, 262 52 Z" fill="#E89CB1" fillOpacity="0.52" />
        <path d="M204 76 C202 54, 182 52, 176 74 C188 80, 198 80, 204 76 Z" fill="#F7CCD8" fillOpacity="0.62" />
        {[
          { x: 248, y: 26, c: '#F8C7D4', r: 1.1 },
          { x: 192, y: 42, c: '#FBE3EA', r: 0.92 },
          { x: 136, y: 94, c: '#EC9CB3', r: 1.08 },
          { x: 174, y: 122, c: '#F4B2C4', r: 0.9 },
          { x: 326, y: 18, c: '#F3A8BC', r: 1.05 },
        ].map((f, i) => (
          <g key={i} transform={`translate(${f.x}, ${f.y}) scale(${f.r})`}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-7"
                rx="5"
                ry="7.4"
                fill={f.c}
                stroke="#FFFFFF"
                strokeOpacity="0.72"
                strokeWidth="0.6"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="3" fill="#C8984E" />
            <circle cx="0" cy="0" r="1.3" fill="#FFF3D4" />
          </g>
        ))}
      </svg>

      {/* Soft pink silk wave ribbon with subtle blush gift boxes in bottom corners */}
      <svg
        viewBox="0 0 1200 150"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full opacity-90 sm:h-32"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 150 Q240 62 520 112 T1020 82 T1200 102 V150 Z" fill="#FBE6EC" />
        <path d="M0 150 Q310 92 600 124 T1200 98 V150 Z" fill="#F6D5DF" fillOpacity="0.75" />
        <path d="M0 110 Q280 76 580 118 T1200 92" stroke="#E5C892" strokeOpacity="0.55" strokeWidth="1.2" fill="none" />
      </svg>

      {/* Soft drifting sakura petals */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {FLOATING_PETALS.map((p, idx) => (
          <span
            key={idx}
            className="animate-blossom-float absolute rounded-full opacity-0"
            style={
              {
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${Math.round(p.size * 0.68)}px`,
                background: p.color,
                borderRadius: '80% 0 80% 0',
                '--float-dur': p.dur,
                '--drift-x': idx % 2 === 0 ? '42px' : '-38px',
                '--drift-y': '170px',
                '--drift-rot': idx % 2 === 0 ? '160deg' : '-140deg',
                animationDelay: p.delay,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Interactive fluttering butterflies (strictly behind foreground copy) */}
      <InteractiveButterflies mode="landing" />

      {/* Quiet top language switcher with gentle suggestion */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-end gap-4 text-xs text-[#8B7470]">
        <div className="relative flex flex-col items-end">
          <LanguageSwitcher
            highlight={showLangHint}
            onInteract={() => setShowLangHint(false)}
          />
          {showLangHint && (
            <button
              type="button"
              onClick={() => setShowLangHint(false)}
              className="animate-fade-up absolute top-full right-0 mt-2.5 flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#E5C994]/90 bg-[#FFFCFB]/96 px-3.5 py-1.5 text-[11px] font-medium text-[#5A4542] shadow-[0_12px_26px_-12px_rgba(143,61,87,0.3)] backdrop-blur-md transition hover:border-[#BE4B6C] hover:text-[#AE3E60]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1.5 right-4 h-2.5 w-2.5 rotate-45 border-t border-l border-[#E5C994]/90 bg-[#FFFCFB]"
              />
              <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
              <span>{t.maze.switchLangHint}</span>
            </button>
          )}
        </div>
      </header>

      {/* Center focal anchor */}
      <main className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center py-8 text-center">
        {showPrelude && !locked ? (
          /* Emotional Welcome Interlude right after unlocking */
          <div className="relative flex w-full flex-col items-center justify-center py-8">
            <div
              aria-hidden="true"
              className="animate-orb-glow pointer-events-none absolute h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(245,186,203,0.38)_0%,rgba(245,186,203,0)_70%)] sm:h-96 sm:w-96"
            />
            <div
              aria-hidden="true"
              className="animate-orb-glow pointer-events-none absolute h-52 w-52 translate-x-10 translate-y-6 rounded-full bg-[radial-gradient(circle,rgba(234,208,155,0.3)_0%,rgba(234,208,155,0)_70%)]"
            />

            <div className="relative flex flex-col items-center">
              <div
                style={{ animationDelay: '0ms', animationDuration: '1s' }}
                className="animate-fade-up inline-flex items-center justify-center gap-3"
              >
                <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-transparent to-[#D9B472] sm:w-12" />
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
                <span aria-hidden="true" className="h-px w-8 bg-gradient-to-l from-transparent to-[#D9B472] sm:w-12" />
              </div>

              <p
                style={{ animationDelay: '550ms', animationDuration: '1.15s' }}
                className="animate-fade-up mt-4 font-script text-[2.85rem] leading-[1.15] text-[#B84E6F] drop-shadow-[0_2px_12px_rgba(190,75,108,0.16)] sm:text-[3.9rem]"
              >
                {t.landing.preludeGreeting(recipientName)}
              </p>

              <h2
                style={{ animationDelay: '1500ms', animationDuration: '1.1s' }}
                className="animate-fade-up heading-editorial mt-2 pb-1 text-2xl font-semibold leading-[1.2] sm:text-4xl"
              >
                {t.landing.preludeAge(age)}
              </h2>

              <p
                style={{ animationDelay: '2600ms', animationDuration: '1.2s' }}
                className="animate-fade-up mt-5 max-w-md font-serif text-lg italic leading-relaxed text-[#5F4845] sm:text-[1.35rem]"
              >
                “{t.landing.preludeMessage}”
              </p>

              <div
                style={{ animationDelay: '3900ms', animationDuration: '1s' }}
                className="animate-fade-up mt-8 flex flex-col items-center gap-3"
              >
                <button
                  type="button"
                  onClick={dismissPrelude}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#A93E5E]/20 bg-gradient-to-r from-[#BE4B6C] to-[#A63D5C] px-7 py-3 text-sm font-medium tracking-[0.01em] text-white shadow-[0_12px_26px_-10px_rgba(166,61,92,0.58)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105"
                >
                  <span>{t.landing.preludeCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <div
                  aria-hidden="true"
                  className="h-0.5 w-36 overflow-hidden rounded-full bg-[#F0DCE0]"
                >
                  <div className="animate-prelude-progress h-full w-full bg-gradient-to-r from-[#DFBE82] via-[#C8984E] to-[#BE4B6C]" />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <h1 className="animate-fade-up heading-editorial pb-1 text-[2rem] font-semibold leading-[1.18] sm:text-[2.8rem]">
              {t.landing.headline}
            </h1>

            {locked ? (
              <div
                style={{ animationDelay: '140ms' }}
                className="animate-fade-up mt-3 inline-flex items-center justify-center gap-3"
              >
                <span aria-hidden="true" className="flex items-center gap-1.5">
                  <span className="h-px w-7 bg-gradient-to-r from-transparent to-[#D9B472] sm:w-10" />
                  <span className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
                </span>
                <p className="font-script text-[2rem] leading-tight text-[#B84E6F] sm:text-[2.35rem]">
                  {t.nav.forRecipient(recipientName)}
                </p>
                <span aria-hidden="true" className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
                  <span className="h-px w-7 bg-gradient-to-l from-transparent to-[#D9B472] sm:w-10" />
                </span>
              </div>
            ) : (
              <p
                style={{ animationDelay: '120ms' }}
                className="animate-fade-up mt-4 max-w-md font-serif text-base italic leading-relaxed text-[#6E5652] sm:text-lg"
              >
                {subtitle}
              </p>
            )}

            {locked ? (
              <form
                onSubmit={handleUnlockSubmit}
                style={{ animationDelay: '260ms' }}
                className="pressed-frame animate-fade-up relative mt-8 w-full max-w-sm overflow-hidden rounded-[26px] border border-[#EED9D6] bg-gradient-to-b from-white/98 via-[#FFF9FA]/96 to-[#FCF0F3]/96 px-6 py-7 text-center sm:px-8 sm:py-8"
              >
                {/* Sweeping champagne-gold light sheen */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                  <div className="animate-shimmer-sweep h-full w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#DFBE82]/85 to-transparent"
                />

                <div className="relative">
                  {/* Floating rose-gold wax medallion icon */}
                  <div className="animate-float-soft mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#EBD5B3] bg-gradient-to-b from-white to-[#FDF3EA] text-[#BE4B6C] shadow-[0_10px_22px_-10px_rgba(190,75,108,0.4)]">
                    <Lock className="h-5 w-5" strokeWidth={1.7} />
                  </div>

                  <p className="heading-editorial mt-4 pb-0.5 text-lg font-semibold leading-snug sm:text-xl">
                    {t.landing.lockedTitle}
                  </p>
                  <p className="mt-1.5 font-serif text-sm italic text-[#7D6561]">
                    {t.landing.hintPrefix} {localizePrivacyHint(privacyGateHint, lang, recipientName)}
                  </p>

                  <div className="mt-5 text-left">
                    <label
                      htmlFor="viewer-passcode"
                      className="block text-center text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#846B67]"
                    >
                      {t.landing.codeLabel}
                    </label>
                    <input
                      id="viewer-passcode"
                      type="password"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder={t.landing.codePlaceholder}
                      className="mt-2 w-full rounded-full border border-[#E8D2D0] bg-white/90 px-5 py-3 text-center text-sm tracking-[0.08em] text-[#2D1F1D] shadow-[inset_0_1px_2px_rgba(120,62,74,0.06)] outline-none transition placeholder:tracking-normal placeholder:text-[#B09A96] focus:border-[#C8984E] focus:bg-white focus:ring-3 focus:ring-[#DFBE82]/25"
                      autoComplete="off"
                    />
                  </div>

                  {unlockError && (
                    <p className="mt-2.5 text-xs font-medium text-[#BE4B6C]" role="alert">
                      {unlockError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={unlocking}
                    className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#A93E5E]/20 bg-gradient-to-r from-[#BE4B6C] to-[#A63D5C] px-6 py-3 text-sm font-medium tracking-[0.015em] text-white shadow-[0_10px_22px_-8px_rgba(166,61,92,0.58)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
                  >
                    <span>{unlocking ? t.landing.verifying : t.landing.unlockPage}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div
                style={{ animationDelay: '200ms' }}
                className="animate-fade-up mt-7 flex w-full flex-col items-center"
              >
                {/* True Interactive 3D Wax-Sealed Envelope */}
                <Envelope3D
                  recipientName={recipientName}
                  senderName={senderName}
                  age={age}
                  opening={opening}
                  onClick={handleOpen}
                />

                <button
                  type="button"
                  onClick={handleOpen}
                  disabled={opening}
                  className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#A93E5E]/20 bg-gradient-to-r from-[#BE4B6C] to-[#A63D5C] px-8 py-3 text-sm font-medium tracking-[0.015em] text-white shadow-[0_10px_22px_-8px_rgba(166,61,92,0.58)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE4B6C] focus-visible:ring-offset-2 disabled:opacity-75"
                >
                  <span>{opening ? t.landing.openingBtn : t.landing.openBtn}</span>
                </button>
                <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#7E6662]">
                  {t.landing.envelopeHint}
                </p>
              </div>
            )}
          </>
        )}
      </main>

      {/* Quiet elegant footer */}
      <footer className="relative z-10 mx-auto w-full max-w-5xl pt-2">
        <div
          aria-hidden="true"
          className="h-px w-full bg-gradient-to-r from-transparent via-[#DFBE82]/75 to-transparent"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-xs text-[#6E5652] sm:gap-4">
          <span className="inline-flex items-center gap-2 tracking-[0.01em]">
            <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-[#C8984E]" />
            <span>{t.landing.footerMadeBy(senderName, recipientName)}</span>
          </span>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="cursor-pointer whitespace-nowrap shrink-0 rounded-full border border-[#EAD5D1] bg-white/92 px-3.5 py-1.5 text-[11px] font-medium text-[#5A4542] transition hover:border-[#C8984E] hover:text-[#B84E6F]"
          >
            {t.common.adminSpace}
          </button>
        </div>
      </footer>

      {/* Soft cream-rose light bloom for a seamless transition into the birthday page */}
      {fadingOut && (
        <div
          aria-hidden="true"
          className="animate-opening-bloom pointer-events-none fixed inset-0 z-50 bg-gradient-to-b from-[#FFF8F6] via-[#FDEEEF] to-[#FAF0EC]"
        />
      )}
    </div>
  );
}
