import { useEffect, useId, useRef } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface PetalParticle {
  kind: 'sakura' | 'sunflower';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  swayPhase: number;
  swayAmp: number;
  alpha: number;
  hueIdx: number;
  burst?: boolean;
  life?: number;
  maxLife?: number;
}

const SAKURA_COLORS = ['#FBE0E8', '#F6BACB', '#F0A1B8', '#FDF0F4'];
const SUNFLOWER_COLORS = ['#F7D065', '#EDB53A', '#FBE08B', '#E3A42B'];

function drawSakuraPetal(ctx: CanvasRenderingContext2D, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.55);
  ctx.bezierCurveTo(-s * 0.85, s * 0.25, -s * 0.85, -s * 0.65, -s * 0.18, -s * 0.55);
  // Signature delicate cherry-blossom notch at the tip
  ctx.quadraticCurveTo(0, -s * 0.32, s * 0.18, -s * 0.55);
  ctx.bezierCurveTo(s * 0.85, -s * 0.65, s * 0.85, s * 0.25, 0, s * 0.55);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 0.6;
  ctx.stroke();
}

function drawSunflowerPetal(ctx: CanvasRenderingContext2D, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 0.42, s * 0.3, -s * 0.36, -s * 0.42, 0, -s * 0.92);
  ctx.bezierCurveTo(s * 0.36, -s * 0.42, s * 0.42, s * 0.3, 0, s * 0.85);
  ctx.closePath();
  ctx.fill();

  // Delicate center vein for botanical texture
  ctx.strokeStyle = 'rgba(184, 122, 26, 0.34)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.62);
  ctx.lineTo(0, -s * 0.5);
  ctx.stroke();
}

