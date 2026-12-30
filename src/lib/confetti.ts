interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  alpha: number;
  shape: 'rect' | 'circle';
  gravity: number;
  drag: number;
}

const PALETTE = ['#BE4B6C', '#E89AB0', '#F7C9D6', '#DFB062', '#F5E4C8', '#D16A87'];

export function launchConfetti(durationMs = 2600, intensity = 110): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  const resize = () => {
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const w = window.innerWidth;
  const h = window.innerHeight;
  const particles: ConfettiParticle[] = [];

  for (let i = 0; i < intensity; i++) {
    const fromLeft = i % 2 === 0;
    const originX = fromLeft ? w * 0.28 + Math.random() * w * 0.18 : w * 0.54 + Math.random() * w * 0.18;
    const originY = h * 0.42 + (Math.random() - 0.5) * 60;
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.15;
    const speed = 5.5 + Math.random() * 9.5;
    particles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.5,
      size: 6 + Math.random() * 6,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      alpha: 1,
      shape: Math.random() > 0.35 ? 'rect' : 'circle',
      gravity: 0.18 + Math.random() * 0.08,
      drag: 0.985,
    });
  }

  const start = performance.now();
  let frameId = 0;

  const render = (now: number) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    let alive = 0;
    for (const p of particles) {
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot;

      if (elapsed > durationMs * 0.6) {
        p.alpha = Math.max(0, 1 - (elapsed - durationMs * 0.6) / (durationMs * 0.45));
      }

      if (p.alpha > 0.02 && p.y < window.innerHeight + 40) {
        alive += 1;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.52);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.36, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    if (alive > 0 && elapsed < durationMs + 600) {
      frameId = requestAnimationFrame(render);
    } else {
      cancelAnimationFrame(frameId);
      canvas.remove();
    }
  };

  frameId = requestAnimationFrame(render);
}
