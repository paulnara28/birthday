export type ButterflySpeciesId = 'sakura' | 'gold' | 'plum' | 'sun';

export interface ButterflySpecies {
  id: ButterflySpeciesId;
  edge: string;
  outer: string;
  mid: string;
  inner: string;
  hindOuter: string;
  vein: string;
  spot: string;
  body: string;
  dust: string;
  accent: string;
  speedMul: number;
  scaleRange: [number, number];
}

export const BUTTERFLY_SPECIES: ButterflySpecies[] = [
  {
    id: 'sakura',
    edge: '#3D1322',
    outer: '#C4456E',
    mid: '#F29AB7',
    inner: '#FFF0F5',
    hindOuter: '#BA3B64',
    vein: '#4A1829',
    spot: '#FFFBF7',
    body: '#2C141D',
    dust: '#F6B4CA',
    accent: '#E06C94',
    speedMul: 1.0,
    scaleRange: [0.95, 1.22],
  },
  {
    id: 'gold',
    edge: '#1F130B',
    outer: '#C96619',
    mid: '#EB9730',
    inner: '#FCD276',
    hindOuter: '#D97721',
    vein: '#24150B',
    spot: '#FFFDF5',
    body: '#1D130D',
    dust: '#F4B459',
    accent: '#E08222',
    speedMul: 1.06,
    scaleRange: [0.94, 1.2],
  },
  {
    id: 'plum',
    edge: '#23162D',
    outer: '#5D4C8A',
    mid: '#A292CE',
    inner: '#E7E4F8',
    hindOuter: '#4E3F79',
    vein: '#261831',
    spot: '#FAF7FF',
    body: '#1E1526',
    dust: '#B9ABE0',
    accent: '#7D68B0',
    speedMul: 0.94,
    scaleRange: [1.0, 1.24],
  },
  {
    id: 'sun',
    edge: '#2D1C0E',
    outer: '#C98A1A',
    mid: '#F5CF58',
    inner: '#FFF9DC',
    hindOuter: '#B87C18',
    vein: '#332010',
    spot: '#FFFDF8',
    body: '#26190E',
    dust: '#F9DC75',
    accent: '#D99A22',
    speedMul: 1.12,
    scaleRange: [0.92, 1.15],
  },
];

export interface CachedButterflySprite {
  foreWingRight: HTMLCanvasElement;
  hindWingRight: HTMLCanvasElement;
  foreShadow: HTMLCanvasElement;
  hindShadow: HTMLCanvasElement;
  body: HTMLCanvasElement;
  wingAnchorX: number;
  wingAnchorY: number;
  wingW: number;
  wingH: number;
  bodyW: number;
  bodyH: number;
  bodyAnchorY: number;
}

const spriteCache = new Map<ButterflySpeciesId, CachedButterflySprite>();

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const WING_W = 200;
const WING_H = 240;
const ANCHOR_X = 24;
const ANCHOR_Y = 122;

function traceForewingPath(ctx: CanvasRenderingContext2D, species: ButterflySpeciesId) {
  ctx.beginPath();
  ctx.moveTo(0, -3);
  if (species === 'sakura' || species === 'sun') {
    ctx.bezierCurveTo(26, -60, 94, -108, 152, -96);
    ctx.bezierCurveTo(168, -92, 170, -76, 158, -56);
    ctx.quadraticCurveTo(150, -40, 146, -24);
    ctx.quadraticCurveTo(138, -8, 126, 6);
    ctx.quadraticCurveTo(112, 18, 92, 24);
    ctx.bezierCurveTo(58, 32, 24, 24, 0, 10);
  } else if (species === 'gold') {
    ctx.bezierCurveTo(28, -56, 102, -102, 158, -84);
    ctx.bezierCurveTo(170, -78, 166, -54, 154, -36);
    ctx.bezierCurveTo(142, -18, 134, 4, 114, 16);
    ctx.bezierCurveTo(84, 30, 38, 26, 0, 10);
  } else {
    ctx.bezierCurveTo(24, -62, 92, -100, 142, -82);
    ctx.bezierCurveTo(160, -74, 162, -48, 152, -26);
    ctx.quadraticCurveTo(144, -10, 134, 6);
    ctx.quadraticCurveTo(120, 20, 98, 26);
    ctx.bezierCurveTo(60, 34, 26, 26, 0, 10);
  }
  ctx.closePath();
}

