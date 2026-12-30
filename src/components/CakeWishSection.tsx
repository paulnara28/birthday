import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CheckCircle2, Flame, Gift, Maximize2, Minimize2, RotateCcw, Send, Wind, ZoomIn, ZoomOut } from 'lucide-react';
import { launchConfetti } from '../lib/confetti';
import { submitWish } from '../lib/api';
import {
  applyStudioEnvironment,
  createAgeTopperTexture,
  createCandleStripeTexture,
  createContactShadowTexture,
  createFrameScheduler,
  createGlowTexture,
  createSmokeTexture,
  detectSoftwareWebGL,
  getOptimalPixelRatio,
} from '../lib/threeUtils';
import { BotanicalDivider } from './BotanicalDivider';
import { SectionLabel } from './SectionLabel';
import { GiftBox3D } from './GiftBox3D';
import { ScrollReveal } from './ScrollEffects';
import { useLanguage } from '../lib/i18n';

interface BirthdayCakeStageProps {
  recipientName: string;
  age: number;
  onBlownCountChange?: (count: number) => void;
}

interface CakeWishSectionProps {
  recipientName: string;
  senderName: string;
  age: number;
  viewerToken?: string;
  blownCount?: number;
  totalCandles?: number;
}

export const CANDLE_COUNT = 5;

const CANDLE_SLOTS = [
  { x: -0.5, z: 0.04, h: 0.46, rotZ: 0.03 },
  { x: -0.25, z: 0.14, h: 0.5, rotZ: 0.01 },
  { x: 0, z: 0.18, h: 0.54, rotZ: 0 },
  { x: 0.25, z: 0.14, h: 0.5, rotZ: -0.01 },
  { x: 0.5, z: 0.04, h: 0.46, rotZ: -0.03 },
];

/** Build a smooth beveled 3D heart shape for sugar decorations. */
function createHeartGeometry(scale = 0.075, depth = 0.024): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.9 * scale);
  shape.bezierCurveTo(1.25 * scale, -0.15 * scale, 1.35 * scale, 0.95 * scale, 0.55 * scale, 1.05 * scale);
  shape.bezierCurveTo(0.2 * scale, 1.1 * scale, 0.04 * scale, 0.78 * scale, 0, 0.62 * scale);
  shape.bezierCurveTo(-0.04 * scale, 0.78 * scale, -0.2 * scale, 1.1 * scale, -0.55 * scale, 1.05 * scale);
  shape.bezierCurveTo(-1.35 * scale, 0.95 * scale, -1.25 * scale, -0.15 * scale, 0, -0.9 * scale);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.center();
  return geo;
}

/** Build a smooth teardrop flame geometry using LatheGeometry. */
function createFlameGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t * height;
    const r = Math.max(0.001, Math.sin(Math.pow(t, 0.62) * Math.PI) * radius * (1 - t * 0.25));
    pts.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(pts, 18);
}

/** Add a ring of smooth glaze drips around a cake tier edge. */
function addGlazeDrips(
  parent: THREE.Group,
  material: THREE.Material,
  tierRadius: number,
  topY: number,
  count: number,
  minLen: number,
  maxLen: number,
  seedOffset: number,
  geometriesToDispose: THREE.BufferGeometry[],
) {
  const capGeo = new THREE.CylinderGeometry(tierRadius + 0.028, tierRadius + 0.028, 0.042, 48);
  geometriesToDispose.push(capGeo);
  const cap = new THREE.Mesh(capGeo, material);
  cap.position.y = topY - 0.01;
  cap.receiveShadow = true;
  cap.castShadow = true;
  parent.add(cap);

  const lipGeo = new THREE.TorusGeometry(tierRadius + 0.012, 0.032, 12, 56);
  lipGeo.rotateX(Math.PI / 2);
  geometriesToDispose.push(lipGeo);
  const lip = new THREE.Mesh(lipGeo, material);
  lip.position.y = topY - 0.018;
  parent.add(lip);

  const sphereGeo = new THREE.SphereGeometry(0.048, 12, 10);
  geometriesToDispose.push(sphereGeo);

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + seedOffset * 0.27;
    const wave = 0.5 + 0.5 * Math.sin(i * 2.13 + seedOffset);
    const len = minLen + wave * (maxLen - minLen);
    const radius = 0.036 + 0.012 * Math.cos(i * 1.7 + seedOffset);

    const dripGeo = new THREE.CylinderGeometry(radius * 0.9, radius * 0.96, len, 10);
    geometriesToDispose.push(dripGeo);
    const drip = new THREE.Mesh(dripGeo, material);
    const r = tierRadius + 0.018;
    drip.position.set(Math.cos(angle) * r, topY - 0.02 - len / 2, Math.sin(angle) * r);
    parent.add(drip);

    const drop = new THREE.Mesh(sphereGeo, material);
    drop.scale.setScalar(radius / 0.045);
    drop.position.set(Math.cos(angle) * r, topY - 0.02 - len, Math.sin(angle) * r);
    parent.add(drop);
  }
}