function SunflowerSvg({ size = 112 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const outerGradId = `sf-outer-${uid}`;
  const innerGradId = `sf-inner-${uid}`;
  const centerGradId = `sf-center-${uid}`;
  const outerPetals = Array.from({ length: 14 }, (_, i) => i * (360 / 14));
  const innerPetals = Array.from({ length: 14 }, (_, i) => i * (360 / 14) + 360 / 28);
  const seeds = Array.from({ length: 18 }, (_, i) => {
    const a = i * 2.39996; // Golden angle spiral
    const r = Math.sqrt(i + 0.5) * 4.2;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  });

  return (
    <svg
      width={size}
      height={size}
      viewBox="-64 -64 128 128"
      fill="none"
      aria-hidden="true"
      className="h-full w-full"
    >
      <defs>
        <linearGradient id={outerGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBE08B" />
          <stop offset="65%" stopColor="#F0BC42" />
          <stop offset="100%" stopColor="#D69422" />
        </linearGradient>
        <linearGradient id={innerGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF0B8" />
          <stop offset="65%" stopColor="#F5C954" />
          <stop offset="100%" stopColor="#DF9F28" />
        </linearGradient>
        <radialGradient id={centerGradId} cx="42%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#7C5340" />
          <stop offset="65%" stopColor="#56362A" />
          <stop offset="100%" stopColor="#3B231B" />
        </radialGradient>
      </defs>

      {/* Outer ring of sunflower petals */}
      <g>
        {outerPetals.map((deg) => (
          <path
            key={`o-${deg}`}
            d="M0 -18 C-9 -30, -8 -48, 0 -58 C8 -48, 9 -30, 0 -18 Z"
            fill={`url(#${outerGradId})`}
            stroke="#C98A22"
            strokeOpacity="0.28"
            strokeWidth="0.6"
            transform={`rotate(${deg})`}
          />
        ))}
      </g>

      {/* Inner offset ring for lush layered fullness */}
      <g>
        {innerPetals.map((deg) => (
          <path
            key={`i-${deg}`}
            d="M0 -16 C-7.5 -27, -6.5 -41, 0 -50 C6.5 -41, 7.5 -27, 0 -16 Z"
            fill={`url(#${innerGradId})`}
            stroke="#C98A22"
            strokeOpacity="0.22"
            strokeWidth="0.5"
            transform={`rotate(${deg})`}
          />
        ))}
      </g>

      {/* Textured cocoa-gold disk center */}
      <circle cx="0" cy="0" r="20.5" fill={`url(#${centerGradId})`} stroke="#C8984E" strokeOpacity="0.5" strokeWidth="1" />
      <circle cx="0" cy="0" r="17" stroke="#E8C273" strokeOpacity="0.28" strokeWidth="0.7" strokeDasharray="1.8 2.6" />
      {seeds.map((s, idx) => (
        <circle
          key={idx}
          cx={s.x}
          cy={s.y}
          r={idx % 3 === 0 ? 1.5 : 1.15}
          fill={idx % 2 === 0 ? '#DFB365' : '#A9783E'}
          opacity={0.78}
        />
      ))}
    </svg>
  );
}

function SakuraFlower({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${r})`}>
      {[0, 72, 144, 216, 288].map((deg) => (
        <path
          key={deg}
          d="M0 -2 C-5 -6, -6 -13, -1.8 -15 Q0 -12.6 1.8 -15 C6 -13, 5 -6, 0 -2 Z"
          fill={color}
          stroke="#FFFFFF"
          strokeOpacity="0.72"
          strokeWidth="0.6"
          transform={`rotate(${deg})`}
        />
      ))}
      <circle cx="0" cy="0" r="2.8" fill="#C8984E" />
      <circle cx="0" cy="0" r="1.1" fill="#FFF3D4" />
    </g>
  );
}

/**
 * Interactive scroll-linked Sakura & Sunflower atmosphere framing the birthday landing page.
 * - Top sakura branches gently sway and drift with scroll velocity.
 * - Bottom sunflowers bloom open progressively as you scroll downward.
 * - Full-viewport canvas softly swirls sakura & sunflower petals with scroll breeze,
 *   pointer movement, and subtle background taps — all GPU-composited and pointer-events-none.
 */
export function ScrollBotanicalAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const topLeftRef = useRef<HTMLDivElement | null>(null);
  const topRightRef = useRef<HTMLDivElement | null>(null);
  const bottomLeftRef = useRef<HTMLDivElement | null>(null);
  const bottomRightRef = useRef<HTMLDivElement | null>(null);
  const sfLeftHeadRef = useRef<HTMLDivElement | null>(null);
  const sfRightHeadRef = useRef<HTMLDivElement | null>(null);
  const sfAccentRightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduced = prefersReducedMotion();
    let rafId = 0;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    let smoothProgress = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let hidden = document.hidden;

    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;
    let width = window.innerWidth;
    let height = window.innerHeight;

    let maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    const updateMaxScroll = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      updateMaxScroll();
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const makePetal = (randomY = true, kindOverride?: 'sakura' | 'sunflower'): PetalParticle => {
      const kind = kindOverride ?? (Math.random() < 0.62 ? 'sakura' : 'sunflower');
      // Bias ambient petals toward the sides on desktop so center reading copy stays serene
      let x = Math.random() * width;
      if (width >= 960 && Math.random() < 0.72) {
        x = Math.random() < 0.5 ? Math.random() * width * 0.24 : width - Math.random() * width * 0.24;
      }
      return {
        kind,
        x,
        y: randomY ? Math.random() * height : -20 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 0.35 + (kind === 'sakura' ? 0.14 : -0.1),
        vy: kind === 'sakura' ? 0.38 + Math.random() * 0.42 : 0.48 + Math.random() * 0.45,
        size: kind === 'sakura' ? 6 + Math.random() * 5.5 : 6.5 + Math.random() * 5,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.025,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.35 + Math.random() * 0.45,
        alpha: 0.48 + Math.random() * 0.34,
        hueIdx: Math.floor(Math.random() * 4),
      };
    };

    const baseCount = width < 640 ? 9 : 15;
    const petals: PetalParticle[] = Array.from({ length: baseCount }, () => makePetal(true));

    const onScroll = () => {
      const curr = window.scrollY;
      const delta = curr - lastScrollY;
      lastScrollY = curr;
      updateMaxScroll();
      scrollVelocity = Math.max(-28, Math.min(28, scrollVelocity + delta * 0.18));
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    const onPointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
    };

    // Subtle poetic burst of sakura & sunflower petals on tap/click
    const onPointerDown = (e: PointerEvent) => {
      if (reduced) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, textarea, select, [role="dialog"]')) return;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 1.4 + Math.random() * 1.9;
        const kind: 'sakura' | 'sunflower' = i % 2 === 0 ? 'sakura' : 'sunflower';
        petals.push({
          kind,
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 0.8,
          size: 6 + Math.random() * 5,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.09,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: 0.4,
          alpha: 0.9,
          hueIdx: Math.floor(Math.random() * 4),
          burst: true,
          life: 0,
          maxLife: 1.4 + Math.random() * 0.7,
        });
      }
      if (petals.length > baseCount + 40) {
        petals.splice(baseCount, petals.length - (baseCount + 40));
      }
    };

    let disposed = false;
    const onVisibility = () => {
      hidden = document.hidden;
      if (hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!disposed && !rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    let lastTime = performance.now();
    let elapsed = 0;

    const applyStaticState = () => {
      if (topLeftRef.current) topLeftRef.current.style.transform = 'none';
      if (topRightRef.current) topRightRef.current.style.transform = 'none';
      if (bottomLeftRef.current) bottomLeftRef.current.style.transform = 'none';
      if (bottomRightRef.current) bottomRightRef.current.style.transform = 'none';
      if (sfLeftHeadRef.current) sfLeftHeadRef.current.style.transform = 'scale(0.95)';
      if (sfRightHeadRef.current) sfRightHeadRef.current.style.transform = 'scale(0.95)';
      if (sfAccentRightRef.current) sfAccentRightRef.current.style.transform = 'scale(0.88)';
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!hidden) {
        elapsed += dt;

        const rawProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        smoothProgress += (rawProgress - smoothProgress) * Math.min(1, dt * 6);
        scrollVelocity *= Math.pow(0.08, dt);

        if (reduced) {
          applyStaticState();
        } else {
          // 1. Scroll-reactive top sakura branches (gentle drift + velocity breeze sway)
          const breeze = Math.sin(elapsed * 0.9) * 1.4 + scrollVelocity * 0.16;
          if (topLeftRef.current) {
            const y = smoothProgress * -38;
            topLeftRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${(-smoothProgress * 4 + breeze * 0.45).toFixed(2)}deg)`;
          }
          if (topRightRef.current) {
            const y = smoothProgress * -32;
            topRightRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${(smoothProgress * 4 - breeze * 0.45).toFixed(2)}deg)`;
          }

          // 2. Scroll-blooming bottom sunflowers (rise gently & open fully as user scrolls down!)
          const bloom = Math.min(1, Math.max(0, smoothProgress * 1.35 + 0.12));
          const bloomScaleLeft = 0.68 + bloom * 0.4;
          const bloomScaleRight = 0.64 + bloom * 0.44;
          const riseY = (1 - bloom) * 34;

          if (bottomLeftRef.current) {
            bottomLeftRef.current.style.transform = `translate3d(0, ${riseY.toFixed(2)}px, 0) rotate(${(Math.sin(elapsed * 0.75) * 1.8 - scrollVelocity * 0.14).toFixed(2)}deg)`;
          }
          if (bottomRightRef.current) {
            bottomRightRef.current.style.transform = `translate3d(0, ${(riseY * 1.1).toFixed(2)}px, 0) rotate(${(Math.cos(elapsed * 0.68) * 1.8 + scrollVelocity * 0.14).toFixed(2)}deg)`;
          }
          if (sfLeftHeadRef.current) {
            const spinL = smoothProgress * 64 + Math.sin(elapsed * 0.9) * 4;
            sfLeftHeadRef.current.style.transform = `scale(${bloomScaleLeft.toFixed(3)}) rotate(${spinL.toFixed(2)}deg)`;
          }
          if (sfRightHeadRef.current) {
            const spinR = -smoothProgress * 72 + Math.cos(elapsed * 0.85) * 4;
            sfRightHeadRef.current.style.transform = `scale(${bloomScaleRight.toFixed(3)}) rotate(${spinR.toFixed(2)}deg)`;
          }
          if (sfAccentRightRef.current) {
            const accentScale = 0.55 + bloom * 0.5;
            const spinA = smoothProgress * 52 + Math.sin(elapsed * 1.1) * 5;
            sfAccentRightRef.current.style.transform = `scale(${accentScale.toFixed(3)}) rotate(${spinA.toFixed(2)}deg)`;
          }

          // 3. Drifting & swirling sakura + sunflower petals canvas
          if (ctx) {
            ctx.clearRect(0, 0, width, height);
            for (let i = petals.length - 1; i >= 0; i--) {
              const p = petals[i];
              p.swayPhase += dt * 1.4;

              // Scroll breeze pulls petals softly opposite the scroll direction
              const windX = Math.sin(p.swayPhase) * p.swayAmp + scrollVelocity * 0.08 * (p.kind === 'sakura' ? 1 : -1);
              const windY = -scrollVelocity * 0.22;

              // Soft cursor parting interaction
              const dx = p.x - pointerX;
              const dy = p.y - pointerY;
              const distSq = dx * dx + dy * dy;
              if (distSq < 110 * 110 && distSq > 1) {
                const dist = Math.sqrt(distSq);
                const push = ((110 - dist) / 110) * 1.15;
                p.x += (dx / dist) * push;
                p.y += (dy / dist) * push;
                p.angle += 0.02;
              }

              p.x += (p.vx + windX) * (dt * 60);
              p.y += (p.vy + windY) * (dt * 60);
              p.angle += p.spin * (dt * 60) + scrollVelocity * 0.004;

              let drawAlpha = p.alpha;
              if (p.burst) {
                p.life = (p.life ?? 0) + dt;
                p.vx *= Math.pow(0.28, dt);
                p.vy = p.vy * Math.pow(0.32, dt) + dt * 0.55;
                const progress = p.life / (p.maxLife ?? 1.5);
                if (progress >= 1) {
                  petals.splice(i, 1);
                  continue;
                }
                drawAlpha *= Math.max(0, 1 - progress * progress);
              } else {
                if (p.y > height + 30) {
                  Object.assign(p, makePetal(false, p.kind));
                } else if (p.y < -45) {
                  p.y = height + 22;
                }
                if (p.x > width + 30) p.x = -22;
                if (p.x < -30) p.x = width + 22;
              }

              ctx.save();
              ctx.globalAlpha = drawAlpha;
              ctx.translate(p.x, p.y);
              ctx.rotate(p.angle);
              if (p.kind === 'sakura') {
                drawSakuraPetal(ctx, p.size, SAKURA_COLORS[p.hueIdx]);
              } else {
                drawSunflowerPetal(ctx, p.size, SUNFLOWER_COLORS[p.hueIdx]);
              }
              ctx.restore();
            }
          }
        }
      }
      if (!hidden && !disposed) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    if (!hidden) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <>
      {/* Full-viewport interactive sakura & sunflower petal breeze canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />

      {/* Top-left scroll-swaying sakura branch with golden bud accents */}
      <div
        ref={topLeftRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-14 left-0 z-0 hidden h-48 w-64 origin-top-left opacity-80 will-change-transform lg:block"
      >
        <svg viewBox="0 0 300 200" className="h-full w-full" fill="none">
          <path d="M-12 10 C56 38, 120 62, 206 90" stroke="#966C60" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M68 34 C98 18, 132 16, 162 32" stroke="#A1776B" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M126 64 C144 92, 166 112, 198 124" stroke="#A1776B" strokeWidth="1.6" strokeLinecap="round" />
          <SakuraFlower x={58} y={28} r={1.08} color="#F6BACB" />
          <SakuraFlower x={118} y={54} r={0.92} color="#FCE1E8" />
          <SakuraFlower x={160} y={32} r={0.78} color="#F8C8D6" />
          <SakuraFlower x={198} y={88} r={1.02} color="#EE9FB5" />
          <SakuraFlower x={188} y={120} r={0.74} color="#FBD4E0" />
          <SakuraFlower x={26} y={58} r={0.76} color="#F7C9D6" />
        </svg>
      </div>

      {/* Top-right scroll-swaying sakura branch */}
      <div
        ref={topRightRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-14 right-0 z-0 hidden h-48 w-64 origin-top-right opacity-80 will-change-transform lg:block"
      >
        <svg viewBox="0 0 300 200" className="h-full w-full" fill="none">
          <path d="M312 10 C244 38, 180 62, 94 90" stroke="#966C60" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M232 34 C202 18, 168 16, 138 32" stroke="#A1776B" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M174 64 C156 92, 134 112, 102 124" stroke="#A1776B" strokeWidth="1.6" strokeLinecap="round" />
          <SakuraFlower x={242} y={28} r={1.05} color="#F6BACB" />
          <SakuraFlower x={182} y={54} r={0.9} color="#FCE1E8" />
          <SakuraFlower x={140} y={32} r={0.78} color="#F8C8D6" />
          <SakuraFlower x={102} y={88} r={1.0} color="#EE9FB5" />
          <SakuraFlower x={112} y={120} r={0.72} color="#FBD4E0" />
          <SakuraFlower x={274} y={58} r={0.76} color="#F7C9D6" />
        </svg>
      </div>

      {/* Bottom-left scroll-blooming sunflower & sakura stem cluster */}
      <div
        ref={bottomLeftRef}
        aria-hidden="true"
        className="pointer-events-none fixed bottom-2 left-2 z-0 hidden h-44 w-44 origin-bottom-left opacity-88 will-change-transform xl:block"
      >
        {/* Slender stems & muted sage-olive botanical leaves */}
        <svg viewBox="0 0 180 180" className="absolute inset-0 h-full w-full" fill="none">
          <path d="M30 186 C36 144, 52 108, 72 78" stroke="#859779" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M12 184 C44 152, 78 134, 118 124" stroke="#9B7266" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M48 136 C20 124, 12 96, 36 88 C50 100, 52 120, 48 136 Z" fill="#9BB08E" fillOpacity="0.58" />
          <path d="M58 122 C86 106, 108 118, 96 142 C78 144, 66 136, 58 122 Z" fill="#A9BD9D" fillOpacity="0.52" />
          <SakuraFlower x={114} y={126} r={0.95} color="#F6BACB" />
          <SakuraFlower x={84} y={142} r={0.78} color="#FCE0E8" />
          <SakuraFlower x={126} y={96} r={0.68} color="#F2A9BF" />
        </svg>

        {/* Scroll-rotating blooming sunflower head */}
        <div
          ref={sfLeftHeadRef}
          className="absolute top-3 left-4 h-[106px] w-[106px] will-change-transform"
        >
          <SunflowerSvg size={106} />
        </div>
      </div>

      {/* Bottom-right scroll-blooming sunflower pair & sakura accent */}
      <div
        ref={bottomRightRef}
        aria-hidden="true"
        className="pointer-events-none fixed right-2 bottom-2 z-0 hidden h-48 w-48 origin-bottom-right opacity-88 will-change-transform xl:block"
      >
        <svg viewBox="0 0 190 190" className="absolute inset-0 h-full w-full" fill="none">
          <path d="M156 196 C148 150, 134 114, 114 78" stroke="#859779" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M172 192 C142 158, 106 140, 62 134" stroke="#859779" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M138 142 C168 126, 178 98, 152 90 C138 104, 134 126, 138 142 Z" fill="#9BB08E" fillOpacity="0.58" />
          <path d="M126 128 C98 112, 76 122, 86 146 C104 148, 118 140, 126 128 Z" fill="#A9BD9D" fillOpacity="0.5" />
          <SakuraFlower x={68} y={136} r={0.95} color="#F7C2D1" />
          <SakuraFlower x={96} y={156} r={0.75} color="#FCE3EA" />
        </svg>

        {/* Main blooming sunflower */}
        <div
          ref={sfRightHeadRef}
          className="absolute top-3 right-3 h-[112px] w-[112px] will-change-transform"
        >
          <SunflowerSvg size={112} />
        </div>

        {/* Smaller companion sunflower blooming slightly below-left */}
        <div
          ref={sfAccentRightRef}
          className="absolute bottom-14 left-4 h-[68px] w-[68px] will-change-transform"
        >
          <SunflowerSvg size={68} />
        </div>
      </div>
    </>
  );
}
