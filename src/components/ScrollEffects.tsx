import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Ultra-slim champagne-gold & rose scroll progress hairline seated along the sticky header.
 * Updates DOM transform directly via rAF to avoid per-pixel React re-renders.
 */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / max));
      bar.style.transform = `scaleX(${progress})`;
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none relative h-[2px] w-full overflow-hidden bg-[#EFE0DC]/45">
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-[#DFBE82] via-[#C8984E] to-[#BE4B6C] will-change-transform"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}

/** Tracks which section id is currently prominent in the viewport for navbar highlighting. */
export function useActiveSection(sectionIds: string[]): string {
  const [activeId, setActiveId] = useState(sectionIds[0] || '');

  useEffect(() => {
    if (!sectionIds.length || typeof IntersectionObserver === 'undefined') return;

    const ratios = new Map<string, number>();
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        });

        let bestId = '';
        let bestRatio = 0;
        for (const id of sectionIds) {
          const r = ratios.get(id) ?? 0;
          if (r > bestRatio) {
            bestRatio = r;
            bestId = id;
          }
        }
        if (bestId) {
          setActiveId(bestId);
        } else if (window.scrollY < 160) {
          setActiveId(sectionIds[0]);
        }
      },
      {
        rootMargin: '-22% 0px -42% 0px',
        threshold: [0, 0.12, 0.25, 0.45, 0.7],
      },
    );

    elements.forEach((el) => observer.observe(el));

    const onScrollTop = () => {
      if (window.scrollY < 120) {
        setActiveId(sectionIds[0]);
      }
    };
    window.addEventListener('scroll', onScrollTop, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScrollTop);
    };
  }, [sectionIds]);

  return activeId;
}

export type RevealVariant = 'fade-up' | 'fade-left' | 'fade-right' | 'scale' | 'unfold';

interface ScrollRevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  className?: string;
  threshold?: number;
}

/**
 * Interactive scroll-reveal wrapper using IntersectionObserver.
 * Keeps compositor-only transforms/opacity and respects prefers-reduced-motion.
 */
export function ScrollReveal({
  children,
  variant = 'fade-up',
  delay = 0,
  duration = 760,
  className = '',
  threshold = 0.12,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {
        threshold,
        rootMargin: '0px 0px -48px 0px',
      },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, threshold]);

  return (
    <div
      ref={ref}
      data-reveal={variant}
      data-visible={visible ? 'true' : 'false'}
      className={`scroll-reveal ${className}`}
      style={
        {
          '--reveal-delay': `${delay}ms`,
          '--reveal-dur': `${duration}ms`,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}

interface ScrollParallaxProps {
  children: ReactNode;
  /** Maximum vertical shift in px relative to viewport center. */
  speed?: number;
  /** Optional subtle rotation in degrees tied to scroll progress. */
  rotate?: number;
  /** When true, ties directly to global page scrollY (ideal for fixed decorative accents). */
  mode?: 'element' | 'page';
  className?: string;
}

/**
 * Smooth GPU-composited scroll-linked parallax wrapper.
 * Mutates element transform directly in rAF for silky 60fps scrolling.
 */
export function ScrollParallax({
  children,
  speed = 28,
  rotate = 0,
  mode = 'element',
  className = '',
}: ScrollParallaxProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      if (mode === 'page') {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, window.scrollY / max));
        const y = (progress - 0.5) * speed * 2;
        const r = (progress - 0.5) * rotate * 2;
        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)${rotate ? ` rotate(${r.toFixed(2)}deg)` : ''}`;
        return;
      }

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const centerDelta = (rect.top + rect.height / 2 - vh / 2) / vh;
      const clamped = Math.max(-1.2, Math.min(1.2, centerDelta));
      const y = -clamped * speed;
      const r = clamped * rotate;
      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)${rotate ? ` rotate(${r.toFixed(2)}deg)` : ''}`;
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [speed, rotate, mode]);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}

interface AnimatedCounterProps {
  value: number;
  duration?: number;
}

/** Counts up a numeral smoothly once it enters the viewport. */
export function AnimatedCounter({ value, duration = 900 }: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState<number>(() => (prefersReducedMotion() ? value : 0));
  const startedRef = useRef(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplay(value);
      return;
    }

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const runCount = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplay(Math.round(eased * value));
        if (t < 1) {
          rafId = window.requestAnimationFrame(tick);
        }
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          runCount();
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [value, duration]);

  return <span ref={ref}>{display}</span>;
}

/** Interactive scroll-linked golden vertical line that draws downward as you scroll through a list. */
export function ScrollProgressLine({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const fill = fillRef.current;
    if (!container || !fill) return;
    if (prefersReducedMotion()) {
      fill.style.transform = 'scaleY(1)';
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.78;
      const total = Math.max(1, rect.height);
      const progress = Math.min(1, Math.max(0, (start - rect.top) / total));
      fill.style.transform = `scaleY(${progress})`;
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none w-[2px] overflow-hidden rounded-full bg-[#EFE0DC] ${className}`}
    >
      <div
        ref={fillRef}
        className="h-full w-full origin-top rounded-full bg-gradient-to-b from-[#DFBE82] via-[#C8984E] to-[#BE4B6C] will-change-transform"
        style={{ transform: 'scaleY(0)' }}
      />
    </div>
  );
}
