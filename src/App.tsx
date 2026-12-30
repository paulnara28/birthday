import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, Menu, Pause, Play, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AdminOverviewData,
  PublicBirthdayContent,
} from './types';
import {
  fetchAdminOverview,
  fetchPublicContent,
  unlockViewer,
} from './lib/api';
import { signOutOwner, subscribeAuthState } from './lib/firebase';
import { isOwnerEmail } from './lib/firestoreStore';
import { LandingScreen } from './components/LandingScreen';
import { FollowButterflyGame } from './components/FollowButterflyGame';
import { MusicController } from './components/MusicController';
import { ScrapbookGallery } from './components/ScrapbookGallery';
import { TimelineSection } from './components/TimelineSection';
import { QuizSection } from './components/QuizSection';
import { BirthdayCakeStage, CANDLE_COUNT, CakeWishSection } from './components/CakeWishSection';
import { AdminAuthGate } from './components/AdminAuthGate';
import { AdminDashboard } from './components/AdminDashboard';
import { InteractiveButterflies } from './components/InteractiveButterflies';
import { BotanicalDivider } from './components/BotanicalDivider';
import { SectionLabel } from './components/SectionLabel';
import { RealisticBouquet } from './components/RealisticBouquet';
import { BirthdayCountdown } from './components/BirthdayCountdown';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import {
  ScrollParallax,
  ScrollProgressBar,
  ScrollReveal,
  useActiveSection,
} from './components/ScrollEffects';
import { ScrollBotanicalAtmosphere } from './components/ScrollBotanicalAtmosphere';
import {
  localizeDateLabel,
  localizeGallery,
  localizeLetter,
  localizeQuiz,
  localizeTimeline,
  useLanguage,
} from './lib/i18n';

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/');
}