export function BirthdayCakeStage({ recipientName, age, onBlownCountChange }: BirthdayCakeStageProps) {
  const { t } = useLanguage();
  const [lit, setLit] = useState<boolean[]>(() => CANDLE_SLOTS.map(() => true));
  const [celebrated, setCelebrated] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const inlineSlotRef = useRef<HTMLDivElement | null>(null);
  const modalSlotRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const resizeSyncRef = useRef<() => void>(() => {});
  const litRef = useRef<boolean[]>(lit);
  const celebratedRef = useRef(celebrated);
  const extinguishRef = useRef<(index: number) => void>(() => {});
  const spawnSmokeRef = useRef<(index: number) => void>(() => {});
  const blowTimersRef = useRef<number[]>([]);
  const zoomActionRef = useRef<(factor: number | 'reset') => void>(() => {});

  litRef.current = lit;
  celebratedRef.current = celebrated;

  const blownCount = lit.filter((isOn) => !isOn).length;
  const allOut = blownCount === CANDLE_COUNT;

  useEffect(() => {
    onBlownCountChange?.(blownCount);
  }, [blownCount, onBlownCountChange]);

  const extinguishCandle = (index: number) => {
    setLit((prev) => {
      if (!prev[index]) return prev;
      const next = [...prev];
      next[index] = false;
      litRef.current = next;
      spawnSmokeRef.current(index);

      const remaining = next.filter(Boolean).length;
      if (remaining === 0 && !celebratedRef.current) {
        celebratedRef.current = true;
        setCelebrated(true);
        launchConfetti(3200, 145);
      }
      return next;
    });
  };
  extinguishRef.current = extinguishCandle;

  const clearBlowTimers = () => {
    blowTimersRef.current.forEach((id) => window.clearTimeout(id));
    blowTimersRef.current = [];
  };

  const blowAllCandles = () => {
    clearBlowTimers();
    let delayStep = 0;
    litRef.current.forEach((isOn, idx) => {
      if (isOn) {
        const timerId = window.setTimeout(() => extinguishRef.current(idx), delayStep * 130);
        blowTimersRef.current.push(timerId);
        delayStep += 1;
      }
    });
  };

  const relightCandles = () => {
    clearBlowTimers();
    const next = CANDLE_SLOTS.map(() => true);
    litRef.current = next;
    celebratedRef.current = false;
    setLit(next);
    setCelebrated(false);
  };

  useEffect(() => {
    return () => {
      clearBlowTimers();
    };
  }, []);

  useEffect(() => {
    if (!previewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [previewOpen]);

  useEffect(() => {
    const host = document.createElement('div');
    host.className = 'h-full w-full';
    canvasHostRef.current = host;
    const initialSlot = inlineSlotRef.current;
    if (initialSlot) {
      initialSlot.appendChild(host);
    }

    const container = mountRef.current;
    if (!container) {
      return () => {
        host.remove();
        canvasHostRef.current = null;
      };
    }

    let disposed = false;
    let initialized = false;
    let isVisible = false;
    let cleanupScene: (() => void) | null = null;

    const initScene = () => {
      if (initialized || disposed) return;
      initialized = true;

      const isSoftwareGl = detectSoftwareWebGL();
      const width = Math.max(host.clientWidth || container.clientWidth, 260);
      const height = Math.max(host.clientHeight || container.clientHeight, 220);

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        return;
      }
      renderer.setPixelRatio(getOptimalPixelRatio(isSoftwareGl));
      renderer.setSize(width, height, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
      renderer.shadowMap.enabled = !isSoftwareGl && window.innerWidth >= 768;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      host.appendChild(renderer.domElement);

      let contextLost = false;
      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
      };
      const onContextRestored = () => {
        contextLost = false;
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      const scene = new THREE.Scene();
      const envTex = applyStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 3.15, 7.65);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.56, 0);
    controls.enableZoom = true;
    controls.zoomSpeed = 0.85;
    controls.minDistance = 3.2;
    controls.maxDistance = 11.2;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.5;
    controls.rotateSpeed = 0.65;
    controls.update();

    const defaultCamPos = new THREE.Vector3(0, 3.15, 7.65);
    const defaultTarget = new THREE.Vector3(0, 1.56, 0);
    const tmpOffset = new THREE.Vector3();

    zoomActionRef.current = (action) => {
      if (action === 'reset') {
        camera.position.copy(defaultCamPos);
        controls.target.copy(defaultTarget);
        controls.update();
        return;
      }
      tmpOffset.subVectors(camera.position, controls.target);
      const nextDist = THREE.MathUtils.clamp(
        tmpOffset.length() * action,
        controls.minDistance,
        controls.maxDistance,
      );
      tmpOffset.setLength(nextDist);
      camera.position.copy(controls.target).add(tmpOffset);
      controls.update();
    };

    // Lighting — soft warm bakery studio + dynamic candlelight point light
    const hemi = new THREE.HemisphereLight('#FFF9F5', '#E8CFD4', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF3E4', 1.65);
    keyLight.position.set(4.5, 7.2, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 16;
      const d = 2.6;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.radius = 4;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#FAD2DE', 0.72);
    rimLight.position.set(-4.5, 3.2, -3.5);
    scene.add(rimLight);

    const candleLight = new THREE.PointLight('#FFCF78', 1.9, 5.2, 1.6);
    candleLight.position.set(0, 3.05, 0.25);
    scene.add(candleLight);

    // Tracking arrays for complete disposal
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    const cakeRoot = new THREE.Group();
    scene.add(cakeRoot);

    // Contact shadow plane grounding the porcelain cake stand
    const shadowTex = trackTex(createContactShadowTexture());
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      }),
    );
    const shadowPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.1, 4.1)), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.005;
    scene.add(shadowPlane);

    // Invisible shadow catcher floor for soft crisp directional shadow
    if (!isSoftwareGl) {
      const floorMat = trackMat(new THREE.ShadowMaterial({ opacity: 0.14, color: '#6E3B46' }));
      const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(10, 10)), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);
    }

    // 1. Glossy White Porcelain Pedestal Cake Stand
    const standProfile: THREE.Vector2[] = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.92, 0),
      new THREE.Vector2(0.94, 0.04),
      new THREE.Vector2(0.84, 0.09),
      new THREE.Vector2(0.46, 0.16),
      new THREE.Vector2(0.24, 0.25),
      new THREE.Vector2(0.2, 0.38),
      new THREE.Vector2(0.26, 0.49),
      new THREE.Vector2(0.21, 0.56),
      new THREE.Vector2(0.75, 0.62),
      new THREE.Vector2(1.76, 0.64),
      new THREE.Vector2(1.88, 0.71),
      new THREE.Vector2(1.85, 0.745),
      new THREE.Vector2(1.66, 0.715),
      new THREE.Vector2(0, 0.715),
    ];
    const standGeo = trackGeo(new THREE.LatheGeometry(standProfile, 64));
    const porcelainMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#FFFDFB',
        roughness: 0.14,
        metalness: 0.02,
        clearcoat: 0.92,
        clearcoatRoughness: 0.08,
      }),
    );
    const stand = new THREE.Mesh(standGeo, porcelainMat);
    stand.castShadow = true;
    stand.receiveShadow = true;
    cakeRoot.add(stand);

    // Subtle antique-gold trim ring around the cake stand rim
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#C28624',
        metalness: 0.9,
        roughness: 0.2,
      }),
    );
    const rimRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.86, 0.014, 10, 72)), goldMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.73;
    cakeRoot.add(rimRing);

    // 2. Shared Buttercream & Rich Berry-Rose Glaze Materials
    const frostingMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#FAE9DE',
        roughness: 0.7,
        metalness: 0,
        sheen: 0.16,
        sheenColor: new THREE.Color('#FFD2E0'),
        sheenRoughness: 0.8,
      }),
    );
    const pinkGlazeMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#DA5B84',
        roughness: 0.22,
        metalness: 0,
        clearcoat: 0.72,
        clearcoatRoughness: 0.12,
      }),
    );
    const rosetteMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#F0A3BA',
        roughness: 0.64,
      }),
    );
    const heartMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#A12149',
        roughness: 0.3,
        metalness: 0.04,
        clearcoat: 0.42,
      }),
    );

    // 3. Bottom Tier
    const bottomTier = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.36, 1.38, 0.86, 56)), frostingMat);
    bottomTier.position.y = 0.715 + 0.43;
    bottomTier.castShadow = true;
    bottomTier.receiveShadow = true;
    cakeRoot.add(bottomTier);

    addGlazeDrips(cakeRoot, pinkGlazeMat, 1.36, 1.575, 18, 0.12, 0.38, 1, geometries);

    // Piped buttercream pearl border around bottom base
    const bottomBeadCount = 34;
    const beadGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 8));
    const bottomBeads = new THREE.InstancedMesh(beadGeo, rosetteMat, bottomBeadCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < bottomBeadCount; i++) {
      const a = (i / bottomBeadCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 1.4, 0.755, Math.sin(a) * 1.4);
      dummy.scale.set(1.15, 0.78, 1.15);
      dummy.updateMatrix();
      bottomBeads.setMatrixAt(i, dummy.matrix);
    }
    bottomBeads.instanceMatrix.needsUpdate = true;
    cakeRoot.add(bottomBeads);

    // 4. Top Tier
    const topTier = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.92, 0.94, 0.73, 52)), frostingMat);
    topTier.position.y = 1.595 + 0.365;
    topTier.castShadow = true;
    topTier.receiveShadow = true;
    cakeRoot.add(topTier);

    addGlazeDrips(cakeRoot, pinkGlazeMat, 0.92, 2.325, 14, 0.1, 0.29, 3.4, geometries);

    // Piped blush-cream rosette border around top tier base and top rim
    const midBeadCount = 26;
    const midBeads = new THREE.InstancedMesh(beadGeo, rosetteMat, midBeadCount);
    for (let i = 0; i < midBeadCount; i++) {
      const a = (i / midBeadCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.96, 1.625, Math.sin(a) * 0.96);
      dummy.scale.set(0.92, 0.68, 0.92);
      dummy.updateMatrix();
      midBeads.setMatrixAt(i, dummy.matrix);
    }
    midBeads.instanceMatrix.needsUpdate = true;
    cakeRoot.add(midBeads);

    const topBeadCount = 24;
    const topBeads = new THREE.InstancedMesh(beadGeo, rosetteMat, topBeadCount);
    for (let i = 0; i < topBeadCount; i++) {
      const a = (i / topBeadCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.85, 2.345, Math.sin(a) * 0.85);
      dummy.scale.set(0.95, 0.78, 0.95);
      dummy.updateMatrix();
      topBeads.setMatrixAt(i, dummy.matrix);
    }
    topBeads.instanceMatrix.needsUpdate = true;
    cakeRoot.add(topBeads);

    // 5. 3D Beveled Berry-Pink Sugar Hearts on Both Tiers
    const heartGeoBig = trackGeo(createHeartGeometry(0.115, 0.026));
    const heartCountBottom = 6;
    for (let i = 0; i < heartCountBottom; i++) {
      const a = (i / heartCountBottom) * Math.PI * 2 + 0.35;
      const heart = new THREE.Mesh(heartGeoBig, heartMat);
      heart.position.set(Math.cos(a) * 1.385, 1.08 + (i % 2) * 0.04, Math.sin(a) * 1.385);
      heart.lookAt(Math.cos(a) * 3, heart.position.y, Math.sin(a) * 3);
      heart.castShadow = true;
      cakeRoot.add(heart);
    }

    const heartGeoSmall = trackGeo(createHeartGeometry(0.088, 0.02));
    const heartCountTop = 5;
    for (let i = 0; i < heartCountTop; i++) {
      const a = (i / heartCountTop) * Math.PI * 2 + 0.12;
      const heart = new THREE.Mesh(heartGeoSmall, heartMat);
      heart.position.set(Math.cos(a) * 0.945, 1.92, Math.sin(a) * 0.945);
      heart.lookAt(Math.cos(a) * 3, heart.position.y, Math.sin(a) * 3);
      heart.castShadow = true;
      cakeRoot.add(heart);
    }

    // 6. Edible Metallic Gold Pearl Sprinkles (InstancedMesh)
    const pearlGeo = trackGeo(new THREE.SphereGeometry(0.026, 8, 8));
    const pearlPositions: Array<{ x: number; y: number; z: number; s: number }> = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pearlPositions.push({
        x: Math.cos(a) * 1.39,
        y: 0.92 + Math.sin(i * 3.1) * 0.12,
        z: Math.sin(a) * 1.39,
        s: 0.8 + (i % 3) * 0.22,
      });
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.2;
      pearlPositions.push({
        x: Math.cos(a) * 0.955,
        y: 1.77 + Math.cos(i * 2.3) * 0.09,
        z: Math.sin(a) * 0.955,
        s: 0.72 + (i % 3) * 0.2,
      });
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.5;
      const r = 0.25 + (i % 4) * 0.13;
      pearlPositions.push({
        x: Math.cos(a) * r,
        y: 2.355,
        z: Math.sin(a) * r - 0.08,
        s: 0.7 + (i % 2) * 0.28,
      });
    }
    const pearls = new THREE.InstancedMesh(pearlGeo, goldMat, pearlPositions.length);
    pearlPositions.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      pearls.setMatrixAt(idx, dummy.matrix);
    });
    pearls.instanceMatrix.needsUpdate = true;
    cakeRoot.add(pearls);

    // 7. Embossed Gold Age Medallion Topper on Two Slender Picks
    const topperGroup = new THREE.Group();
    topperGroup.position.set(0, 2.33, -0.34);
    cakeRoot.add(topperGroup);

    const pickGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.009, 0.78, 8));
    [-0.14, 0.14].forEach((px) => {
      const pick = new THREE.Mesh(pickGeo, goldMat);
      pick.position.set(px, 0.39, 0);
      topperGroup.add(pick);
    });

    const medallionGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.036, 36));
    medallionGeo.rotateX(Math.PI / 2);
    const medallion = new THREE.Mesh(medallionGeo, goldMat);
    medallion.position.set(0, 0.86, 0);
    medallion.castShadow = true;
    topperGroup.add(medallion);

    const ageTex = trackTex(createAgeTopperTexture(age, maxAniso));
    const faceMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: ageTex,
        transparent: true,
      }),
    );
    const faceGeo = trackGeo(new THREE.PlaneGeometry(0.58, 0.58));
    const frontFace = new THREE.Mesh(faceGeo, faceMat);
    frontFace.position.set(0, 0.86, 0.02);
    topperGroup.add(frontFace);

    const backFace = new THREE.Mesh(faceGeo, faceMat);
    backFace.position.set(0, 0.86, -0.02);
    backFace.rotation.y = Math.PI;
    topperGroup.add(backFace);

    // 8. 5 Slender 3D Candles with Flickering Multi-Layer Flames & Hit Proxies
    const candleTex = trackTex(createCandleStripeTexture(maxAniso));
    const candleMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: candleTex,
        roughness: 0.4,
        metalness: 0.02,
        clearcoat: 0.24,
      }),
    );
    const wickMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#2D201D',
        roughness: 0.9,
      }),
    );
    const outerFlameGeo = trackGeo(createFlameGeometry(0.056, 0.21));
    const innerFlameGeo = trackGeo(createFlameGeometry(0.028, 0.115));
    const outerFlameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FF8A1A',
        emissive: '#FF5E00',
        emissiveIntensity: 2.3,
        roughness: 0.18,
        transparent: true,
        opacity: 0.96,
      }),
    );
    const innerFlameMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FFFDE8',
      }),
    );
    const glowTex = trackTex(createGlowTexture('255, 206, 118'));
    const smokeTex = trackTex(createSmokeTexture());
    const hitGeo = trackGeo(new THREE.SphereGeometry(0.22, 10, 8));
    const hitMat = trackMat(
      new THREE.MeshBasicMaterial({
        visible: false,
      }),
    );

    interface CandleRig {
      group: THREE.Group;
      flameGroup: THREE.Group;
      glowSprite: THREE.Sprite;
      glowMat: THREE.SpriteMaterial;
      hitMesh: THREE.Mesh;
      worldTip: THREE.Vector3;
      phase: number;
      scale: number;
    }

    const candleRigs: CandleRig[] = [];
    const hitMeshes: THREE.Mesh[] = [];

    CANDLE_SLOTS.forEach((slot, idx) => {
      const cGroup = new THREE.Group();
      cGroup.position.set(slot.x, 2.33, slot.z);
      cGroup.rotation.z = slot.rotZ;
      cakeRoot.add(cGroup);

      // Gold collar base seated into buttercream
      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.044, 0.014, 8, 18)), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.012;
      cGroup.add(collar);

      // Wax body
      const bodyGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.038, slot.h, 20));
      const body = new THREE.Mesh(bodyGeo, candleMat);
      body.position.y = slot.h / 2;
      body.castShadow = true;
      cGroup.add(body);

      // Dark wick
      const wick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0055, 0.006, 0.075, 6)), wickMat);
      wick.position.y = slot.h + 0.032;
      wick.rotation.z = 0.08 * (idx % 2 === 0 ? 1 : -1);
      cGroup.add(wick);

      // Flame pivot sitting atop wick
      const flameGroup = new THREE.Group();
      flameGroup.position.y = slot.h + 0.06;
      cGroup.add(flameGroup);

      const outerFlame = new THREE.Mesh(outerFlameGeo, outerFlameMat);
      flameGroup.add(outerFlame);

      const innerFlame = new THREE.Mesh(innerFlameGeo, innerFlameMat);
      innerFlame.position.y = 0.015;
      flameGroup.add(innerFlame);

      const glowMat = trackMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      );
      const glowSprite = new THREE.Sprite(glowMat);
      glowSprite.scale.set(0.46, 0.46, 1);
      glowSprite.position.y = 0.1;
      flameGroup.add(glowSprite);

      // Generous invisible raycast proxy centered on flame
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = slot.h + 0.12;
      hitMesh.userData.candleIndex = idx;
      cGroup.add(hitMesh);
      hitMeshes.push(hitMesh);

      candleRigs.push({
        group: cGroup,
        flameGroup,
        glowSprite,
        glowMat,
        hitMesh,
        worldTip: new THREE.Vector3(),
        phase: idx * 1.47,
        scale: 1,
      });
    });

    // 9. Rising 3D Smoke Wisps Particle Pool
    interface SmokePuff {
      sprite: THREE.Sprite;
      mat: THREE.SpriteMaterial;
      vel: THREE.Vector3;
      age: number;
      life: number;
      startScale: number;
    }
    const smokePuffs: SmokePuff[] = [];

    spawnSmokeRef.current = (candleIndex: number) => {
      const rig = candleRigs[candleIndex];
      if (!rig) return;
      rig.group.updateWorldMatrix(true, false);
      const tip = new THREE.Vector3(0, CANDLE_SLOTS[candleIndex].h + 0.09, 0);
      rig.group.localToWorld(tip);

      for (let i = 0; i < 6; i++) {
        const sMat = new THREE.SpriteMaterial({
          map: smokeTex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const sprite = new THREE.Sprite(sMat);
        sprite.position.set(
          tip.x + (Math.random() - 0.5) * 0.04,
          tip.y + i * 0.045,
          tip.z + (Math.random() - 0.5) * 0.04,
        );
        const startScale = 0.09 + Math.random() * 0.05;
        sprite.scale.set(startScale, startScale, 1);
        scene.add(sprite);
        smokePuffs.push({
          sprite,
          mat: sMat,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 0.22,
            0.42 + Math.random() * 0.26,
            (Math.random() - 0.5) * 0.14,
          ),
          age: -i * 0.08,
          life: 1.6 + Math.random() * 0.6,
          startScale,
        });
      }
    };

    // Raycasting for effortless tap & swipe extinguishing without conflicting with OrbitControls
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isSwipingFlames = false;

    const hitLitCandle = (clientX: number, clientY: number): number => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return -1;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      for (const h of hits) {
        const idx = h.object.userData.candleIndex as number;
        if (litRef.current[idx]) return idx;
      }
      return -1;
    };

    const onPointerDown = (e: PointerEvent) => {
      const hitIdx = hitLitCandle(e.clientX, e.clientY);
      if (hitIdx >= 0) {
        isSwipingFlames = true;
        controls.enabled = false;
        extinguishRef.current(hitIdx);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const hoverIdx = hitLitCandle(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hoverIdx >= 0 ? 'pointer' : 'grab';
      if (!isSwipingFlames) return;
      if (hoverIdx >= 0) {
        extinguishRef.current(hoverIdx);
      }
    };

    const onPointerUp = () => {
      if (isSwipingFlames) {
        isSwipingFlames = false;
        controls.enabled = true;
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const syncSize = () => {
      const target = host.parentElement || host;
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    };
    resizeSyncRef.current = syncSize;

    const ro = new ResizeObserver(() => syncSize());
    ro.observe(host);
    ro.observe(container);

    const scheduler = createFrameScheduler(renderer, isSoftwareGl);
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      // Subtle living breathing tilt on cake topper & dynamic candlelight flicker
      topperGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.06;

      let litCount = 0;
      candleRigs.forEach((rig, idx) => {
        const isLit = litRef.current[idx];
        const target = isLit ? 1 : 0;
        rig.scale += (target - rig.scale) * Math.min(1, dt * 11);

        if (isLit) litCount += 1;
        rig.flameGroup.visible = rig.scale > 0.02;
        if (rig.flameGroup.visible) {
          const f1 = Math.sin(elapsed * 13.5 + rig.phase);
          const f2 = Math.cos(elapsed * 21.1 + rig.phase * 1.4);
          const sx = (0.94 + f1 * 0.07) * rig.scale;
          const sy = (0.96 + f2 * 0.14) * rig.scale;
          rig.flameGroup.scale.set(sx, sy, sx);
          rig.flameGroup.rotation.z = f1 * 0.09;
          rig.flameGroup.rotation.x = f2 * 0.05;
          rig.glowMat.opacity = (0.72 + f1 * 0.16) * rig.scale;
          rig.glowSprite.scale.setScalar(0.42 + f2 * 0.05);
        }
      });

      const targetLight =
        litCount > 0 ? (litCount / CANDLE_COUNT) * 1.95 + Math.sin(elapsed * 15) * 0.14 : 0;
      candleLight.intensity += (targetLight - candleLight.intensity) * Math.min(1, dt * 8);

      // Animate rising smoke wisps
      for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const puff = smokePuffs[i];
        puff.age += dt;
        if (puff.age < 0) continue;
        if (puff.age >= puff.life) {
          scene.remove(puff.sprite);
          puff.mat.dispose();
          smokePuffs.splice(i, 1);
          continue;
        }
        const t = puff.age / puff.life;
        puff.sprite.position.addScaledVector(puff.vel, dt);
        puff.sprite.position.x += Math.sin(elapsed * 2.5 + i) * 0.0025;
        const size = puff.startScale + t * 0.42;
        puff.sprite.scale.set(size, size, 1);
        puff.mat.opacity = t < 0.2 ? (t / 0.2) * 0.46 : (1 - (t - 0.2) / 0.8) * 0.46;
      }

      if (isVisible && !contextLost && !renderer.getContext().isContextLost()) {
        controls.update();
        renderer.render(scene, camera);
      }
      scheduler.scheduleNext(animate);
    };

    animate();

    cleanupScene = () => {
      scheduler.stop();
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      controls.dispose();
      smokePuffs.forEach((p) => {
        scene.remove(p.sprite);
        p.mat.dispose();
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      resizeSyncRef.current = () => {};
    };
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (entry.isIntersecting) {
          initScene();
        }
      },
      { rootMargin: '420px 0px' },
    );
    io.observe(container);

    return () => {
      disposed = true;
      io.disconnect();
      cleanupScene?.();
      host.remove();
      canvasHostRef.current = null;
    };
  }, [age]);

  // Move live WebGL canvas host seamlessly between inline card and full-viewport portal modal
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const target = previewOpen ? modalSlotRef.current : inlineSlotRef.current;
    if (target && host.parentElement !== target) {
      target.appendChild(host);
    }
    const raf1 = window.requestAnimationFrame(() => {
      resizeSyncRef.current();
    });
    const timer = window.setTimeout(() => {
      resizeSyncRef.current();
    }, 120);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(timer);
    };
  }, [previewOpen]);

  const modalPortal =
    previewOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            onClick={() => setPreviewOpen(false)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#2B181C]/78 p-3 sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={t.cake.previewTitle(age)}
              className="animate-fade-up relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border border-[#EED9DC] bg-gradient-to-b from-[#FFFFFF] via-[#FFF9FA] to-[#FCF0F3] shadow-[0_32px_70px_-24px_rgba(45,24,30,0.55)]"
            >
              {/* Delicate champagne-gold top hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#DFBE82]/90 to-transparent"
              />

              {/* Elegant modal header */}
              <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#F0DCE0]/90 bg-white/95 px-5 py-4 text-left sm:px-7">
                <div className="min-w-0">
                  <p className="font-script text-[1.45rem] leading-none text-[#B84E6F]">
                    {t.cake.badge}
                  </p>
                  <p className="heading-editorial mt-0.5 pb-0.5 text-xl font-semibold leading-tight sm:text-2xl">
                    {t.cake.previewTitle(age)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#7E6662]">
                    {t.cake.previewHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#E7CBD2] bg-white px-4 py-2 text-xs font-medium text-[#4A3A37] shadow-xs transition hover:border-[#BE4B6C] hover:bg-[#FCEEEF] hover:text-[#BE4B6C]"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>{t.cake.close}</span>
                </button>
              </div>

              {/* Generous illuminated 3D cake stage */}
              <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-6">
                <div className="relative h-[52vh] min-h-[300px] w-full overflow-hidden rounded-[22px] border border-[#EED6DC] bg-[radial-gradient(circle_at_50%_40%,#FFF7F8_0%,#F3D9E2_54%,#E2BCC9_100%)] shadow-[inset_0_2px_20px_rgba(143,61,87,0.12)] sm:h-[58vh] sm:min-h-[380px]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,228,184,0.38)_0%,rgba(255,228,184,0)_70%)]"
                  />

                  {/* Subtle floating candle indicator dots */}
                  <div className="pointer-events-none absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/92 px-3 py-1.5 text-[11px] font-medium text-[#5F4845] shadow-xs">
                    <span className="flex items-center gap-1">
                      {lit.map((isOn, i) => (
                        <span
                          key={i}
                          className={`h-2 w-2 rounded-full transition-all duration-300 ${
                            isOn
                              ? 'bg-[#F09A36] shadow-[0_0_6px_rgba(255,168,54,0.8)]'
                              : 'bg-[#D6C3C5]'
                          }`}
                        />
                      ))}
                    </span>
                    <span className="tabular-nums">{t.cake.candlesOut(blownCount, CANDLE_COUNT)}</span>
                  </div>

                  <div
                    ref={modalSlotRef}
                    className="relative h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
                    role="img"
                    aria-label={t.cake.canvasAria(age, recipientName)}
                  />
                </div>
              </div>

              {/* Refined bottom action & zoom bar */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#F0DCE0]/90 bg-white/95 px-5 py-3.5 text-xs text-[#6E5652] sm:px-7">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => zoomActionRef.current(1.22)}
                    aria-label={t.cake.zoomOutAria}
                    title={t.cake.zoomOutAria}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#EFE0DC] bg-[#FDF6F5] text-[#2D1F1D] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C]"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomActionRef.current(0.8)}
                    aria-label={t.cake.zoomInAria}
                    title={t.cake.zoomInAria}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#EFE0DC] bg-[#FDF6F5] text-[#2D1F1D] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C]"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomActionRef.current('reset')}
                    aria-label={t.cake.resetAria}
                    title={t.cake.resetAria}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#EFE0DC] bg-[#FDF6F5] text-[#2D1F1D] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C]"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>

                {!allOut ? (
                  <button
                    type="button"
                    onClick={blowAllCandles}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#A93E5E]/20 bg-gradient-to-r from-[#BE4B6C] to-[#A63D5C] px-6 py-2.5 text-sm font-medium text-white shadow-[0_10px_22px_-8px_rgba(166,61,92,0.58)] transition hover:-translate-y-0.5 hover:brightness-105"
                  >
                    <Wind className="h-4 w-4" />
                    <span>{t.cake.blowAllBtn}</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A8721E] sm:text-sm">
                      <Flame className="h-4 w-4 text-[#BE4B6C]" />
                      <span>{t.cake.allOutPreview}</span>
                    </p>
                    <button
                      type="button"
                      onClick={relightCandles}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5C994] bg-[#FDF5EA] px-4 py-2 text-xs font-medium text-[#8C611D] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{t.cake.relight}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={mountRef} className="flex w-full flex-col items-center text-center">
      <SectionLabel>{t.cake.badge}</SectionLabel>

      {/* Interactive 3D Two-Tier Birthday Cake with Zoom & Expandable Live Preview */}
      <div className="mt-4 flex w-full flex-col items-center">
        <div className="flex w-full justify-center">
          <div className="pressed-frame relative flex w-full max-w-[460px] flex-col overflow-hidden rounded-[22px] border border-[#EFE0DC] bg-[#FFFFFF] sm:rounded-[26px]">
            <div className="px-3 pt-3 sm:px-4 sm:pt-4">
              <div
                ref={inlineSlotRef}
                className="relative mx-auto aspect-[4/3] w-full cursor-grab touch-none select-none overflow-hidden rounded-xl border border-[#F3E2E6] bg-[radial-gradient(circle_at_50%_38%,#F8EAEE_0%,#ECD0D9_60%,#D9B6C2_100%)] active:cursor-grabbing sm:rounded-2xl"
                role="img"
                aria-label={t.cake.canvasAria(age, recipientName)}
              />
            </div>

            {/* Zoom & Preview toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs text-[#6E5652] tabular-nums sm:px-4 sm:py-3">
              <div className="flex items-center gap-2.5">
                <span>{t.cake.candlesOut(blownCount, CANDLE_COUNT)}</span>
                {allOut && (
                  <button
                    type="button"
                    onClick={relightCandles}
                    className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#BE4B6C] hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{t.cake.relight}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => zoomActionRef.current(1.22)}
                  aria-label={t.cake.zoomOutAria}
                  title={t.cake.zoomOutAria}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#EFE0DC] bg-[#FDF6F5] text-[#2D1F1D] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C]"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => zoomActionRef.current(0.8)}
                  aria-label={t.cake.zoomInAria}
                  title={t.cake.zoomInAria}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#EFE0DC] bg-[#FDF6F5] text-[#2D1F1D] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C]"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => zoomActionRef.current('reset')}
                  aria-label={t.cake.resetAria}
                  title={t.cake.resetAria}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#EFE0DC] bg-[#FDF6F5] text-[#2D1F1D] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#E5C994] bg-[#FBF5EE] px-3 text-[11px] font-medium text-[#8C611D] transition hover:border-[#BE4B6C] hover:text-[#BE4B6C]"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>{t.cake.previewBtn}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {!allOut ? (
          <button
            type="button"
            onClick={blowAllCandles}
            className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#BE4B6C] px-7 py-3 text-sm font-medium text-white shadow-[0_10px_22px_-8px_rgba(190,75,108,0.55)] transition hover:-translate-y-0.5 hover:bg-[#A23A58]"
          >
            <Wind className="h-4 w-4" />
            <span>{t.cake.blowBtn}</span>
          </button>
        ) : (
          <div className="animate-fade-up mt-5 inline-flex max-w-md items-center gap-2 text-xs font-medium text-[#C8984E] sm:text-sm">
            <Flame className="h-4 w-4 shrink-0 text-[#BE4B6C]" />
            <span>{t.cake.allOutBanner(recipientName)}</span>
          </div>
        )}
      </div>

      {modalPortal}
    </div>
  );
}

export function CakeWishSection({
  recipientName,
  senderName,
  age,
  viewerToken,
  blownCount = 0,
  totalCandles = CANDLE_COUNT,
}: CakeWishSectionProps) {
  const { t } = useLanguage();
  const [wishText, setWishText] = useState('');
  const [wishSent, setWishSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [giftOpen, setGiftOpen] = useState(false);

  const allOut = blownCount >= totalCandles;

  const handleSubmitWish = async (e: FormEvent) => {
    e.preventDefault();
    setSendError('');
    if (!wishText.trim()) {
      setSendError(t.cake.wishRequired);
      return;
    }
    setSending(true);
    try {
      await submitWish(
        {
          author: recipientName,
          message: wishText.trim(),
          candlesBlown: blownCount,
        },
        viewerToken,
      );
      setWishSent(true);
      setGiftOpen(true);
      launchConfetti(2600, 100);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : t.cake.wishErrorFallback);
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="harapan" className="sage-paper relative scroll-mt-20 overflow-hidden border-t border-[#EFE0DC] py-16 sm:py-28">
      <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
        <ScrollReveal variant="fade-up">
          <SectionLabel>{t.cake.wishBadge}</SectionLabel>
          <h2 className="heading-editorial mt-2 pb-1 text-[1.65rem] font-semibold leading-[1.2] sm:text-[2.45rem]">
            {t.cake.wishLabel}
          </h2>
          <div className="mt-5">
            <BotanicalDivider />
          </div>
        </ScrollReveal>

        {/* Make a Wish Form paired with Interactive 3D Gift Box */}
        <div className="mx-auto mt-10 grid max-w-4xl items-center gap-7 sm:mt-12 sm:gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-10">
          {/* Interactive 3D Gift Box (frameless, alpha-transparent) */}
          <ScrollReveal variant="fade-right" delay={80} duration={840} className="flex flex-col items-center">
            <div className="relative h-[280px] w-full max-w-[330px] sm:h-[360px] sm:max-w-[390px]">
              <GiftBox3D
                isOpen={giftOpen}
                onToggleOpen={(next) => setGiftOpen(next)}
                ariaLabel={t.cake.giftAria}
              />
            </div>
            <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[#7E6662]">
              {giftOpen ? t.cake.giftHintOpen : t.cake.giftHintClosed}
            </p>
            <button
              type="button"
              onClick={() => {
                const next = !giftOpen;
                setGiftOpen(next);
                if (next) launchConfetti(1800, 70);
              }}
              className="mt-3 inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[#E7CBD2] bg-white/95 px-4 py-1.5 text-xs font-medium text-[#A23A58] shadow-xs transition hover:border-[#BE4B6C] hover:bg-[#FFF5F8]"
            >
              <Gift className="h-3.5 w-3.5 text-[#BE4B6C]" />
              <span>{giftOpen ? t.cake.giftCloseBtn : t.cake.giftOpenBtn}</span>
            </button>
          </ScrollReveal>

          <ScrollReveal variant="fade-left" delay={150} duration={840}>
          <div className="pressed-frame w-full rounded-[22px] border border-[#EFE0DC] bg-white p-5 text-left sm:rounded-[24px] sm:p-7">
            {wishSent ? (
              <div className="py-4 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#C8984E]" />
                <h3 className="mt-3 font-serif text-2xl font-semibold text-[#2D1F1D]">
                  {t.cake.wishSavedTitle}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#66524F]">
                  {t.cake.wishSavedBody(age, senderName)}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWishText('');
                    setWishSent(false);
                  }}
                  className="mt-5 cursor-pointer text-xs font-medium text-[#BE4B6C] underline-offset-4 hover:underline"
                >
                  {t.cake.writeAgain}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitWish}>
                <label htmlFor="wish-textarea" className="font-serif text-2xl font-semibold text-[#2D1F1D]">
                  {t.cake.wishLabel}
                </label>
                <p className="mt-1 text-xs leading-relaxed text-[#8B7470]">
                  {t.cake.wishPrivacy(senderName)}
                </p>
                <textarea
                  id="wish-textarea"
                  rows={4}
                  maxLength={1200}
                  value={wishText}
                  onChange={(e) => setWishText(e.target.value)}
                  placeholder={t.cake.wishPlaceholder(age)}
                  className="mt-4 w-full resize-none rounded-xl border border-[#EFE0DC] bg-[#FDF6F5] px-4 py-3 text-sm leading-relaxed text-[#2D1F1D] outline-none transition focus:border-[#C8984E] focus:ring-2 focus:ring-[#C8984E]/15"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-[#8B7470] tabular-nums">
                  <span>{t.cake.charCount(wishText.length)}</span>
                  {!allOut && <span>{t.cake.blowFirstHint}</span>}
                </div>
                {sendError && (
                  <p className="mt-2 text-xs font-medium text-[#BE4B6C]" role="alert">
                    {sendError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={sending}
                  className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#BE4B6C] px-5 py-3 text-sm font-medium text-white shadow-[0_10px_22px_-8px_rgba(190,75,108,0.55)] transition hover:bg-[#A23A58] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  <span>{sending ? t.cake.saving : t.cake.sendWish}</span>
                </button>
              </form>
            )}
          </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
