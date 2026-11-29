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

function createSharpStarTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0.5, 32, 32, 28);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.16, "rgba(240, 249, 255, 0.95)");
    grad.addColorStop(0.42, "rgba(186, 224, 255, 0.26)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createCosmicNebulaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, 1024, 512);
    const rand = createSeededRandom(994411);

    // Subtle deep-indigo & warm amber cosmic dust wisps behind the black hole
    for (let i = 0; i < 36; i++) {
      const cx = rand() * 1024;
      const cy = 90 + rand() * 332;
      const r = 70 + rand() * 155;
      const isAmber = i % 3 === 0;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(
        0,
        isAmber ? "rgba(217, 119, 62, 0.16)" : "rgba(48, 66, 138, 0.22)"
      );
      g.addColorStop(
        0.55,
        isAmber ? "rgba(146, 64, 34, 0.07)" : "rgba(28, 42, 96, 0.09)"
      );
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createWindowGlassSheenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "rgba(180, 225, 255, 0.28)");
    grad.addColorStop(0.2, "rgba(180, 225, 255, 0)");
    grad.addColorStop(0.8, "rgba(180, 225, 255, 0)");
    grad.addColorStop(1, "rgba(255, 210, 165, 0.2)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/* ==================== GARGANTUA-STYLE BLACK HOLE SHADERS ==================== */

const PHOTON_RING_VERTEX = `
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const PHOTON_RING_FRAGMENT = `
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    float ndotv = clamp(dot(normalize(vWorldNormal), normalize(vViewDir)), 0.0, 1.0);
    // Razor-thin glowing photon ring hugging the event horizon edge
    float rim = pow(1.0 - ndotv, 5.5);
    float innerCore = pow(1.0 - ndotv, 11.0);
    vec3 amber = vec3(1.0, 0.55, 0.22);
    vec3 whiteGold = vec3(1.0, 0.96, 0.84);
    vec3 color = mix(amber, whiteGold, innerCore) * (rim * 1.45 + innerCore * 1.8);
    float alpha = clamp(rim * 1.35, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
  }
`;

const ACCRETION_DISK_VERTEX = `
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ACCRETION_DISK_FRAGMENT = `
  uniform float uTime;
  varying vec3 vLocalPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    float r = length(vLocalPos.xy);
    float rNorm = clamp((r - 2.35) / (7.4 - 2.35), 0.0, 1.0);
    float angle = atan(vLocalPos.y, vLocalPos.x);

    // Keplerian differential orbital speed (faster near inner edge)
    float omega = uTime * (0.95 - rNorm * 0.65);
    float swirlAngle = angle + omega + 2.8 * (1.0 - rNorm);

    // Seamless periodic polar coordinates for plasma bands
    vec2 swirlCoord = vec2(cos(swirlAngle) * (2.5 + rNorm * 5.0), sin(swirlAngle) * (2.5 + rNorm * 5.0));
    float bands = noise(vec2(rNorm * 14.0, 0.0) + swirlCoord * 0.65);
    float fineStreaks = noise(vec2(rNorm * 28.0, 3.1) + swirlCoord * 1.45);
    float plasma = 0.45 + 0.55 * (bands * 0.65 + fineStreaks * 0.35);

    // Sharp inner cutoff + smooth outer fade
    float innerEdge = smoothstep(0.0, 0.07, rNorm);
    float outerEdge = pow(1.0 - rNorm, 1.85);
    float radialProfile = innerEdge * outerEdge;

    // Relativistic Doppler beaming boost on left approaching side
    float doppler = 1.0 + 0.36 * clamp(-vLocalPos.x / 5.2, -1.0, 1.0);

    // Color temperature gradient: white-cream -> gold-amber -> deep orange-crimson
    vec3 hotWhite = vec3(1.0, 0.96, 0.86);
    vec3 goldAmber = vec3(1.0, 0.68, 0.26);
    vec3 deepCrimson = vec3(0.85, 0.27, 0.14);

    vec3 col = mix(hotWhite, goldAmber, smoothstep(0.02, 0.38, rNorm));
    col = mix(col, deepCrimson, smoothstep(0.38, 0.92, rNorm));

    float intensity = radialProfile * plasma * doppler * 1.85;
    gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
  }
`;

const LENSING_HALO_VERTEX = `
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LENSING_HALO_FRAGMENT = `
  uniform float uTime;
  varying vec3 vLocalPos;

  void main() {
    float r = length(vLocalPos.xy);
    float rNorm = clamp((r - 2.32) / (4.15 - 2.32), 0.0, 1.0);
    float angle = atan(vLocalPos.y, vLocalPos.x);

    // Bent light arches brightest over top and under bottom of event horizon
    float verticalArch = pow(abs(sin(angle)), 0.72);
    float ringProfile = exp(-pow((rNorm - 0.14) * 4.4, 2.0)) * (1.0 - rNorm * 0.65);
    float shimmer = 0.88 + 0.12 * sin(angle * 4.0 + uTime * 0.7);
    float doppler = 1.0 + 0.22 * clamp(-vLocalPos.x / 3.2, -1.0, 1.0);

    vec3 whiteGold = vec3(1.0, 0.95, 0.82);
    vec3 warmAmber = vec3(1.0, 0.58, 0.22);
    vec3 col = mix(whiteGold, warmAmber, smoothstep(0.08, 0.78, rNorm));

    float alpha = clamp(ringProfile * (0.28 + 0.85 * verticalArch) * shimmer * doppler, 0.0, 1.0);
    gl_FragColor = vec4(col * alpha * 1.4, alpha);
  }
`;

export function SpaceViewport({ reducedMotion }: SpaceViewportProps) {
  const starLayerRef = useRef<THREE.Points>(null);
  const heroStarMatRef = useRef<THREE.PointsMaterial>(null);
  const accretionMeshRef = useRef<THREE.Mesh>(null);
  const lensingMeshRef = useRef<THREE.Mesh>(null);

  const textures = useMemo(() => {
    const posters = createPosterTextures();
    return {
      starSprite: createSharpStarTexture(),
      nebula: createCosmicNebulaTexture(),
      glassSheen: createWindowGlassSheenTexture(),
      reticle: posters.reticle,
      disposePosters: posters.dispose,
    };
  }, []);

  useEffect(() => {
    return () => {
      textures.starSprite.dispose();
      textures.nebula.dispose();
      textures.glassSheen.dispose();
      textures.disposePosters();
    };
  }, [textures]);

  const blackHoleMaterials = useMemo(() => {
    const photonRing = new THREE.ShaderMaterial({
      vertexShader: PHOTON_RING_VERTEX,
      fragmentShader: PHOTON_RING_FRAGMENT,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });

    const accretionDisk = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: ACCRETION_DISK_VERTEX,
      fragmentShader: ACCRETION_DISK_FRAGMENT,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });

    const lensingHalo = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: LENSING_HALO_VERTEX,
      fragmentShader: LENSING_HALO_FRAGMENT,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });

    return { photonRing, accretionDisk, lensingHalo };
  }, []);

  useEffect(() => {
    return () => {
      blackHoleMaterials.photonRing.dispose();
      blackHoleMaterials.accretionDisk.dispose();
      blackHoleMaterials.lensingHalo.dispose();
    };
  }, [blackHoleMaterials]);

  // 2,650+ crisp pinpoint 3D stars distributed in depth (Z = -14 to -60)
  const { bgStarGeo, heroStarGeo } = useMemo(() => {
    const rand = createSeededRandom(3082026);
    const white = new THREE.Color("#FFFFFF");
    const iceBlue = new THREE.Color("#C2E0FF");
    const paleGold = new THREE.Color("#FFE7BA");

    const bgCount = 2350;
    const bgPos = new Float32Array(bgCount * 3);
    const bgCol = new Float32Array(bgCount * 3);
    for (let i = 0; i < bgCount; i++) {
      bgPos[i * 3] = (rand() - 0.5) * 82;
      bgPos[i * 3 + 1] = -14 + rand() * 40;
      bgPos[i * 3 + 2] = -14 - rand() * 46;

      const pick = rand();
      const c = pick < 0.62 ? white : pick < 0.88 ? iceBlue : paleGold;
      bgCol[i * 3] = c.r;
      bgCol[i * 3 + 1] = c.g;
      bgCol[i * 3 + 2] = c.b;
    }
    const geo1 = new THREE.BufferGeometry();
    geo1.setAttribute("position", new THREE.BufferAttribute(bgPos, 3));
    geo1.setAttribute("color", new THREE.BufferAttribute(bgCol, 3));

    const heroCount = 320;
    const heroPos = new Float32Array(heroCount * 3);
    const heroCol = new Float32Array(heroCount * 3);
    for (let i = 0; i < heroCount; i++) {
      heroPos[i * 3] = (rand() - 0.5) * 68;
      heroPos[i * 3 + 1] = -10 + rand() * 30;
      heroPos[i * 3 + 2] = -14 - rand() * 42;

      const pick = rand();
      const c = pick < 0.54 ? white : pick < 0.84 ? iceBlue : paleGold;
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

  useFrame((state) => {
    const t = reducedMotion ? 1.5 : state.clock.elapsedTime;

    if (accretionMeshRef.current) {
      const mat = accretionMeshRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t;
    }
    if (lensingMeshRef.current) {
      const mat = lensingMeshRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t;
    }

    if (!reducedMotion) {
      if (starLayerRef.current) {
        starLayerRef.current.rotation.z = Math.sin(t * 0.015) * 0.008;
      }
      if (heroStarMatRef.current) {
        heroStarMatRef.current.opacity = 0.84 + Math.sin(t * 2.0) * 0.14;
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
        <meshBasicMaterial color="#ffbe76" toneMapped={false} />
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

      {/* Etched Corner Reticles on Center Bay */}
      <mesh position={[0, 1.98, windowZ + 0.02]}>
        <planeGeometry args={[3.68, 3.25]} />
        <meshBasicMaterial
          map={textures.reticle}
          transparent
          opacity={0.68}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Ultra-Clear Observation Glass */}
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

      {/* ==================== DEEP SPACE & 3D BLACK HOLE (ALL fog={false}) ==================== */}
      <mesh position={[0, 2.5, -64]}>
        <planeGeometry args={[145, 90]} />
        <meshBasicMaterial color="#020308" fog={false} />
      </mesh>

      {/* Faint Deep-Indigo / Amber Cosmic Nebula Wisps */}
      <mesh position={[0, 2.8, -48]}>
        <planeGeometry args={[76, 36]} />
        <meshBasicMaterial
          map={textures.nebula}
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* 2,670 Crisp Pinpoint 3D Stars */}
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
          size={0.27}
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

      {/* ==================== 3D INTERSTELLAR / GARGANTUA BLACK HOLE ([0, 2.35, -24]) ==================== */}
      <group position={[0, 2.35, -24]}>
        {/* Event Horizon Pitch-Black Sphere (blocks stars cleanly behind it) */}
        <mesh>
          <sphereGeometry args={[2.3, 64, 64]} />
          <meshBasicMaterial color="#000000" fog={false} />
        </mesh>

        {/* Razor-Thin Glowing Photon Ring Hugging Event Horizon */}
        <mesh material={blackHoleMaterials.photonRing}>
          <sphereGeometry args={[2.37, 64, 64]} />
        </mesh>

        {/* Gravitational Lensing Halo (Bent Light Over Top & Bottom) */}
        <mesh
          ref={lensingMeshRef}
          position={[0, 0, -0.15]}
          rotation={[0.06, 0, -0.18]}
          material={blackHoleMaterials.lensingHalo}
        >
          <ringGeometry args={[2.32, 4.15, 128, 2]} />
        </mesh>

        {/* Animated Swirling 3D Accretion Disk */}
        <mesh
          ref={accretionMeshRef}
          rotation={[Math.PI * 0.43, 0.14, -0.18]}
          material={blackHoleMaterials.accretionDisk}
        >
          <ringGeometry args={[2.35, 7.4, 128, 4]} />
        </mesh>
      </group>
    </group>
  );
}