export default function App() {
  const { lang, t } = useLanguage();
  const [route, setRoute] = useState<'public' | 'admin'>(() => (isAdminPath() ? 'admin' : 'public'));

  // Public content & viewer privacy gate token (kept strictly in React memory)
  const [content, setContent] = useState<PublicBirthdayContent | null>(null);
  const [viewerToken, setViewerToken] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Interactive landing maze, envelope & audio states
  const [mazeCompleted, setMazeCompleted] = useState(false);
  const [giftOpened, setGiftOpened] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [blownCandles, setBlownCandles] = useState(0);

  const sectionIds = useMemo(
    () => ['beranda', 'surat', 'galeri', 'perjalanan', 'kuis', 'harapan'],
    [],
  );
  const activeSection = useActiveSection(sectionIds);

  // Owner Firebase Auth state
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [adminData, setAdminData] = useState<AdminOverviewData | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');

  const isAuthorizedOwner = Boolean(
    authUser && authUser.emailVerified && isOwnerEmail(authUser.email),
  );

  const navigate = useCallback((next: 'public' | 'admin') => {
    const targetPath = next === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(isAdminPath() ? 'admin' : 'public');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAuthState((user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user || !user.emailVerified || !isOwnerEmail(user.email)) {
        setAdminData(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const loadPublic = useCallback(async (tokenOverride?: string) => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchPublicContent(tokenOverride ?? viewerToken);
      setContent(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat halaman.');
    } finally {
      setLoading(false);
    }
  }, [viewerToken]);

  useEffect(() => {
    loadPublic();
  }, [loadPublic]);

  const loadAdminOverview = useCallback(async () => {
    setAdminLoading(true);
    setAdminError('');
    try {
      const overview = await fetchAdminOverview('firebase');
      setAdminData(overview);
    } catch {
      setAdminData(null);
      setAdminError('Gagal memuat data Owner dari database cloud. Pastikan koneksi internet aktif lalu coba masuk lagi.');
    } finally {
      setAdminLoading(false);
    }
  }, []);

  useEffect(() => {
    if (route === 'admin' && authReady && isAuthorizedOwner) {
      loadAdminOverview();
    }
  }, [route, authReady, isAuthorizedOwner, loadAdminOverview]);

  const handleUnlockViewer = async (code: string) => {
    const res = await unlockViewer(code);
    setViewerToken(res.token);
    await loadPublic(res.token);
  };

  const handleAdminAuthenticated = async (_email: string) => {
    await loadAdminOverview();
  };

  const handleAdminLogout = async () => {
    await signOutOwner();
    setAdminData(null);
    setAdminError('');
  };

  // --- ADMIN ROUTE ---
  if (route === 'admin') {
    if (!authReady || (isAuthorizedOwner && adminLoading && !adminData)) {
      return (
        <div className="relative flex min-h-screen items-center justify-center bg-[#FDF6F5] text-sm text-[#66524F]">
          <InteractiveButterflies mode="edge" />
          <span className="relative z-10">Memuat Khusus Owner...</span>
        </div>
      );
    }
    if (!isAuthorizedOwner || !adminData) {
      const unauthorizedMessage =
        authUser && !isAuthorizedOwner
          ? 'Akun Google ini bukan akun Owner yang berwenang mengakses halaman ini.'
          : adminError;
      return (
        <AdminAuthGate
          externalError={unauthorizedMessage}
          onAuthenticated={handleAdminAuthenticated}
          onBackToSite={() => navigate('public')}
        />
      );
    }
    return (
      <AdminDashboard
        token="firebase"
        email={authUser?.email || undefined}
        envManaged={true}
        initialData={adminData}
        onDataChange={() => loadPublic(viewerToken)}
        onLogout={handleAdminLogout}
        onBackToSite={() => navigate('public')}
      />
    );
  }

  // --- PUBLIC LOADING / ERROR ---
  if (loading && !content) {
    return (
      <div className="cotton-paper relative flex min-h-screen items-center justify-center px-6 text-center">
        <InteractiveButterflies mode="edge" />
        <div className="relative z-10">
          <p className="font-serif text-2xl font-medium text-[#2D1F1D]">{t.common.loadingPage}</p>
          <p className="mt-2 text-xs text-[#8B7470]">{t.common.waitMoment}</p>
        </div>
      </div>
    );
  }

  if (loadError || !content) {
    return (
      <div className="cotton-paper relative flex min-h-screen items-center justify-center px-6 text-center">
        <InteractiveButterflies mode="edge" />
        <div className="relative z-10 max-w-sm rounded-[22px] border border-[#EFE0DC] bg-white p-7 shadow-sm">
          <h1 className="font-serif text-2xl font-semibold text-[#2D1F1D]">
            {t.common.loadErrorTitle}
          </h1>
          <p className="mt-2 text-sm text-[#66524F]">
            {loadError || t.common.loadErrorDesc}
          </p>
          <button
            type="button"
            onClick={() => loadPublic()}
            className="mt-5 cursor-pointer rounded-full bg-[#BE4B6C] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A23A58]"
          >
            {t.common.retry}
          </button>
        </div>
      </div>
    );
  }

  // --- FOLLOW THE BUTTERFLY MAZE (BEFORE PRIVACY GATE) ---
  if (content.locked && !mazeCompleted) {
    return (
      <FollowButterflyGame
        recipientName={content.meta.recipientName}
        onComplete={() => {
          setMazeCompleted(true);
          window.scrollTo({ top: 0 });
        }}
        onNavigateAdmin={() => navigate('admin')}
      />
    );
  }

  // --- PRIVACY GATE OR ENVELOPE LANDING SCREEN ---
  if (content.locked || !giftOpened || !content.letter) {
    const localizedPreviewLetter = content.letter ? localizeLetter(content.letter, lang) : null;
    const localizedMetaDate = localizeDateLabel(content.meta.celebrationDateLabel, lang);
    return (
      <LandingScreen
        recipientName={content.meta.recipientName}
        senderName={content.meta.senderName}
        age={content.meta.age}
        celebrationDateLabel={localizedMetaDate}
        subtitle={
          localizedPreviewLetter?.envelopeSubtitle ||
          content.meta.recipientName
        }
        locked={content.locked}
        privacyGateHint={content.meta.privacyGateHint}
        onUnlock={handleUnlockViewer}
        onOpenGift={() => {
          setGiftOpened(true);
          setMusicPlaying(true);
          window.scrollTo({ top: 0 });
        }}
        onNavigateAdmin={() => navigate('admin')}
      />
    );
  }

  const rawLetter = content.letter;
  const letter = localizeLetter(rawLetter, lang);
  const gallery = localizeGallery(content.gallery || [], lang, letter.recipientName);
  const timeline = localizeTimeline(content.timeline || [], lang, letter.recipientName);
  const quiz = localizeQuiz(content.quiz || [], lang, letter.recipientName);
  const { music } = content;

  const navLinks = [
    { href: '#surat', label: t.nav.letter },
    { href: '#galeri', label: t.nav.gallery },
    { href: '#perjalanan', label: t.nav.timeline },
    { href: '#kuis', label: t.nav.quiz },
    { href: '#harapan', label: t.nav.wish },
  ];

  const letterParagraphs = letter.letterBody
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Split final word purely for berry-rose color emphasis while keeping 100% of characters identical
  const titleTrimmed = letter.heroTitle;
  const lastSpaceIdx = titleTrimmed.trimEnd().lastIndexOf(' ');
  const heroTitleStart = lastSpaceIdx >= 0 ? titleTrimmed.slice(0, lastSpaceIdx + 1) : '';
  const heroTitleEnd = lastSpaceIdx >= 0 ? titleTrimmed.slice(lastSpaceIdx + 1) : titleTrimmed;

  return (
    <div className="cotton-paper relative min-h-screen overflow-x-clip text-[#2D1F1D]">
      {/* Subtle interactive butterflies fluttering politely along garden edges */}
      <InteractiveButterflies mode="garden" />

      {/* Interactive scroll-linked sakura blossoms, blooming sunflowers & drifting petal breeze */}
      <ScrollBotanicalAtmosphere />

      {/* Elegant frosted-glass Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#EED9D6]/75 bg-[#FFFAF9]/88 shadow-[0_12px_36px_-24px_rgba(143,61,87,0.34)] backdrop-blur-xl">
        {/* Delicate champagne-gold top hairline accent */}
        <div
          aria-hidden="true"
          className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#E0C186]/75 to-transparent"
        />

        <div className="mx-auto flex h-[3.95rem] max-w-6xl items-center justify-between gap-2.5 px-4 sm:h-[4.4rem] sm:gap-4 sm:px-6 lg:gap-8">
          {/* Zone 1: Circular S monogram medallion */}
          <a
            href="#beranda"
            aria-label={t.nav.forRecipient(letter.recipientName)}
            className="group inline-flex shrink-0 items-center transition-opacity hover:opacity-90"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E6CA96]/85 bg-white p-1.5 shadow-[0_4px_12px_-6px_rgba(174,62,96,0.34)] ring-1 ring-[#FCEEEF] transition-transform duration-300 group-hover:scale-105 sm:h-10 sm:w-10">
              <img
                src="/assets/aistudio/Huruf_S_Kaligrafi_Magenta_Elegan_bd938cc4.png"
                alt=""
                aria-hidden="true"
                className="h-full w-full object-contain mix-blend-multiply"
              />
            </span>
          </a>

          {/* Zone 2: Frosted ivory pill nav track with gold active dot */}
          <nav
            aria-label={t.nav.menuAria}
            className="hidden items-center gap-0.5 rounded-full border border-[#EEDAD6]/90 bg-white/80 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_18px_-12px_rgba(178,88,110,0.22)] backdrop-blur-md md:flex"
          >
            {navLinks.map((link) => {
              const isActive = activeSection === link.href.slice(1);
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'true' : undefined}
                  className={`relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium tracking-[0.015em] transition duration-200 lg:px-4 ${
                    isActive
                      ? 'bg-gradient-to-b from-[#FFF3F6] to-[#FCE9EF] text-[#A9395A] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_3px_10px_-6px_rgba(190,75,108,0.45)] ring-1 ring-[#F0CCD7]/80'
                      : 'text-[#644F4B] hover:bg-[#FCEEEF]/65 hover:text-[#AE3E60]'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0.5 left-1/2 h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-[#C8984E]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Symmetrical controls (Language + Music + Mobile Menu) */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <LanguageSwitcher />

            <button
              type="button"
              onClick={() => setMusicPlaying((p) => !p)}
              aria-label={musicPlaying ? t.nav.pauseMusic : t.nav.playMusic}
              className="group relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full border border-[#E5C994]/35 bg-gradient-to-r from-[#BE4B6C] via-[#B44364] to-[#9E3654] text-xs font-medium tracking-[0.015em] text-white shadow-[0_10px_22px_-10px_rgba(166,61,92,0.68),inset_0_1px_0_rgba(255,255,255,0.28)] transition duration-200 hover:-translate-y-[1px] hover:brightness-105 sm:w-auto sm:px-4"
            >
              {musicPlaying ? (
                <>
                  <span className="flex h-3 items-end gap-[2px] sm:hidden" aria-hidden="true">
                    <span className="animate-eq-bar h-full w-[2px] rounded-full bg-[#FCE9C8]" />
                    <span
                      className="animate-eq-bar h-full w-[2px] rounded-full bg-white"
                      style={{ animationDelay: '0.22s' }}
                    />
                    <span
                      className="animate-eq-bar h-full w-[2px] rounded-full bg-[#FCE9C8]"
                      style={{ animationDelay: '0.42s' }}
                    />
                  </span>
                  <Pause className="hidden h-3.5 w-3.5 sm:block" />
                  <span className="hidden sm:inline">{t.nav.pauseMusic}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 pl-0.5 sm:pl-0" />
                  <span className="hidden sm:inline">{t.nav.playMusic}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              aria-label={t.nav.menuAria}
              aria-expanded={mobileNavOpen}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#EAD5D1]/90 bg-white/85 text-[#3B2A27] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_16px_-12px_rgba(143,61,87,0.3)] backdrop-blur-md transition duration-200 hover:border-[#D5AC69] hover:text-[#AE3E60] md:hidden"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Interactive champagne-gold-to-rose scroll progress hairline */}
        <ScrollProgressBar />

        {mobileNavOpen && (
          <nav className="animate-fade-up border-t border-[#EEDAD6]/80 bg-[#FFFCFB]/96 px-4 py-3 shadow-[0_18px_38px_-18px_rgba(143,61,87,0.3)] backdrop-blur-xl md:hidden">
            <div className="flex flex-col space-y-1">
              {navLinks.map((link) => {
                const isActive = activeSection === link.href.slice(1);
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex min-h-[44px] items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-medium tracking-[0.015em] transition ${
                      isActive
                        ? 'bg-gradient-to-r from-[#FDF0F3] to-[#FCE9EF]/70 text-[#A9395A] ring-1 ring-[#F0CCD7]/60'
                        : 'text-[#4F3E3B] hover:bg-[#FCEEEF]/60 hover:text-[#AE3E60]'
                    }`}
                  >
                    <span>{link.label}</span>
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rotate-45 transition ${
                        isActive ? 'bg-[#C8984E]' : 'bg-[#E5CFCB]'
                      }`}
                    />
                  </a>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main id="beranda" className="relative z-10">
        {/* Split-Screen Blush Sakura Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-9 pb-14 sm:px-6 sm:pt-16 sm:pb-20">
          <div className="grid grid-cols-1 items-stretch gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left typographic column */}
            <ScrollReveal variant="fade-up" duration={820} className="flex flex-col justify-center lg:col-span-6">
              {(() => {
                const isStandardTitle =
                  (lang === 'id' && /^Selamat Ulang Tahun ke-\d+\s+/i.test(titleTrimmed)) ||
                  (lang === 'en' && /^Happy\s+\d+(?:st|nd|rd|th)\s+Birthday/i.test(titleTrimmed)) ||
                  (lang === 'ko' && /생일을\s*진심으로\s*축하해요/.test(titleTrimmed)) ||
                  (lang === 'zh' && /岁生日快乐/.test(titleTrimmed));

                const recipientWithDot = `${letter.recipientName}.`;

                if (isStandardTitle) {
                  return (
                    <div className="max-w-xl">
                      <h1 className="overflow-visible text-left">
                        <span className="heading-editorial block pb-1 font-heading text-[clamp(2rem,4.2vw,3.35rem)] font-semibold leading-[1.12] tracking-[-0.02em]">
                          {lang === 'id' && 'Selamat Ulang Tahun'}
                          {lang === 'en' && 'Happy Birthday'}
                          {lang === 'ko' && '진심으로 축하해요'}
                          {lang === 'zh' && '生日快乐'}
                        </span>

                        <span className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0 sm:mt-1.5">
                          <span className="whitespace-nowrap font-serif text-[clamp(1.7rem,3.4vw,2.65rem)] font-medium italic leading-none text-[#8B6435]">
                            {lang === 'id' && `ke-${letter.age}`}
                            {lang === 'en' && `${letter.age}th`}
                            {lang === 'ko' && `${letter.age}번째`}
                            {lang === 'zh' && `${letter.age}岁`}
                          </span>
                          <span className="inline-block overflow-visible py-1 pr-3 font-script text-[clamp(3.15rem,6.9vw,5.35rem)] leading-[0.98] text-[#B84366] drop-shadow-[0_4px_18px_rgba(190,75,108,0.16)]">
                            {recipientWithDot}
                          </span>
                        </span>
                      </h1>

                      <div aria-hidden="true" className="mt-2 flex items-center gap-2.5 sm:mt-2.5">
                        <span className="h-[1.5px] w-24 rounded-full bg-gradient-to-r from-[#BE4B6C]/70 via-[#DFBE82] to-transparent sm:w-36" />
                        <span className="h-1 w-1 rotate-45 bg-[#C8984E]/75" />
                      </div>
                    </div>
                  );
                }

                // Custom Owner-edited title fallback with non-breaking ke-XX protection
                const safeStart = heroTitleStart.replace(/\b(ke-\d+)\b/gi, '$1\u00A0');
                return (
                  <h1 className="heading-editorial overflow-visible pb-1 text-[clamp(2rem,4.5vw,3.65rem)] font-semibold leading-[1.14]">
                    {safeStart}
                    <span className="inline-block overflow-visible pr-2 font-script text-[1.22em] font-normal leading-[1] text-[#B84366] [-webkit-text-fill-color:#B84366]">
                      {heroTitleEnd}
                    </span>
                  </h1>
                );
              })()}

              <p className="mt-5 max-w-xl whitespace-pre-line text-[15px] leading-relaxed text-[#66524F] sm:mt-6 sm:text-lg">
                {letter.heroSubtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5 sm:mt-8 sm:gap-5">
                <a
                  href="#surat"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#BE4B6C] px-6 py-2.5 text-sm font-medium text-white shadow-[0_10px_22px_-8px_rgba(190,75,108,0.55)] transition hover:-translate-y-0.5 hover:bg-[#A23A58] sm:px-7 sm:py-3"
                >
                  <span>{t.hero.readLetter}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#galeri"
                  className="group inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#66524F] transition hover:text-[#BE4B6C] sm:gap-2.5"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5C994] bg-[#FFFFFF] text-[#C8984E] shadow-xs transition group-hover:translate-y-0.5 group-hover:border-[#BE4B6C] group-hover:text-[#BE4B6C]"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </span>
                  <span>{t.hero.viewAlbum}</span>
                </a>
              </div>
            </ScrollReveal>

            {/* Right interactive Tiup Lilin 3D birthday cake with subtle scroll parallax */}
            <ScrollReveal variant="scale" delay={140} duration={900} className="flex items-center justify-center lg:col-span-6">
              <ScrollParallax speed={20} className="w-full">
                <BirthdayCakeStage
                  recipientName={letter.recipientName}
                  age={letter.age}
                  onBlownCountChange={setBlownCandles}
                />
              </ScrollParallax>
            </ScrollReveal>
          </div>

          {/* Birthday Countdown & Owner-Managed Read-Only Rundown */}
          <ScrollReveal variant="scale" delay={80} duration={820} className="mt-10 sm:mt-14">
            <BirthdayCountdown
              countdown={content.countdown}
              targetDateRaw={rawLetter.celebrationDateLabel}
              celebrationDateLabel={letter.celebrationDateLabel}
              recipientName={letter.recipientName}
              age={letter.age}
            />
          </ScrollReveal>

          <div className="mt-10 sm:mt-12">
            <BotanicalDivider />
          </div>
        </section>

        {/* Section 01: Surat Digital (Split Blush Card + Soft Pink Rose Bouquet) */}
        <section id="surat" className="scroll-mt-20 bg-[#FFFFFF]/80 py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal variant="fade-up" className="text-center">
              <SectionLabel>{t.letter.badge}</SectionLabel>
              <h2 className="heading-editorial mt-2 pb-1 text-[1.65rem] font-semibold leading-[1.2] sm:text-[2.45rem]">
                {letter.letterHeading}
              </h2>
            </ScrollReveal>

            <div className="mt-9 grid grid-cols-1 items-center gap-8 sm:mt-12 sm:gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left blush letter card */}
              <ScrollReveal variant="unfold" duration={860} className="lg:col-span-7">
                <article className="pressed-frame relative rounded-[22px] border border-[#F0DCE0] bg-[#FFF4F3] px-5 py-7 sm:rounded-[24px] sm:px-11 sm:py-12">
                  <p className="font-serif text-xl font-medium italic text-[#BE4B6C] sm:text-2xl">
                    {letter.letterGreeting}
                  </p>

                  <div className="mt-5 space-y-4 text-[14.5px] leading-[1.82] text-[#4A3A37] sm:mt-6 sm:space-y-5 sm:text-base sm:leading-[1.85]">
                    {letterParagraphs.map((paragraph, i) => (
                      <p key={i} className="whitespace-pre-line">
                        {paragraph}
                      </p>
                    ))}
                  </div>

                  <div className="mt-10 border-t border-[#F0DCE0] pt-6">
                    <p className="text-sm text-[#66524F]">{letter.letterClosing}</p>
                    <p className="mt-1 font-serif text-3xl font-semibold italic text-[#2D1F1D]">
                      {letter.senderName}
                    </p>
                  </div>
                </article>
              </ScrollReveal>

              {/* Right interactive realistic pink rose bouquet with gentle scroll parallax */}
              <ScrollReveal variant="fade-left" delay={140} duration={900} className="flex items-center justify-center lg:col-span-5">
                <ScrollParallax speed={26} rotate={1.4}>
                  <RealisticBouquet />
                </ScrollParallax>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* Section 02: Galeri Scrapbook */}
        <ScrapbookGallery items={gallery} senderName={letter.senderName} />

        {/* Section 03: Timeline */}
        <TimelineSection items={timeline} senderName={letter.senderName} />

        {/* Section 04: Kuis Kenangan & Memory Matching */}
        <QuizSection questions={quiz} gallery={gallery} senderName={letter.senderName} />

        {/* Doa & Harapan + Kado 3D */}
        <CakeWishSection
          recipientName={letter.recipientName}
          senderName={letter.senderName}
          age={letter.age}
          viewerToken={viewerToken}
          blownCount={blownCandles}
          totalCandles={CANDLE_COUNT}
        />
      </main>

      {/* Elegant invitation closing footer */}
      <footer className="relative z-10 overflow-hidden bg-gradient-to-b from-[#FFF9F8] via-[#FCF1F3] to-[#F8E7EB]">
        {/* Champagne-gold top shimmer hairline */}
        <div
          aria-hidden="true"
          className="h-px w-full bg-gradient-to-r from-transparent via-[#DFBE82]/80 to-transparent"
        />
        {/* Soft ambient blossom glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 h-48 w-[34rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(244,196,210,0.34)_0%,rgba(244,196,210,0)_70%)]"
        />

        <div className="relative mx-auto max-w-5xl px-4 pt-12 pb-24 text-center sm:px-6 sm:pt-14 sm:pb-8">
          <ScrollReveal variant="fade-up" duration={820}>
            {/* Calligraphy ornament */}
            <div className="inline-flex items-center justify-center gap-3">
              <span aria-hidden="true" className="flex items-center gap-1.5">
                <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#D9B472] sm:w-12" />
                <span className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
              </span>
              <span className="overflow-visible px-1.5 py-1 font-script text-[2rem] leading-[1.2] text-[#B84E6F] sm:text-[2.25rem]">
                {t.nav.forRecipient(letter.recipientName)}
              </span>
              <span aria-hidden="true" className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
                <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#D9B472] sm:w-12" />
              </span>
            </div>

            <p className="heading-editorial mt-3 pb-1 text-2xl font-semibold leading-[1.2] sm:text-[2rem]">
              {t.footer.title(letter.age, letter.recipientName)}
            </p>

            {letter.closingQuote && (
              <p className="mx-auto mt-3 max-w-lg font-serif text-base italic leading-relaxed text-[#6E5652] sm:text-[1.06rem]">
                “{letter.closingQuote}”
              </p>
            )}
          </ScrollReveal>

          {/* Bottom divider & quiet utility row */}
          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#EBD6D4]/80 pt-6 text-xs text-[#7D6561] sm:flex-row">
            <p className="inline-flex items-center gap-2 tracking-[0.01em]">
              <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-[#C8984E]" />
              <span>{t.footer.madeWithLove(letter.senderName, letter.celebrationDateLabel)}</span>
            </p>

            <nav aria-label={t.nav.menuAria} className="hidden items-center gap-4 lg:flex">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="transition hover:text-[#B84E6F]"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setGiftOpened(false);
                  setMusicPlaying(false);
                  window.scrollTo({ top: 0 });
                }}
                className="cursor-pointer rounded-full border border-[#E5C9C6] bg-white/92 px-3.5 py-1.5 text-[11px] font-medium text-[#5C4643] transition hover:border-[#C8984E] hover:text-[#B84E6F]"
              >
                {t.common.closeEnvelope}
              </button>
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="cursor-pointer text-[11px] font-medium text-[#6E5652] underline-offset-4 transition hover:text-[#B84E6F] hover:underline"
              >
                {t.common.adminSpace}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {music && (
        <MusicController
          music={music}
          isPlaying={musicPlaying}
          onTogglePlay={() => setMusicPlaying((p) => !p)}
          autoStarted={giftOpened}
        />
      )}
    </div>
  );
}
