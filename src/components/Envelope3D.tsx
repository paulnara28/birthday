import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  applyStudioEnvironment,
  createFrameScheduler,
  detectSoftwareWebGL,
  getOptimalPixelRatio,
} from '../lib/threeUtils';

interface Envelope3DProps {
  recipientName: string;
  senderName: string;
  age: number;
  opening: boolean;
  onClick: () => void;
}

/** Crisp cotton letter card texture displayed as the card rises out of the 3D envelope. */
function createLetterCardTexture(recipientName: string, senderName: string, age: number): THREE.CanvasTexture {
  const w = 512;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFF9F2';
  ctx.fillRect(0, 0, w, h);

  // Fine gold double frame
  ctx.strokeStyle = '#C48A2B';
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.strokeStyle = 'rgba(176, 122, 34, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#A86E1E';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Selamat Ulang Tahun ke-${age}`, w / 2, 112);

  ctx.fillStyle = '#A6274F';
  ctx.font = '700 66px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(recipientName || 'Sheril', w / 2, 186);

  ctx.fillStyle = '#C48A2B';
  ctx.fillRect(w / 2 - 48, 232, 96, 3);

  ctx.fillStyle = '#4A3734';
  ctx.font = '500 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Dari ${senderName || 'Nara'}`, w / 2, 274);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft warm golden-rose glow emitted inside the envelope pocket as it opens. */
function createInnerGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size * 0.52, 8, size / 2, size * 0.52, size * 0.5);
  g.addColorStop(0, 'rgba(255, 240, 200, 0.92)');
  g.addColorStop(0.45, 'rgba(252, 210, 222, 0.52)');
  g.addColorStop(1, 'rgba(252, 210, 222, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp embossed monogram texture on top of the 3D berry-rose wax seal. */
function createWaxSealFaceTexture(initial: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createRadialGradient(size * 0.36, size * 0.32, 10, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, '#C93863');
  g.addColorStop(0.55, '#961F43');
  g.addColorStop(1, '#5E1128');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.38, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(245, 224, 181, 0.9)';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#FFF5E8';
  ctx.font = '700 112px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initial, size / 2, size / 2 + 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExtrudedTri(points: Array<[number, number]>, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
}

export function Envelope3D({
  recipientName,
  senderName,
  age,
  opening,
  onClick,
}: Envelope3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const openingRef = useRef(opening);
  openingRef.current = opening;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(mount.clientWidth, 260);
    const height = Math.max(mount.clientHeight, 220);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
        premultipliedAlpha: true,
      });
    } catch {
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(getOptimalPixelRatio(isSoftwareGl));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = !isSoftwareGl && window.innerWidth >= 768;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.background = 'transparent';
    mount.appendChild(renderer.domElement);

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

    const scene = new THREE.Scene();
    scene.background = null;
    const envTex = applyStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(0, 0.28, 6.45);

    // Balanced warm/cool studio light rig for crisp 3D fold shading
    scene.add(new THREE.HemisphereLight('#FFF5F7', '#B87E8F', 0.96));
    const keyLight = new THREE.DirectionalLight('#FFF1DF', 2.05);
    keyLight.position.set(3.5, 5.2, 5.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0006;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#F2A8C2', 0.95);
    rimLight.position.set(-4, 2, 2.5);
    scene.add(rimLight);

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const texs: THREE.Texture[] = [];
    const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };
    const tMat = <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    };
    const tTex = <T extends THREE.Texture>(t: T): T => {
      texs.push(t);
      return t;
    };

    const envelope = new THREE.Group();
    scene.add(envelope);

    // Envelope dimensions
    const W = 3.2;
    const H = 2.08;
    const hw = W / 2;
    const hh = H / 2;

    const backPaperMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#C76584',
        roughness: 0.78,
        sheen: 0.35,
        sheenColor: new THREE.Color('#F2B6C8'),
      }),
    );
    const frontPaperMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#DA7F9B',
        roughness: 0.74,
        sheen: 0.38,
        sheenColor: new THREE.Color('#FAD2DE'),
      }),
    );
    const flapOuterMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#E896B0',
        roughness: 0.7,
        sheen: 0.42,
        sheenColor: new THREE.Color('#FFE0EA'),
      }),
    );
    const goldLinerMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#D9A13B',
        metalness: 0.68,
        roughness: 0.28,
        side: THREE.DoubleSide,
      }),
    );
    const goldEdgeMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#BC8224',
        metalness: 0.88,
        roughness: 0.22,
      }),
    );

    // Back wall of envelope (z spans [-0.08, -0.03])
    const backWall = new THREE.Mesh(tGeo(new THREE.BoxGeometry(W, H, 0.05)), backPaperMat);
    backWall.position.z = -0.055;
    backWall.receiveShadow = true;
    envelope.add(backWall);

    // Champagne-gold inner foil liner lining back wall
    const liner = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(W - 0.14, H - 0.14)), goldLinerMat);
    liner.position.z = -0.025;
    envelope.add(liner);

    // Soft warm inner light radiating from the pocket when opening
    const innerGlowTex = tTex(createInnerGlowTexture());
    const innerGlowMat = tMat(
      new THREE.MeshBasicMaterial({
        map: innerGlowTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const innerGlow = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(W * 1.15, H * 1.2)), innerGlowMat);
    innerGlow.position.set(0, hh * 0.55, -0.012);
    envelope.add(innerGlow);

    // Letter card nestled strictly inside the pocket slit (z = 0.010, between liner -0.025 and front flaps +0.048)
    const letterTex = tTex(createLetterCardTexture(recipientName, senderName, age));
    const letterCardMat = tMat(
      new THREE.MeshStandardMaterial({
        map: letterTex,
        roughness: 0.58,
      }),
    );
    const letterCardBackMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFDFB',
        roughness: 0.7,
      }),
    );
    const letterGroup = new THREE.Group();
    letterGroup.position.set(0, -0.08, 0.01);
    envelope.add(letterGroup);

    const cardBody = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(W - 0.28, H - 0.28, 0.024)),
      [
        letterCardBackMat,
        letterCardBackMat,
        letterCardBackMat,
        letterCardBackMat,
        letterCardMat,
        letterCardBackMat,
      ],
    );
    cardBody.castShadow = true;
    letterGroup.add(cardBody);

    // Symmetrical left, right, and bottom front pocket flaps
    const leftFlapGeo = tGeo(
      createExtrudedTri(
        [
          [-hw, -hh],
          [-hw, hh],
          [0, -0.04],
        ],
        0.024,
      ),
    );
    const leftFlap = new THREE.Mesh(leftFlapGeo, frontPaperMat);
    leftFlap.position.z = 0.048;
    leftFlap.receiveShadow = true;
    envelope.add(leftFlap);

    const rightFlapGeo = tGeo(
      createExtrudedTri(
        [
          [hw, -hh],
          [0, -0.04],
          [hw, hh],
        ],
        0.024,
      ),
    );
    const rightFlap = new THREE.Mesh(rightFlapGeo, frontPaperMat);
    rightFlap.position.z = 0.052;
    rightFlap.receiveShadow = true;
    envelope.add(rightFlap);

    const bottomFlapGeo = tGeo(
      createExtrudedTri(
        [
          [-hw, -hh],
          [0, 0.24],
          [hw, -hh],
        ],
        0.028,
      ),
    );
    const bottomFlap = new THREE.Mesh(bottomFlapGeo, backPaperMat);
    bottomFlap.position.z = 0.068;
    bottomFlap.receiveShadow = true;
    envelope.add(bottomFlap);

    // Crisp gold seam accents along bottom flap
    const trimCurveL = new THREE.LineCurve3(
      new THREE.Vector3(-hw + 0.04, -hh + 0.04, 0.1),
      new THREE.Vector3(0, 0.23, 0.1),
    );
    const trimCurveR = new THREE.LineCurve3(
      new THREE.Vector3(0, 0.23, 0.1),
      new THREE.Vector3(hw - 0.04, -hh + 0.04, 0.1),
    );
    envelope.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(trimCurveL, 2, 0.013, 6, false)), goldEdgeMat));
    envelope.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(trimCurveR, 2, 0.013, 6, false)), goldEdgeMat));

    // Top triangular flap hinging smoothly around y = +hh
    // Note: z transitions from +0.082 (closed over front pocket) to -0.088 (seated behind back wall)
    // while the flap is swung outward toward the viewer, guaranteeing zero clipping at any frame.
    const flapPivot = new THREE.Group();
    flapPivot.position.set(0, hh, 0.082);
    envelope.add(flapPivot);

    const topFlapGeo = tGeo(
      createExtrudedTri(
        [
          [-hw, 0],
          [hw, 0],
          [0, -1.28],
        ],
        0.026,
      ),
    );
    const topFlap = new THREE.Mesh(topFlapGeo, flapOuterMat);
    topFlap.castShadow = true;
    flapPivot.add(topFlap);

    const topTrimL = new THREE.LineCurve3(
      new THREE.Vector3(-hw + 0.04, -0.02, 0.032),
      new THREE.Vector3(0, -1.26, 0.032),
    );
    const topTrimR = new THREE.LineCurve3(
      new THREE.Vector3(0, -1.26, 0.032),
      new THREE.Vector3(hw - 0.04, -0.02, 0.032),
    );
    flapPivot.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(topTrimL, 2, 0.013, 6, false)), goldEdgeMat));
    flapPivot.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(topTrimR, 2, 0.013, 6, false)), goldEdgeMat));

    // Gold inner lining triangle attached behind top flap (faces viewer once rotated past -90deg!)
    const innerTriShape = new THREE.Shape();
    innerTriShape.moveTo(-hw + 0.1, -0.04);
    innerTriShape.lineTo(hw - 0.1, -0.04);
    innerTriShape.lineTo(0, -1.14);
    innerTriShape.closePath();
    const innerTri = new THREE.Mesh(tGeo(new THREE.ShapeGeometry(innerTriShape)), goldLinerMat);
    innerTri.position.z = -0.01;
    flapPivot.add(innerTri);

    // 3D Embossed Deep Berry-Rose Wax Seal ringed in Burnished Gold
    const sealGroup = new THREE.Group();
    sealGroup.position.set(0, -1.16, 0.056);
    flapPivot.add(sealGroup);

    const sealRimMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#8E1F40',
        roughness: 0.3,
        clearcoat: 0.72,
        transparent: true,
        opacity: 1,
      }),
    );
    const sealRim = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.068, 32)),
      sealRimMat,
    );
    sealRim.rotation.x = Math.PI / 2;
    sealGroup.add(sealRim);

    const sealRingMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#BC8224',
        metalness: 0.88,
        roughness: 0.22,
        transparent: true,
        opacity: 1,
      }),
    );
    const sealGoldRing = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.255, 0.016, 10, 32)),
      sealRingMat,
    );
    sealGoldRing.position.z = 0.036;
    sealGroup.add(sealGoldRing);

    const initial = (recipientName.trim()[0] || 'S').toUpperCase();
    const sealFaceTex = tTex(createWaxSealFaceTexture(initial));
    const sealFaceMat = tMat(
      new THREE.MeshStandardMaterial({
        map: sealFaceTex,
        roughness: 0.34,
        transparent: true,
        opacity: 1,
      }),
    );
    const sealFace = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.245, 32)),
      sealFaceMat,
    );
    sealFace.position.z = 0.039;
    sealGroup.add(sealFace);

    // Floating amber-gold sparkle motes around envelope
    const moteGeo = tGeo(new THREE.OctahedronGeometry(0.042, 0));
    const moteMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#D49A32', transparent: true, opacity: 0.9 }),
    );
    const moteCount = 14;
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const moteSeeds = Array.from({ length: moteCount }, (_, i) => ({
      ang: (i / moteCount) * Math.PI * 2,
      radX: 1.85 + (i % 3) * 0.28,
      radY: 1.15 + (i % 2) * 0.32,
      z: (i % 3 - 1) * 0.45,
      speed: 0.32 + (i % 4) * 0.1,
    }));
    scene.add(motes);

    // Radial sparkle burst triggered when the wax seal breaks open
    const burstGeo = tGeo(new THREE.OctahedronGeometry(0.055, 0));
    const burstMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#F3C86A', transparent: true, opacity: 0 }),
    );
    const burstCount = 18;
    const burstMesh = new THREE.InstancedMesh(burstGeo, burstMat, burstCount);
    const burstSeeds = Array.from({ length: burstCount }, (_, i) => {
      const a = (i / burstCount) * Math.PI * 2 + (i % 2) * 0.14;
      const dist = 1.05 + (i % 4) * 0.38;
      return {
        dx: Math.cos(a) * dist,
        dy: Math.sin(a) * dist * 0.85 + 0.35,
        dz: 0.25 + (i % 3) * 0.22,
        rot: 2 + (i % 3) * 1.1,
      };
    });
    burstMesh.visible = false;
    scene.add(burstMesh);

    // Smooth pointer-follow 3D hover tilt
    const targetRot = { x: 0.06, y: -0.06 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = mount.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRot.y = THREE.MathUtils.clamp(nx * 0.28, -0.32, 0.32);
      targetRot.x = THREE.MathUtils.clamp(ny * 0.2, -0.22, 0.22);
    };
    const onPointerLeave = () => {
      targetRot.x = 0.06;
      targetRot.y = -0.06;
    };
    window.addEventListener('pointermove', onPointerMove);
    mount.addEventListener('pointerleave', onPointerLeave);

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    });
    ro.observe(mount);

    const scheduler = createFrameScheduler(renderer, isSoftwareGl);
    const dummy = new THREE.Object3D();
    let lastTime = performance.now();
    let elapsed = 0;
    let openProgress = 0;

    const animate = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (openingRef.current) {
        // Unhurried ~3.57s choreography so every phase breathes and shines
        openProgress = Math.min(1, openProgress + dt * 0.28);
      }

      // Phase 1 (0.00..0.24): Wax seal pops upward/forward, gently tilts, fades out + gold sparkle burst
      const sealT = THREE.MathUtils.smoothstep(openProgress, 0, 0.24);
      const sealPop = 1 + Math.sin(Math.min(sealT, 0.55) * Math.PI) * 0.16;
      sealGroup.scale.setScalar(Math.max(0.01, sealPop * (1 - sealT * 0.25)));
      sealGroup.position.set(0, -1.16 + sealT * 0.28, 0.056 + sealT * 0.52);
      sealGroup.rotation.z = sealT * 0.28;
      const sealAlpha = Math.max(0, 1 - THREE.MathUtils.smoothstep(openProgress, 0.08, 0.25));
      sealRimMat.opacity = sealAlpha;
      sealRingMat.opacity = sealAlpha;
      sealFaceMat.opacity = sealAlpha;
      sealGroup.visible = sealAlpha > 0.01;

      const burstT = THREE.MathUtils.smoothstep(openProgress, 0.04, 0.48);
      burstMesh.visible = burstT > 0.001 && burstT < 0.99;
      if (burstMesh.visible) {
        burstMat.opacity = Math.sin(burstT * Math.PI) * 0.95;
        burstSeeds.forEach((b, i) => {
          const ease = 1 - Math.pow(1 - burstT, 2.2);
          dummy.position.set(b.dx * ease, -0.1 + b.dy * ease, b.dz * ease);
          dummy.scale.setScalar(Math.max(0.01, (1 - burstT * 0.55) * 0.95));
          dummy.rotation.set(burstT * b.rot + i, burstT * 2.4, 0);
          dummy.updateMatrix();
          burstMesh.setMatrixAt(i, dummy.matrix);
        });
        burstMesh.instanceMatrix.needsUpdate = true;
      }

      // Phase 2 (0.14..0.56): Top triangular flap swings outward & over the top, past vertical behind back wall
      const flapT = THREE.MathUtils.smoothstep(openProgress, 0.14, 0.56);
      flapPivot.rotation.x = -flapT * Math.PI * 1.07;
      // Smoothly seat hinge from front pocket rim (+0.082) to behind back wall (-0.088) while flap points at viewer
      const hingeBackT = THREE.MathUtils.smoothstep(openProgress, 0.26, 0.5);
      flapPivot.position.z = THREE.MathUtils.lerp(0.082, -0.088, hingeBackT);

      // Soft warm golden light emanating from inside the open pocket
      const glowIn = THREE.MathUtils.smoothstep(openProgress, 0.26, 0.6);
      const glowOut = THREE.MathUtils.smoothstep(openProgress, 0.85, 1.0);
      innerGlowMat.opacity = Math.max(0, glowIn * (1 - glowOut * 0.5) * 0.82);

      // Phase 3 (0.44..0.78): Letter card glides strictly straight UP inside pocket slit (ZERO clipping!)
      const riseT = THREE.MathUtils.smoothstep(openProgress, 0.44, 0.78);
      // Phase 4 (0.74..1.00): Once bottom edge clears pocket rim (+1.04), card floats gracefully forward to reader
      const presentT = THREE.MathUtils.smoothstep(openProgress, 0.74, 1.0);

      const cardBob = presentT * Math.sin(elapsed * 2.1) * 0.045;
      letterGroup.position.y = -0.08 + riseT * 2.08 - presentT * 0.34 + cardBob;
      letterGroup.position.z = 0.01 + presentT * 0.74;
      letterGroup.rotation.x = -presentT * 0.05;
      letterGroup.rotation.y = presentT * Math.sin(elapsed * 1.4) * 0.04;
      letterGroup.scale.setScalar(1 + presentT * 0.16);

      // Smoothly pull camera back and settle envelope downward so neither flap nor card ever clips top edge
      const targetCamZ = THREE.MathUtils.lerp(6.45, 7.85, Math.max(flapT * 0.6, riseT));
      const targetCamY = THREE.MathUtils.lerp(0.28, 0.44, riseT);
      camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 5);
      camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 5);

      const tiltTargetX = openingRef.current
        ? THREE.MathUtils.lerp(0.08, 0.04, presentT)
        : targetRot.x + Math.sin(elapsed * 1.1) * 0.03;
      const tiltTargetY = openingRef.current ? 0 : targetRot.y + Math.sin(elapsed * 0.8) * 0.04;
      envelope.rotation.x += (tiltTargetX - envelope.rotation.x) * Math.min(1, dt * 6);
      envelope.rotation.y += (tiltTargetY - envelope.rotation.y) * Math.min(1, dt * 6);
      const idleFloat = (1 - riseT) * Math.sin(elapsed * 1.5) * 0.06;
      envelope.position.y = idleFloat - flapT * 0.28 - riseT * 0.42 - presentT * 0.56;

      // Sparkles circling gracefully
      moteSeeds.forEach((m, i) => {
        const a = m.ang + elapsed * m.speed * (openingRef.current ? 2.2 : 1);
        dummy.position.set(
          Math.cos(a) * (m.radX + riseT * 0.35),
          Math.sin(a * 0.8) * m.radY * 0.55 + riseT * 0.45,
          m.z,
        );
        const s = 0.6 + Math.sin(elapsed * 2.8 + i) * 0.35;
        dummy.scale.setScalar(s);
        dummy.rotation.set(elapsed + i, elapsed * 0.8, 0);
        dummy.updateMatrix();
        motes.setMatrixAt(i, dummy.matrix);
      });
      motes.instanceMatrix.needsUpdate = true;

      if (!contextLost && !renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }
      scheduler.scheduleNext(animate);
    };

    animate();

    return () => {
      scheduler.stop();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      mount.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
      envTex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [recipientName, senderName, age]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      aria-label={`Buka amplop ulang tahun untuk ${recipientName}`}
      className="relative mx-auto aspect-[4/3] w-full max-w-[420px] cursor-pointer select-none bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE4B6C] focus-visible:ring-offset-4 sm:aspect-[5/4] sm:max-w-[470px]"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle,rgba(245,186,203,0.42)_0%,rgba(245,186,203,0)_70%)] transition-opacity duration-700 ${
          opening ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div ref={mountRef} className="relative h-full w-full bg-transparent" />
    </div>
  );
}