function traceHindwingPath(ctx: CanvasRenderingContext2D, species: ButterflySpeciesId) {
  ctx.beginPath();
  ctx.moveTo(0, 6);
  if (species === 'sakura' || species === 'sun') {
    ctx.bezierCurveTo(52, 0, 116, 14, 128, 42);
    ctx.quadraticCurveTo(132, 54, 122, 64);
    ctx.quadraticCurveTo(116, 70, 114, 78);
    ctx.quadraticCurveTo(106, 84, 98, 86);
    ctx.bezierCurveTo(98, 98, 100, 108, 95, 112);
    ctx.bezierCurveTo(90, 114, 87, 102, 85, 88);
    ctx.quadraticCurveTo(72, 98, 56, 94);
    ctx.quadraticCurveTo(40, 92, 28, 78);
    ctx.bezierCurveTo(14, 62, 4, 38, 0, 14);
  } else if (species === 'gold') {
    ctx.bezierCurveTo(56, 2, 118, 18, 126, 52);
    ctx.quadraticCurveTo(126, 68, 114, 78);
    ctx.quadraticCurveTo(100, 88, 86, 94);
    ctx.quadraticCurveTo(66, 102, 48, 92);
    ctx.quadraticCurveTo(28, 82, 14, 58);
    ctx.bezierCurveTo(6, 42, 2, 26, 0, 14);
  } else {
    ctx.bezierCurveTo(54, 0, 118, 16, 128, 46);
    ctx.quadraticCurveTo(130, 62, 118, 72);
    ctx.quadraticCurveTo(106, 84, 90, 92);
    ctx.quadraticCurveTo(70, 102, 50, 94);
    ctx.quadraticCurveTo(30, 84, 15, 60);
    ctx.bezierCurveTo(6, 44, 2, 28, 0, 14);
  }
  ctx.closePath();
}

