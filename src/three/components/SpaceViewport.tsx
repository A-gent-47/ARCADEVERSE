"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CORRIDOR_BOUNDS } from "@/three/layout/corridorLayout";
import { createPosterTextures } from "@/three/materials/hallDetailTextures";

interface SpaceViewportProps {
  reducedMotion: boolean;
}

function createSeededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise2D(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function createSharpStarTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0.5, 32, 32, 28);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.16, "rgba(240, 249, 255, 0.95)");
    grad.addColorStop(0.42, "rgba(186, 224, 255, 0.28)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createMilkyWayBandTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, 1024, 512);
    const rand = createSeededRandom(881122);

    const band = ctx.createLinearGradient(0, 80, 0, 432);
    band.addColorStop(0, "rgba(18, 42, 84, 0)");
    band.addColorStop(0.35, "rgba(44, 86, 140, 0.25)");
    band.addColorStop(0.5, "rgba(110, 160, 215, 0.34)");
    band.addColorStop(0.65, "rgba(44, 86, 140, 0.24)");
    band.addColorStop(1, "rgba(18, 42, 84, 0)");
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, 1024, 512);

    for (let i = 0; i < 42; i++) {
      const cx = rand() * 1024;
      const cy = 150 + rand() * 212;
      const r = 60 + rand() * 140;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, "rgba(148, 198, 245, 0.16)");
      g.addColorStop(0.55, "rgba(56, 102, 165, 0.08)");
      g.addColorStop(1, "rgba(18, 42, 84, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createLunarTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const width = 1024;
  const height = 512;

  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const albedoCtx = albedoCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bumpCtx = bumpCanvas.getContext("2d");

  if (albedoCtx && bumpCtx) {
    const aImg = albedoCtx.createImageData(width, height);
    const bImg = bumpCtx.createImageData(width, height);

    for (let y = 0; y < height; y++) {
      const v = y / height;
      for (let x = 0; x < width; x++) {
        const angle = (x / width) * Math.PI * 2;
        const nx = Math.cos(angle) * 2.2 + 4.5;
        const nz = Math.sin(angle) * 2.2 + 4.5;
        const ny = v * 4.4;

        const base = fbm2D(nx + ny * 0.15, nz + ny * 0.85, 5);
        const detail = fbm2D(nx * 4.2 + 11.3, nz * 4.2 + ny * 3.8, 3);
        const maria = Math.max(0, Math.min(1, (base - 0.34) * 2.1));

        const luma = 114 + maria * 74 + (detail - 0.5) * 34;
        const r = Math.max(44, Math.min(242, luma * 0.94));
        const g = Math.max(50, Math.min(246, luma * 0.98));
        const b = Math.max(64, Math.min(255, luma * 1.07));

        const idx = (y * width + x) * 4;
        aImg.data[idx] = r;
        aImg.data[idx + 1] = g;
        aImg.data[idx + 2] = b;
        aImg.data[idx + 3] = 255;

        const hVal = Math.max(
          0,
          Math.min(255, 115 + (detail - 0.5) * 140 + (maria - 0.5) * 45)
        );
        bImg.data[idx] = hVal;
        bImg.data[idx + 1] = hVal;
        bImg.data[idx + 2] = hVal;
        bImg.data[idx + 3] = 255;
      }
    }

    albedoCtx.putImageData(aImg, 0, 0);
    bumpCtx.putImageData(bImg, 0, 0);

    const rand = createSeededRandom(198407);
    for (let i = 0; i < 95; i++) {
      const cx = rand() * width;
      const cy = 40 + rand() * (height - 80);
      const radius = 4 + Math.pow(rand(), 2.2) * 26;

      const bowl = albedoCtx.createRadialGradient(cx, cy, 1, cx, cy, radius);
      bowl.addColorStop(0, "rgba(48, 56, 74, 0.34)");
      bowl.addColorStop(0.75, "rgba(74, 84, 108, 0.22)");
      bowl.addColorStop(0.92, "rgba(218, 232, 248, 0.35)");
      bowl.addColorStop(1, "rgba(218, 232, 248, 0)");
      albedoCtx.fillStyle = bowl;
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, radius, 0, Math.PI * 2);
      albedoCtx.fill();

      const bumpBowl = bumpCtx.createRadialGradient(cx, cy, 1, cx, cy, radius);
      bumpBowl.addColorStop(0, "rgba(35, 35, 35, 0.55)");
      bumpBowl.addColorStop(0.76, "rgba(60, 60, 60, 0.35)");
      bumpBowl.addColorStop(0.93, "rgba(245, 245, 245, 0.55)");
      bumpBowl.addColorStop(1, "rgba(128, 128, 128, 0)");
      bumpCtx.fillStyle = bumpBowl;
      bumpCtx.beginPath();
      bumpCtx.arc(cx, cy, radius, 0, Math.PI * 2);
      bumpCtx.fill();
    }
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.needsUpdate = true;

  return { albedo, bump };
}

function createWindowGlassSheenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "rgba(180, 225, 255, 0.3)");
    grad.addColorStop(0.2, "rgba(180, 225, 255, 0)");
    grad.addColorStop(0.8, "rgba(180, 225, 255, 0)");
    grad.addColorStop(1, "rgba(180, 225, 255, 0.22)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

const PLANET_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const PLANET_FRAGMENT_SHADER = `
  uniform sampler2D uAlbedo;
  uniform sampler2D uBump;
  uniform vec3 uSunDir;

  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vec3 albedo = texture2D(uAlbedo, vUv).rgb;

    float texel = 1.0 / 512.0;
    float hC = texture2D(uBump, vUv).r;
    float hR = texture2D(uBump, vUv + vec2(texel, 0.0)).r;
    float hU = texture2D(uBump, vUv + vec2(0.0, texel)).r;
    vec3 bumpOffset = vec3((hC - hR) * 1.45, (hC - hU) * 1.45, 0.0);

    vec3 n = normalize(vWorldNormal + bumpOffset * 0.22);
    float ndotl = dot(n, normalize(uSunDir));

    float diffuse = smoothstep(-0.08, 0.18, ndotl) * max(ndotl, 0.0);
    float earthshine = 0.012;
    vec3 nightTint = vec3(0.02, 0.04, 0.09);

    vec3 color = albedo * (diffuse * 1.18) + albedo * earthshine + nightTint * (1.0 - smoothstep(-0.1, 0.25, ndotl)) * 0.16;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const FRESNEL_VERTEX_SHADER = `
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRESNEL_FRAGMENT_SHADER = `
  uniform vec3 uSunDir;
  uniform vec3 uGlowColor;

  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    float rim = pow(clamp(1.0 + dot(vWorldNormal, vViewDir), 0.0, 1.0), 3.1);
    float sunWeight = smoothstep(-0.22, 0.72, dot(normalize(vWorldNormal), normalize(uSunDir)));
    float alpha = rim * (0.2 + 0.85 * sunWeight);
    gl_FragColor = vec4(uGlowColor, alpha);
  }
`;

export function SpaceViewport({ reducedMotion }: SpaceViewportProps) {
  const planetRef = useRef<THREE.Mesh>(null);
  const moonletRef = useRef<THREE.Mesh>(null);
  const starLayerRef = useRef<THREE.Points>(null);
  const heroStarMatRef = useRef<THREE.PointsMaterial>(null);
  const satelliteGroupRef = useRef<THREE.Group>(null);
  const satelliteBeaconRef = useRef<THREE.MeshBasicMaterial>(null);
  const shootingStarGroupRef = useRef<THREE.Group>(null);
  const shootingStarMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const textures = useMemo(() => {
    const lunar = createLunarTextures();
    const posters = createPosterTextures();
    return {
      starSprite: createSharpStarTexture(),
      milkyWay: createMilkyWayBandTexture(),
      lunarAlbedo: lunar.albedo,
      lunarBump: lunar.bump,
      glassSheen: createWindowGlassSheenTexture(),
      reticle: posters.reticle,
      disposePosters: posters.dispose,
    };
  }, []);

  useEffect(() => {
    return () => {
      textures.starSprite.dispose();
      textures.milkyWay.dispose();
      textures.lunarAlbedo.dispose();
      textures.lunarBump.dispose();
      textures.glassSheen.dispose();
      textures.disposePosters();
    };
  }, [textures]);

  const planetMaterials = useMemo(() => {
    const sunDirection = new THREE.Vector3(-0.76, 0.44, 0.48).normalize();

    const surface = new THREE.ShaderMaterial({
      uniforms: {
        uAlbedo: { value: textures.lunarAlbedo },
        uBump: { value: textures.lunarBump },
        uSunDir: { value: sunDirection },
      },
      vertexShader: PLANET_VERTEX_SHADER,
      fragmentShader: PLANET_FRAGMENT_SHADER,
      fog: false,
    });

    const fresnel = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: sunDirection },
        uGlowColor: { value: new THREE.Color("#a6e9ff") },
      },
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });

    return { surface, fresnel };
  }, [textures]);

  useEffect(() => {
    return () => {
      planetMaterials.surface.dispose();
      planetMaterials.fresnel.dispose();
    };
  }, [planetMaterials]);

  const { bgStarGeo, heroStarGeo } = useMemo(() => {
    const rand = createSeededRandom(3082026);
    const white = new THREE.Color("#FFFFFF");
    const blueWhite = new THREE.Color("#C2E0FF");
    const warmStar = new THREE.Color("#FFE9CC");

    const bgCount = 1950;
    const bgPos = new Float32Array(bgCount * 3);
    const bgCol = new Float32Array(bgCount * 3);
    for (let i = 0; i < bgCount; i++) {
      bgPos[i * 3] = (rand() - 0.5) * 76;
      bgPos[i * 3 + 1] = -14 + rand() * 38;
      bgPos[i * 3 + 2] = -14 - rand() * 41;

      const pick = rand();
      const c = pick < 0.65 ? white : pick < 0.9 ? blueWhite : warmStar;
      bgCol[i * 3] = c.r;
      bgCol[i * 3 + 1] = c.g;
      bgCol[i * 3 + 2] = c.b;
    }
    const geo1 = new THREE.BufferGeometry();
    geo1.setAttribute("position", new THREE.BufferAttribute(bgPos, 3));
    geo1.setAttribute("color", new THREE.BufferAttribute(bgCol, 3));

    const heroCount = 250;
    const heroPos = new Float32Array(heroCount * 3);
    const heroCol = new Float32Array(heroCount * 3);
    for (let i = 0; i < heroCount; i++) {
      heroPos[i * 3] = (rand() - 0.5) * 62;
      heroPos[i * 3 + 1] = -9 + rand() * 28;
      heroPos[i * 3 + 2] = -14 - rand() * 36;

      const c = rand() < 0.58 ? white : blueWhite;
      heroCol[i * 3] = c.r;
      heroCol[i * 3 + 1] = c.g;
      heroCol[i * 3 + 2] = c.b;
    }
    const geo2 = new THREE.BufferGeometry();
    geo2.setAttribute("position", new THREE.BufferAttribute(heroPos, 3));
    geo2.setAttribute("color", new THREE.BufferAttribute(heroCol, 3));

    return { bgStarGeo: geo1, heroStarGeo: geo2 };
  }, []);

  useEffect(() => {
    return () => {
      bgStarGeo.dispose();
      heroStarGeo.dispose();
    };
  }, [bgStarGeo, heroStarGeo]);

  useFrame((state, delta) => {
    if (reducedMotion) {
      if (shootingStarGroupRef.current) {
        shootingStarGroupRef.current.visible = false;
      }
      return;
    }

    const t = state.clock.elapsedTime;

    if (planetRef.current) {
      planetRef.current.rotation.y += delta * 0.004;
    }
    if (moonletRef.current) {
      moonletRef.current.rotation.y -= delta * 0.007;
    }
    if (starLayerRef.current) {
      starLayerRef.current.rotation.z = Math.sin(t * 0.018) * 0.008;
    }
    if (heroStarMatRef.current) {
      heroStarMatRef.current.opacity = 0.86 + Math.sin(t * 2.1) * 0.12;
    }

    // Slow-drifting orbital satellite crossing far behind the moon
    if (satelliteGroupRef.current) {
      const cycle = ((t * 0.42) % 28) - 14;
      satelliteGroupRef.current.position.x = cycle;
      satelliteGroupRef.current.position.y = 4.2 + Math.sin(t * 0.25) * 0.3;
      satelliteGroupRef.current.rotation.z = 0.15 + Math.sin(t * 0.4) * 0.05;
    }
    if (satelliteBeaconRef.current) {
      satelliteBeaconRef.current.opacity = Math.sin(t * 4.5) > 0.35 ? 1.0 : 0.1;
    }

    // Occasional delicate shooting star every ~15 seconds
    if (shootingStarGroupRef.current && shootingStarMatRef.current) {
      const period = 15;
      const local = t % period;
      if (local < 0.75) {
        const progress = local / 0.75;
        shootingStarGroupRef.current.visible = true;
        shootingStarGroupRef.current.position.set(
          -7.5 + progress * 15,
          6.8 - progress * 3.4,
          -40
        );
        shootingStarMatRef.current.opacity = Math.sin(progress * Math.PI) * 0.9;
      } else {
        shootingStarGroupRef.current.visible = false;
      }
    }
  });

  const roomWidth = CORRIDOR_BOUNDS.roomHalfWidth * 2; // 7.6
  const height = CORRIDOR_BOUNDS.roomHeight; // 4.4
  const windowZ = CORRIDOR_BOUNDS.roomMinZ; // -8.7

  return (
    <group>
      {/* ==================== BRUSHED TITANIUM OBSERVATION BULKHEAD (Z = -8.7) ==================== */}
      <mesh position={[0, height - 0.22, windowZ]}>
        <boxGeometry args={[roomWidth, 0.44, 0.24]} />
        <meshStandardMaterial color="#3c4663" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[0, height - 0.43, windowZ + 0.09]} rotation={[0.45, 0, 0]}>
        <boxGeometry args={[roomWidth - 0.2, 0.06, 0.08]} />
        <meshStandardMaterial color="#4b5778" roughness={0.32} metalness={0.82} />
      </mesh>

      <mesh position={[0, 0.12, windowZ + 0.05]} rotation={[-0.22, 0, 0]}>
        <boxGeometry args={[roomWidth, 0.24, 0.28]} />
        <meshStandardMaterial color="#3c4663" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[0, 0.23, windowZ + 0.15]}>
        <boxGeometry args={[3.72, 0.012, 0.015]} />
        <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
      </mesh>

      <mesh position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.12, height / 2, windowZ]}>
        <boxGeometry args={[0.24, height, 0.26]} />
        <meshStandardMaterial color="#3c4663" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.12, height / 2, windowZ]}>
        <boxGeometry args={[0.24, height, 0.26]} />
        <meshStandardMaterial color="#3c4663" roughness={0.38} metalness={0.78} />
      </mesh>

      <mesh position={[-1.95, height / 2, windowZ]}>
        <boxGeometry args={[0.11, height - 0.3, 0.2]} />
        <meshStandardMaterial color="#3c4663" roughness={0.36} metalness={0.8} />
      </mesh>
      <mesh position={[1.95, height / 2, windowZ]}>
        <boxGeometry args={[0.11, height - 0.3, 0.2]} />
        <meshStandardMaterial color="#3c4663" roughness={0.36} metalness={0.8} />
      </mesh>
      <mesh position={[0, 3.72, windowZ]}>
        <boxGeometry args={[roomWidth - 0.3, 0.075, 0.18]} />
        <meshStandardMaterial color="#3c4663" roughness={0.36} metalness={0.8} />
      </mesh>

      {/* Glass Thickness Bevel Trim & Etched Technical Corner Reticles on Center Bay */}
      <mesh position={[0, 1.98, windowZ + 0.02]}>
        <planeGeometry args={[3.68, 3.25]} />
        <meshBasicMaterial
          map={textures.reticle}
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Ultra-Clear Observation Glass Sheet */}
      <mesh position={[0, height / 2, windowZ - 0.02]}>
        <planeGeometry args={[roomWidth - 0.3, height - 0.4]} />
        <meshStandardMaterial
          map={textures.glassSheen}
          color="#cfe8ff"
          transparent
          opacity={0.02}
          roughness={0.06}
          metalness={0.2}
          depthWrite={false}
        />
      </mesh>

      {/* ==================== CRISP LIVING DEEP SPACE (ALL fog={false}) ==================== */}
      <mesh position={[0, 2.5, -62]}>
        <planeGeometry args={[140, 86]} />
        <meshBasicMaterial color="#02040b" fog={false} />
      </mesh>

      <mesh position={[0, 2.8, -52]} rotation={[0, 0, -0.34]}>
        <planeGeometry args={[68, 28]} />
        <meshBasicMaterial
          map={textures.milkyWay}
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      <points ref={starLayerRef} geometry={bgStarGeo}>
        <pointsMaterial
          map={textures.starSprite}
          size={0.14}
          vertexColors
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
          fog={false}
          toneMapped={false}
        />
      </points>

      <points geometry={heroStarGeo}>
        <pointsMaterial
          ref={heroStarMatRef}
          map={textures.starSprite}
          size={0.28}
          vertexColors
          transparent
          opacity={0.92}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
          fog={false}
          toneMapped={false}
        />
      </points>

      {/* Distant Slow-Drifting Orbital Satellite + Blinking Beacon */}
      <group ref={satelliteGroupRef} position={[-6, 4.2, -38]}>
        <mesh>
          <boxGeometry args={[0.24, 0.14, 0.14]} />
          <meshBasicMaterial color="#94a3b8" fog={false} />
        </mesh>
        <mesh position={[-0.42, 0, 0]}>
          <boxGeometry args={[0.48, 0.16, 0.02]} />
          <meshBasicMaterial color="#38bdf8" fog={false} />
        </mesh>
        <mesh position={[0.42, 0, 0]}>
          <boxGeometry args={[0.48, 0.16, 0.02]} />
          <meshBasicMaterial color="#38bdf8" fog={false} />
        </mesh>
        <mesh position={[0, 0.13, 0]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshBasicMaterial
            ref={satelliteBeaconRef}
            color="#f43f5e"
            transparent
            opacity={0.9}
            fog={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Occasional Delicate Distant Shooting Star */}
      <group ref={shootingStarGroupRef} visible={false} rotation={[0, 0, -0.22]}>
        <mesh>
          <planeGeometry args={[1.4, 0.025]} />
          <meshBasicMaterial
            ref={shootingStarMatRef}
            color="#e0f2fe"
            transparent
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Realistic 3D Shadowed Moon / Exoplanet (Unchanged) */}
      <group position={[0.5, 2.55, -24]}>
        <mesh ref={planetRef} material={planetMaterials.surface}>
          <sphereGeometry args={[3.4, 64, 64]} />
        </mesh>
        <mesh material={planetMaterials.fresnel}>
          <sphereGeometry args={[3.4 * 1.035, 64, 64]} />
        </mesh>
      </group>

      {/* Distant Rocky Moonlet Off-Axis */}
      <mesh
        ref={moonletRef}
        position={[-5.5, 4.2, -34]}
        material={planetMaterials.surface}
      >
        <sphereGeometry args={[0.62, 32, 32]} />
      </mesh>
    </group>
  );
}