function drawScaleDust(
  ctx: CanvasRenderingContext2D,
  seed: number,
  x0: number,
  y0: number,
  w: number,
  h: number,
  lightColor: string,
  darkColor: string,
  count: number,
) {
  const rand = seededRand(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const px = x0 + rand() * w;
    const py = y0 + rand() * h;
    const rx = 0.7 + rand() * 1.4;
    const ry = 0.4 + rand() * 0.85;
    const ang = rand() * Math.PI;
    ctx.globalAlpha = 0.04 + rand() * 0.08;
    ctx.fillStyle = rand() < 0.62 ? lightColor : darkColor;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, ang, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEyespot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  ringColor: string,
  irisColor: string,
  glint = true,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  ctx.fillStyle = ringColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 1.38, ry * 1.38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 1.08, ry * 1.08, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#181018';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();

  if (glint) {
    ctx.fillStyle = 'rgba(255, 252, 248, 0.9)';
    ctx.beginPath();
    ctx.arc(-rx * 0.22, -ry * 0.22, Math.max(1.1, rx * 0.24), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawTaperedVein(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  wStart: number,
  wEnd: number,
  color: string,
  alpha: number,
) {
  const steps = 6;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  let prevX = x0;
  let prevY = y0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const px = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
    const py = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
    ctx.lineWidth = wStart + (wEnd - wStart) * t;
    ctx.beginPath();
    ctx.moveTo(prevX, prevY);
    ctx.lineTo(px, py);
    ctx.stroke();
    prevX = px;
    prevY = py;
  }
  ctx.restore();
}

function buildForewingCanvas(sp: ButterflySpecies, shadowOnly: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WING_W;
  canvas.height = WING_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.translate(ANCHOR_X, ANCHOR_Y);

  if (shadowOnly) {
    traceForewingPath(ctx, sp.id);
    ctx.fillStyle = 'rgba(62, 34, 44, 0.14)';
    ctx.fill();
    return canvas;
  }

  traceForewingPath(ctx, sp.id);
  const fg = ctx.createLinearGradient(0, 10, 152, -88);
  if (sp.id === 'gold') {
    fg.addColorStop(0, '#B94F10');
    fg.addColorStop(0.22, '#F7BE53');
    fg.addColorStop(0.55, '#EC8E26');
    fg.addColorStop(0.84, '#B95412');
    fg.addColorStop(1, '#1F130B');
  } else if (sp.id === 'plum') {
    fg.addColorStop(0, '#443568');
    fg.addColorStop(0.26, '#DFDCF7');
    fg.addColorStop(0.54, '#A496D8');
    fg.addColorStop(0.82, '#5F4F8D');
    fg.addColorStop(1, '#23162D');
  } else if (sp.id === 'sun') {
    fg.addColorStop(0, '#E8C44F');
    fg.addColorStop(0.28, '#FFFBE2');
    fg.addColorStop(0.62, '#F7D25C');
    fg.addColorStop(0.86, '#C98A1A');
    fg.addColorStop(1, '#2D1C0E');
  } else {
    fg.addColorStop(0, '#B9577B');
    fg.addColorStop(0.24, '#FFF2F6');
    fg.addColorStop(0.52, '#F6A8C2');
    fg.addColorStop(0.82, '#C84771');
    fg.addColorStop(1, '#3D1322');
  }
  ctx.fillStyle = fg;
  ctx.fill();

  ctx.save();
  traceForewingPath(ctx, sp.id);
  ctx.clip();

  const glow = ctx.createRadialGradient(62, -26, 6, 70, -28, 76);
  glow.addColorStop(0, 'rgba(255, 253, 248, 0.54)');
  glow.addColorStop(0.55, 'rgba(255, 248, 242, 0.14)');
  glow.addColorStop(1, 'rgba(255, 248, 242, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-10, -110, 190, 150);

  if (sp.id === 'plum') {
    const iri = ctx.createLinearGradient(18, 0, 138, -76);
    iri.addColorStop(0, 'rgba(130, 212, 245, 0)');
    iri.addColorStop(0.45, 'rgba(148, 218, 250, 0.34)');
    iri.addColorStop(0.75, 'rgba(202, 162, 245, 0.24)');
    iri.addColorStop(1, 'rgba(130, 212, 245, 0)');
    ctx.fillStyle = iri;
    ctx.fillRect(-10, -110, 190, 150);
  }

  if (sp.id === 'sun') {
    ctx.fillStyle = 'rgba(46, 28, 12, 0.78)';
    const bars: Array<[number, number, number, number, number]> = [
      [34, -42, 11, 28, 0.22],
      [62, -62, 12, 34, 0.36],
      [88, -76, 13, 30, 0.45],
      [114, -84, 15, 24, 0.52],
    ];
    for (let i = 0; i < bars.length; i++) {
      const [bx, by, bw, bh, rot] = bars[i];
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, -6, bw, bh, 5);
      ctx.fill();
      ctx.restore();
    }
  }

  const borderGrad = ctx.createLinearGradient(96, -12, 164, -76);
  borderGrad.addColorStop(0, 'rgba(0,0,0,0)');
  borderGrad.addColorStop(0.32, sp.edge);
  borderGrad.addColorStop(1, sp.edge);
  ctx.fillStyle = borderGrad;
  ctx.globalAlpha = sp.id === 'gold' ? 0.94 : 0.86;
  ctx.beginPath();
  ctx.moveTo(100, -108);
  ctx.lineTo(185, -108);
  ctx.lineTo(185, 36);
  ctx.lineTo(76, 36);
  ctx.bezierCurveTo(108, 16, 122, -16, 126, -42);
  ctx.bezierCurveTo(128, -68, 116, -92, 100, -108);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = sp.edge;
  ctx.globalAlpha = 0.88;
  ctx.lineWidth = sp.id === 'gold' ? 7 : 5.5;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.bezierCurveTo(26, -60, 94, -106, 152, -94);
  ctx.stroke();
  ctx.globalAlpha = 1;

  drawScaleDust(
    ctx,
    sp.id === 'sakura' ? 101 : sp.id === 'gold' ? 202 : sp.id === 'plum' ? 303 : 404,
    0,
    -96,
    158,
    122,
    '#FFFFFF',
    sp.vein,
    170,
  );

  const basal = ctx.createRadialGradient(2, 4, 2, 12, 0, 44);
  basal.addColorStop(0, sp.edge);
  basal.addColorStop(0.5, `${sp.edge}66`);
  basal.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = basal;
  ctx.globalAlpha = 0.52;
  ctx.fillRect(-10, -48, 70, 82);
  ctx.globalAlpha = 1;

  const vAlpha = sp.id === 'gold' ? 0.9 : 0.62;
  const vW = sp.id === 'gold' ? 3.4 : 2.3;
  drawTaperedVein(ctx, 2, -2, 40, -34, 84, -44, vW, vW * 0.72, sp.vein, vAlpha);
  drawTaperedVein(ctx, 2, 4, 42, -6, 86, -24, vW, vW * 0.72, sp.vein, vAlpha);
  drawTaperedVein(ctx, 84, -44, 88, -34, 86, -24, vW * 0.7, vW * 0.65, sp.vein, vAlpha * 0.92);
  drawTaperedVein(ctx, 48, -32, 92, -62, 148, -86, vW * 0.75, 1.0, sp.vein, vAlpha);
  drawTaperedVein(ctx, 84, -44, 118, -56, 158, -62, vW * 0.72, 1.0, sp.vein, vAlpha);
  drawTaperedVein(ctx, 85, -36, 118, -38, 152, -36, vW * 0.7, 1.0, sp.vein, vAlpha);
  drawTaperedVein(ctx, 86, -24, 116, -20, 142, -14, vW * 0.68, 1.0, sp.vein, vAlpha);
  drawTaperedVein(ctx, 64, -12, 102, -4, 128, 6, vW * 0.7, 1.0, sp.vein, vAlpha);
  drawTaperedVein(ctx, 28, 3, 72, 10, 108, 20, vW * 0.72, 1.0, sp.vein, vAlpha);
  drawTaperedVein(ctx, 4, 8, 42, 18, 76, 26, vW * 0.62, 0.9, sp.vein, vAlpha * 0.8);

  ctx.fillStyle = sp.spot;
  if (sp.id === 'gold') {
    const outerPearls: Array<[number, number, number, number]> = [
      [154, -74, 3.2, 2.5],
      [152, -56, 3.0, 2.4],
      [147, -38, 3.0, 2.4],
      [140, -20, 2.9, 2.2],
      [130, -4, 2.8, 2.1],
      [118, 10, 2.5, 2.0],
    ];
    const innerPearls: Array<[number, number, number, number]> = [
      [138, -72, 4.6, 3.2],
      [137, -54, 4.2, 2.9],
      [132, -36, 3.6, 2.6],
      [125, -18, 3.4, 2.4],
      [115, -2, 3.1, 2.2],
      [104, 12, 2.8, 2.0],
      [124, -66, 3.6, 2.4],
    ];
    for (const [sx, sy, rx, ry] of outerPearls) {
      ctx.globalAlpha = 0.94;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [sx, sy, rx, ry] of innerPearls) {
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, -0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const pearls: Array<[number, number, number, number]> = [
      [144, -74, 5.2, 3.3],
      [143, -52, 4.4, 2.9],
      [136, -32, 4.0, 2.7],
      [126, -12, 3.6, 2.5],
      [112, 6, 3.2, 2.2],
      [125, -80, 3.4, 2.3],
      [124, -58, 3.0, 2.1],
    ];
    for (const [sx, sy, rx, ry] of pearls) {
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, -0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (sp.id === 'plum') {
    drawEyespot(ctx, 118, -48, 7.5, 6.5, -0.3, '#2B1A38', '#C6A3E6', true);
  } else if (sp.id === 'sakura') {
    drawEyespot(ctx, 120, -48, 6.0, 5.2, -0.3, '#4F182D', '#F7A9C3', true);
  }

  ctx.globalAlpha = 0.56;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(14, -22);
  ctx.bezierCurveTo(44, -68, 98, -100, 144, -90);
  ctx.stroke();

  ctx.restore();

  traceForewingPath(ctx, sp.id);
  ctx.strokeStyle = sp.edge;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  return canvas;
}

function buildHindwingCanvas(sp: ButterflySpecies, shadowOnly: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WING_W;
  canvas.height = WING_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.translate(ANCHOR_X, ANCHOR_Y);

  if (shadowOnly) {
    traceHindwingPath(ctx, sp.id);
    ctx.fillStyle = 'rgba(62, 34, 44, 0.13)';
    ctx.fill();
    return canvas;
  }

  traceHindwingPath(ctx, sp.id);
  const hg = ctx.createLinearGradient(6, 10, 106, 94);
  if (sp.id === 'gold') {
    hg.addColorStop(0, '#F9CB6B');
    hg.addColorStop(0.55, '#E48924');
    hg.addColorStop(0.84, '#B95312');
    hg.addColorStop(1, '#1F130B');
  } else if (sp.id === 'plum') {
    hg.addColorStop(0, '#E6E3F8');
    hg.addColorStop(0.52, '#9A8ACD');
    hg.addColorStop(0.82, '#51417D');
    hg.addColorStop(1, '#23162D');
  } else if (sp.id === 'sun') {
    hg.addColorStop(0, '#FFF8DB');
    hg.addColorStop(0.56, '#F4CD55');
    hg.addColorStop(0.85, '#B87C18');
    hg.addColorStop(1, '#2D1C0E');
  } else {
    hg.addColorStop(0, '#FFF0F5');
    hg.addColorStop(0.5, '#F09BB7');
    hg.addColorStop(0.84, '#BC3D66');
    hg.addColorStop(1, '#3D1322');
  }
  ctx.fillStyle = hg;
  ctx.fill();

  ctx.save();
  traceHindwingPath(ctx, sp.id);
  ctx.clip();

  const glow = ctx.createRadialGradient(48, 42, 4, 54, 44, 62);
  glow.addColorStop(0, 'rgba(255, 253, 248, 0.45)');
  glow.addColorStop(1, 'rgba(255, 248, 242, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-10, -4, 150, 126);

  ctx.strokeStyle = sp.edge;
  ctx.lineWidth = sp.id === 'gold' ? 18 : 14;
  ctx.globalAlpha = 0.88;
  traceHindwingPath(ctx, sp.id);
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (sp.id === 'sakura' || sp.id === 'sun') {
    ctx.strokeStyle = sp.id === 'sun' ? 'rgba(118, 156, 178, 0.45)' : 'rgba(255, 212, 228, 0.4)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(36, 26, 62, 0.35, 1.48);
    ctx.stroke();
  }

  drawScaleDust(
    ctx,
    sp.id === 'sakura' ? 505 : sp.id === 'gold' ? 606 : sp.id === 'plum' ? 707 : 808,
    0,
    4,
    126,
    98,
    '#FFFFFF',
    sp.vein,
    120,
  );

  const vAlpha = sp.id === 'gold' ? 0.88 : 0.56;
  const vW = sp.id === 'gold' ? 2.9 : 2.0;
  drawTaperedVein(ctx, 2, 10, 48, 18, 118, 42, vW, 1.0, sp.vein, vAlpha);
  drawTaperedVein(ctx, 2, 12, 48, 32, 114, 62, vW, 1.0, sp.vein, vAlpha);
  drawTaperedVein(ctx, 2, 14, 42, 44, 96, 82, vW, 1.0, sp.vein, vAlpha);
  drawTaperedVein(ctx, 2, 16, 30, 52, 68, 90, vW * 0.9, 0.9, sp.vein, vAlpha);
  drawTaperedVein(ctx, 2, 18, 18, 52, 38, 82, vW * 0.82, 0.85, sp.vein, vAlpha * 0.9);
  drawTaperedVein(ctx, 42, 26, 48, 34, 40, 46, vW * 0.65, 0.9, sp.vein, vAlpha * 0.78);

  if (sp.id === 'plum') {
    drawEyespot(ctx, 78, 56, 8.8, 7.6, 0.25, '#261734', '#D7BFF0', true);
    drawEyespot(ctx, 48, 70, 5.2, 4.6, 0.35, '#261734', '#C4A6E4', true);
  } else if (sp.id === 'sun') {
    drawEyespot(ctx, 64, 72, 6.4, 5.6, 0.2, '#2D1C0E', '#D85E3B', true);
  } else if (sp.id === 'sakura') {
    drawEyespot(ctx, 72, 62, 6.2, 5.4, 0.2, '#4A1829', '#F6AFC8', true);
  }

  ctx.fillStyle = sp.spot;
  ctx.globalAlpha = 0.92;
  const hSpots: Array<[number, number, number, number]> = [
    [114, 44, 3.0, 2.2],
    [110, 58, 3.2, 2.3],
    [98, 72, 3.4, 2.4],
    [82, 81, 3.4, 2.3],
    [62, 86, 3.3, 2.2],
    [42, 82, 3.0, 2.0],
    [25, 70, 2.5, 1.9],
  ];
  for (const [sx, sy, rx, ry] of hSpots) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const fwShadow = ctx.createLinearGradient(16, 4, 32, 34);
  fwShadow.addColorStop(0, 'rgba(38, 18, 28, 0.28)');
  fwShadow.addColorStop(1, 'rgba(38, 18, 28, 0)');
  ctx.fillStyle = fwShadow;
  ctx.fillRect(0, 0, 128, 38);

  ctx.restore();

  traceHindwingPath(ctx, sp.id);
  ctx.strokeStyle = sp.edge;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  return canvas;
}

function buildBodyCanvas(sp: ButterflySpecies): HTMLCanvasElement {
  const w = 92;
  const h = 176;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const cx = w * 0.5;
  const cy = h * 0.52;

  ctx.strokeStyle = sp.body;
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(cx - 2.4, cy - 36);
  ctx.bezierCurveTo(cx - 10, cy - 58, cx - 22, cy - 72, cx - 30, cy - 68);
  ctx.moveTo(cx + 2.4, cy - 36);
  ctx.bezierCurveTo(cx + 10, cy - 58, cx + 22, cy - 72, cx + 30, cy - 68);
  ctx.stroke();

  ctx.fillStyle = sp.body;
  ctx.save();
  ctx.translate(cx - 30, cy - 68);
  ctx.rotate(-0.68);
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sp.dust;
  ctx.beginPath();
  ctx.ellipse(-1.2, -0.4, 1.4, 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = sp.body;
  ctx.translate(cx + 30, cy - 68);
  ctx.rotate(0.68);
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sp.dust;
  ctx.beginPath();
  ctx.ellipse(1.2, -0.4, 1.4, 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const abGrad = ctx.createLinearGradient(cx - 6, cy + 12, cx + 6, cy + 12);
  abGrad.addColorStop(0, sp.edge);
  abGrad.addColorStop(0.45, sp.body);
  abGrad.addColorStop(1, '#120A0E');
  ctx.fillStyle = abGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 20, 6.0, 31, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 240, 228, 0.24)';
  ctx.lineWidth = 1.0;
  for (let s = -1; s <= 4; s++) {
    const sy = cy + 6 + s * 7.8;
    const hw = Math.max(2.6, 5.4 - Math.abs(s - 1) * 0.8);
    ctx.beginPath();
    ctx.moveTo(cx - hw, sy);
    ctx.quadraticCurveTo(cx, sy + 1.8, cx + hw, sy);
    ctx.stroke();
  }

  const thGrad = ctx.createRadialGradient(cx - 2, cy - 19, 1.5, cx, cy - 16, 14);
  thGrad.addColorStop(0, '#59424B');
  thGrad.addColorStop(0.55, sp.body);
  thGrad.addColorStop(1, '#11090D');
  ctx.fillStyle = thGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 14, 7.6, 14.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 248, 240, 0.42)';
  ctx.beginPath();
  ctx.arc(cx - 2.6, cy - 17, 1.25, 0, Math.PI * 2);
  ctx.arc(cx + 2.6, cy - 17, 1.25, 0, Math.PI * 2);
  ctx.arc(cx - 2.1, cy - 10, 1.05, 0, Math.PI * 2);
  ctx.arc(cx + 2.1, cy - 10, 1.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = sp.body;
  ctx.beginPath();
  ctx.arc(cx, cy - 31, 6.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0B0609';
  ctx.beginPath();
  ctx.ellipse(cx - 4.8, cy - 32.5, 3.0, 3.8, -0.2, 0, Math.PI * 2);
  ctx.ellipse(cx + 4.8, cy - 32.5, 3.0, 3.8, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.arc(cx - 5.4, cy - 33.8, 0.9, 0, Math.PI * 2);
  ctx.arc(cx + 4.2, cy - 33.8, 0.9, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

export function getButterflySprite(id: ButterflySpeciesId): CachedButterflySprite {
  const existing = spriteCache.get(id);
  if (existing) return existing;

  const sp = BUTTERFLY_SPECIES.find((s) => s.id === id) ?? BUTTERFLY_SPECIES[0];
  const sprite: CachedButterflySprite = {
    foreWingRight: buildForewingCanvas(sp, false),
    hindWingRight: buildHindwingCanvas(sp, false),
    foreShadow: buildForewingCanvas(sp, true),
    hindShadow: buildHindwingCanvas(sp, true),
    body: buildBodyCanvas(sp),
    wingAnchorX: ANCHOR_X,
    wingAnchorY: ANCHOR_Y,
    wingW: WING_W,
    wingH: WING_H,
    bodyW: 92,
    bodyH: 176,
    bodyAnchorY: 176 * 0.52,
  };
  spriteCache.set(id, sprite);
  return sprite;
}

export function drawCachedButterfly(
  ctx: CanvasRenderingContext2D,
  sprite: CachedButterflySprite,
  x: number,
  y: number,
  angle: number,
  scale: number,
  flapPhase: number,
  alpha: number,
  withShadow: boolean,
  bank = 0,
) {
  if (alpha <= 0.01) return;

  const rawSin = Math.sin(flapPhase);
  const flap = Math.sign(rawSin) * Math.pow(Math.abs(rawSin), 0.85);
  const hindSin = Math.sin(flapPhase - 0.34);
  const hindFlap = Math.sign(hindSin) * Math.pow(Math.abs(hindSin), 0.88);

  const foreBase = 0.2 + 0.8 * (0.5 + 0.5 * flap);
  const hindBase = 0.24 + 0.76 * (0.5 + 0.5 * hindFlap);

  const bankBias = Math.max(-0.24, Math.min(0.24, bank));
  const rightSpread = Math.max(0.14, foreBase * (1 + bankBias));
  const leftSpread = Math.max(0.14, foreBase * (1 - bankBias));
  const rightHindSpread = Math.max(0.14, hindBase * (1 + bankBias));
  const leftHindSpread = Math.max(0.14, hindBase * (1 - bankBias));

  const drawScale = 0.29 * scale;
  const wW = sprite.wingW * drawScale;
  const wH = sprite.wingH * drawScale;
  const ox = -sprite.wingAnchorX * drawScale;
  const oy = -sprite.wingAnchorY * drawScale;
  const bW = sprite.bodyW * drawScale;
  const bH = sprite.bodyH * drawScale;
  const bAnchorY = sprite.bodyAnchorY * drawScale;

  const lift = 1 + 0.14 * (1 - foreBase);

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  if (withShadow) {
    const shDist = (13 + 7 * lift) * scale;
    ctx.save();
    ctx.translate(shDist * 0.55, shDist);
    ctx.rotate(angle);
    ctx.scale(0.86, 0.86);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) * (0.62 - 0.18 * (lift - 1));
    ctx.save();
    ctx.scale(rightHindSpread, 1);
    ctx.drawImage(sprite.hindShadow, ox, oy, wW, wH);
    ctx.restore();
    ctx.save();
    ctx.scale(-leftHindSpread, 1);
    ctx.drawImage(sprite.hindShadow, ox, oy, wW, wH);
    ctx.restore();
    ctx.save();
    ctx.scale(rightSpread, 1);
    ctx.drawImage(sprite.foreShadow, ox, oy, wW, wH);
    ctx.restore();
    ctx.save();
    ctx.scale(-leftSpread, 1);
    ctx.drawImage(sprite.foreShadow, ox, oy, wW, wH);
    ctx.restore();
    ctx.restore();
  }

  ctx.rotate(angle);
  ctx.scale(lift, lift);

  const foreYScale = 1 + flap * 0.045;
  const hindYScale = 1 + hindFlap * 0.04;

  ctx.save();
  ctx.scale(rightHindSpread, hindYScale);
  ctx.drawImage(sprite.hindWingRight, ox, oy, wW, wH);
  ctx.restore();

  ctx.save();
  ctx.scale(-leftHindSpread, hindYScale);
  ctx.drawImage(sprite.hindWingRight, ox, oy, wW, wH);
  ctx.restore();

  ctx.save();
  ctx.scale(rightSpread, foreYScale);
  ctx.drawImage(sprite.foreWingRight, ox, oy, wW, wH);
  ctx.restore();

  ctx.save();
  ctx.scale(-leftSpread, foreYScale);
  ctx.drawImage(sprite.foreWingRight, ox, oy, wW, wH);
  ctx.restore();

  ctx.drawImage(sprite.body, -bW * 0.5, -bAnchorY, bW, bH);

  ctx.restore();
}
