"use client";

import { useEffect, useMemo, useRef } from "react";
import { MeshReflectorMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { VisualQuality } from "@/store/settingsStore";
import { CORRIDOR_BOUNDS } from "@/three/layout/corridorLayout";
import {
  createPosterTextures,
  type TickerTextureHandle,
} from "@/three/materials/hallDetailTextures";

interface CorridorEnvironmentProps {
  visualQuality: VisualQuality;
  reducedMotion: boolean;
  tickerHandle: TickerTextureHandle;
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

function createFloorTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = 512;
  mapCanvas.height = 512;
  const mapCtx = mapCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const roughCtx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bumpCtx = bumpCanvas.getContext("2d");

  if (mapCtx && roughCtx && bumpCtx) {
    mapCtx.fillStyle = "#111422";
    mapCtx.fillRect(0, 0, 512, 512);

    // Smoother dark bevel seams (#484848) vs slightly rougher textured slate tile centers (#8e8e8e)
    roughCtx.fillStyle = "#484848";
    roughCtx.fillRect(0, 0, 512, 512);

    // Recessed grout seams in bump map
    bumpCtx.fillStyle = "#282828";
    bumpCtx.fillRect(0, 0, 512, 512);

    const rand = createSeededRandom(7701);
    const tiles: Array<[number, number]> = [
      [0, 0],
      [256, 0],
      [0, 256],
      [256, 256],
    ];

    for (const [tx, ty] of tiles) {
      const grad = mapCtx.createLinearGradient(tx, ty, tx + 256, ty + 256);
      grad.addColorStop(0, "#242a40");
      grad.addColorStop(1, "#1c2134");
      mapCtx.fillStyle = grad;
      mapCtx.fillRect(tx + 5, ty + 5, 246, 246);

      bumpCtx.fillStyle = "#c8c8c8";
      bumpCtx.fillRect(tx + 5, ty + 5, 246, 246);

      const rGrad = roughCtx.createRadialGradient(
        tx + 128,
        ty + 128,
        16,
        tx + 128,
        ty + 128,
        165
      );
      rGrad.addColorStop(0, "#949494");
      rGrad.addColorStop(0.75, "#787878");
      rGrad.addColorStop(1, "#525252");
      roughCtx.fillStyle = rGrad;
      roughCtx.fillRect(tx + 5, ty + 5, 246, 246);

      // Subtle micro-wear grain across tile surface
      for (let i = 0; i < 95; i++) {
        const sx = tx + 8 + rand() * 238;
        const sy = ty + 8 + rand() * 238;
        const sw = 2 + rand() * 9;
        mapCtx.fillStyle =
          rand() > 0.5
            ? "rgba(255, 255, 255, 0.025)"
            : "rgba(8, 12, 24, 0.08)";
        mapCtx.fillRect(sx, sy, sw, sw);

        const bumpVal = rand() > 0.5 ? 215 : 175;
        bumpCtx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
        bumpCtx.fillRect(sx, sy, sw, sw);
      }
    }

    mapCtx.strokeStyle = "#111422";
    mapCtx.lineWidth = 6;
    mapCtx.strokeRect(0, 0, 512, 512);
    mapCtx.beginPath();
    mapCtx.moveTo(256, 0);
    mapCtx.lineTo(256, 512);
    mapCtx.moveTo(0, 256);
    mapCtx.lineTo(512, 256);
    mapCtx.stroke();
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 12);
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 12);
  roughnessMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 12);
  bumpMap.needsUpdate = true;

  return { map, roughnessMap, bumpMap };
}

function createCeilingAcousticTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#181c2b";
    ctx.fillRect(0, 0, 512, 512);

    const rand = createSeededRandom(3105);
    for (let x = 0; x < 512; x += 128) {
      for (let y = 0; y < 512; y += 128) {
        ctx.fillStyle = "#22283d";
        ctx.fillRect(x + 4, y + 4, 120, 120);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 6, y + 6, 116, 116);

        for (let i = 0; i < 45; i++) {
          ctx.fillStyle =
            rand() > 0.5
              ? "rgba(255,255,255,0.02)"
              : "rgba(10,14,24,0.09)";
          ctx.fillRect(x + 8 + rand() * 112, y + 8 + rand() * 112, 2, 2);
        }
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 12);
  texture.needsUpdate = true;
  return texture;
}

function createWallPanelTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = 512;
  mapCanvas.height = 512;
  const mapCtx = mapCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const roughCtx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bumpCtx = bumpCanvas.getContext("2d");

  if (mapCtx && roughCtx && bumpCtx) {
    // Rich dark gunmetal slate (#1b2030) with strong bump/roughness contrast
    mapCtx.fillStyle = "#1b2030";
    mapCtx.fillRect(0, 0, 512, 512);

    roughCtx.fillStyle = "#aeaeae";
    roughCtx.fillRect(0, 0, 512, 512);

    bumpCtx.fillStyle = "#a8a8a8";
    bumpCtx.fillRect(0, 0, 512, 512);

    const rand = createSeededRandom(5512);

    for (let x = 0; x < 512; x += 128) {
      const grad = mapCtx.createLinearGradient(x, 0, x + 128, 0);
      grad.addColorStop(0, "#161a28");
      grad.addColorStop(0.5, "#1f2538");
      grad.addColorStop(1, "#161a28");
      mapCtx.fillStyle = grad;
      mapCtx.fillRect(x + 3, 0, 122, 512);

      for (let i = 0; i < 85; i++) {
        const gx = x + 6 + rand() * 116;
        const gy = rand() * 480;
        const gh = 18 + rand() * 44;
        mapCtx.fillStyle =
          rand() > 0.5
            ? "rgba(255, 255, 255, 0.02)"
            : "rgba(6, 10, 18, 0.09)";
        mapCtx.fillRect(gx, gy, 1.5, gh);

        bumpCtx.fillStyle = rand() > 0.5 ? "#c4c4c4" : "#888888";
        bumpCtx.fillRect(gx, gy, 1.5, gh);
      }

      // Horizontal architectural reveal groove
      mapCtx.fillStyle = "#0e121d";
      mapCtx.fillRect(x, 254, 128, 6);
      roughCtx.fillStyle = "#dedede";
      roughCtx.fillRect(x, 254, 128, 6);
      bumpCtx.fillStyle = "#262626";
      bumpCtx.fillRect(x, 254, 128, 6);
    }

    mapCtx.fillStyle = "#0e121d";
    bumpCtx.fillStyle = "#202020";
    for (let x = 0; x <= 512; x += 128) {
      mapCtx.fillRect(x - 2.5, 0, 5, 512);
      bumpCtx.fillRect(x - 2.5, 0, 5, 512);
    }
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 2);
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 2);
  roughnessMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 2);
  bumpMap.needsUpdate = true;

  return { map, roughnessMap, bumpMap };
}

function createSoftHazeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "rgba(216, 236, 255, 0.92)");
    grad.addColorStop(0.4, "rgba(180, 215, 255, 0.35)");
    grad.addColorStop(1, "rgba(180, 215, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createRadialLightPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.94)");
    grad.addColorStop(0.45, "rgba(255, 255, 255, 0.35)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

const PARTICLE_COUNT_BY_QUALITY: Record<VisualQuality, number> = {
  low: 25,
  medium: 80,
  high: 160,
};

const CEILING_FIXTURE_Z = [2.4, -0.8, -4.2] as const;
const COFFER_BEAM_Z = [4.1, 0.8, -2.5, -5.8] as const;
const PILASTER_Z = [4.0, 1.15, -1.55, -4.35] as const;
const SCONCE_Z = [1.15, -1.55] as const;
const SIDE_CABINET_Z = [2.5, -0.2, -2.9] as const;
const VENT_Z = [3.9, -4.35] as const;
const GUIDE_LED_Z = Array.from({ length: 10 }, (_, idx) => 4.4 - idx * 1.1);

export function CorridorEnvironment({
  visualQuality,
  reducedMotion,
  tickerHandle,
}: CorridorEnvironmentProps) {
  const dustPointsRef = useRef<THREE.Points>(null);
  const guideLedMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const junctionLedRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const ribLedRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);

  const textures = useMemo(() => {
    const floor = createFloorTextures();
    const wall = createWallPanelTextures();
    const posters = createPosterTextures();
    return {
      floorMap: floor.map,
      floorRough: floor.roughnessMap,
      floorBump: floor.bumpMap,
      ceilingMap: createCeilingAcousticTexture(),
      wallMap: wall.map,
      wallRough: wall.roughnessMap,
      wallBump: wall.bumpMap,
      haze: createSoftHazeTexture(),
      lightPool: createRadialLightPoolTexture(),
      posters,
    };
  }, []);

  useEffect(() => {
    return () => {
      textures.floorMap.dispose();
      textures.floorRough.dispose();
      textures.floorBump.dispose();
      textures.ceilingMap.dispose();
      textures.wallMap.dispose();
      textures.wallRough.dispose();
      textures.wallBump.dispose();
      textures.haze.dispose();
      textures.lightPool.dispose();
      textures.posters.dispose();
    };
  }, [textures]);

  const particleCount = PARTICLE_COUNT_BY_QUALITY[visualQuality];
  const { dustGeometry, dustSeeds } = useMemo(() => {
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const seeds = new Float32Array(particleCount);
    const rand = createSeededRandom(90914 + particleCount);

    const ice = new THREE.Color("#dbeafe");
    const cyan = new THREE.Color("#67e8f9");
    const rose = new THREE.Color("#f9a8d4");

    for (let i = 0; i < particleCount; i++) {
      const px = (rand() - 0.5) * 5.8;
      positions[i * 3] = px;
      positions[i * 3 + 1] = 0.35 + rand() * 3.7;
      positions[i * 3 + 2] = -7.2 + rand() * 12.6;
      seeds[i] = rand() * Math.PI * 2;

      // Tint softly cool-white/cyan on left, rose on right
      const col =
        px < -0.6
          ? rand() > 0.35
            ? cyan
            : ice
          : px > 0.6
            ? rand() > 0.35
              ? rose
              : ice
            : ice;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return { dustGeometry: geometry, dustSeeds: seeds };
  }, [particleCount]);

  useEffect(() => {
    return () => {
      dustGeometry.dispose();
    };
  }, [dustGeometry]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (!reducedMotion && dustPointsRef.current) {
      const attr = dustPointsRef.current.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + delta * 0.085;
        if (y > 4.15) y = 0.25;
        const x = attr.getX(i) + Math.sin(t * 0.7 + dustSeeds[i]) * delta * 0.04;
        attr.setY(i, y);
        attr.setX(i, x);
      }
      attr.needsUpdate = true;
    }

    // Slow cinema-aisle wave pulse along recessed floor-guide LEDs
    for (let i = 0; i < GUIDE_LED_Z.length; i++) {
      const mat = guideLedMatRefs.current[i];
      if (!mat) continue;
      mat.opacity = reducedMotion
        ? 0.48
        : 0.28 + 0.52 * (0.5 + 0.5 * Math.sin(t * 1.8 - i * 0.55));
    }

    // Slow blinking junction box status LEDs
    for (let i = 0; i < junctionLedRefs.current.length; i++) {
      const mat = junctionLedRefs.current[i];
      if (!mat) continue;
      mat.opacity = reducedMotion
        ? 0.8
        : Math.sin(t * 2.2 + i * 1.3) > -0.2
          ? 0.95
          : 0.22;
    }

    // Slow blinking ceiling rib status LEDs
    for (let i = 0; i < ribLedRefs.current.length; i++) {
      const mat = ribLedRefs.current[i];
      if (!mat) continue;
      mat.opacity = reducedMotion
        ? 0.7
        : Math.sin(t * 1.4 + i * 1.7) > 0.1
          ? 0.95
          : 0.2;
    }
  });

  const roomWidth = CORRIDOR_BOUNDS.roomHalfWidth * 2; // 7.6
  const roomDepth = CORRIDOR_BOUNDS.roomMaxZ - CORRIDOR_BOUNDS.roomMinZ; // 15.5
  const centerZ = (CORRIDOR_BOUNDS.roomMaxZ + CORRIDOR_BOUNDS.roomMinZ) / 2; // -0.95
  const height = CORRIDOR_BOUNDS.roomHeight; // 4.4

  return (
    <group>
      {/* ==================== TACTILE FLOOR WITH BUMP + ROUGHNESS MAPS ==================== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, centerZ]}>
        <planeGeometry args={[roomWidth, roomDepth]} />
        {visualQuality === "low" ? (
          <meshStandardMaterial
            map={textures.floorMap}
            roughnessMap={textures.floorRough}
            bumpMap={textures.floorBump}
            bumpScale={0.018}
            color="#2b314a"
            roughness={0.42}
            metalness={0.38}
          />
        ) : (
          <MeshReflectorMaterial
            map={textures.floorMap}
            roughnessMap={textures.floorRough}
            bumpMap={textures.floorBump}
            bumpScale={0.018}
            blur={[300, 120]}
            resolution={visualQuality === "high" ? 512 : 256}
            mixBlur={2.1}
            mixStrength={1.15}
            roughness={0.42}
            depthScale={0.35}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#2b314a"
            metalness={0.38}
            mirror={0.58}
          />
        )}
      </mesh>

      {/* Low-Profile Brushed-Aluminum Walkway Runner Rails + Cinema-Aisle LEDs */}
      {[-1.75, 1.75].map((rx) => (
        <mesh key={rx} position={[rx, 0.0075, -0.6]}>
          <boxGeometry args={[0.075, 0.015, 11.4]} />
          <meshStandardMaterial color="#333b54" roughness={0.42} metalness={0.78} />
        </mesh>
      ))}
      {GUIDE_LED_Z.map((gz, idx) => (
        <group key={gz}>
          <mesh position={[-1.75, 0.016, gz]}>
            <boxGeometry args={[0.022, 0.005, 0.09]} />
            <meshBasicMaterial
              ref={(el) => {
                guideLedMatRefs.current[idx] = el;
              }}
              color="#67e8f9"
              transparent
              opacity={0.45}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[1.75, 0.016, gz]}>
            <boxGeometry args={[0.022, 0.005, 0.09]} />
            <meshBasicMaterial
              color="#a78bfa"
              transparent
              opacity={0.42}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* ==================== MOODY TACTILE 3D SIDE WALLS (#1b2030 + BUMP) ==================== */}
      <mesh
        position={[-CORRIDOR_BOUNDS.roomHalfWidth, height / 2, centerZ]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomDepth, height]} />
        <meshStandardMaterial
          map={textures.wallMap}
          roughnessMap={textures.wallRough}
          bumpMap={textures.wallBump}
          bumpScale={0.045}
          roughness={0.68}
          metalness={0.32}
        />
      </mesh>
      <mesh
        position={[CORRIDOR_BOUNDS.roomHalfWidth, height / 2, centerZ]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomDepth, height]} />
        <meshStandardMaterial
          map={textures.wallMap}
          roughnessMap={textures.wallRough}
          bumpMap={textures.wallBump}
          bumpScale={0.045}
          roughness={0.68}
          metalness={0.32}
        />
      </mesh>

      {/* Entrance Rear Wall (Z = +6.8) */}
      <mesh position={[0, height / 2, CORRIDOR_BOUNDS.roomMaxZ]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[roomWidth, height]} />
        <meshStandardMaterial
          map={textures.wallMap}
          roughnessMap={textures.wallRough}
          bumpMap={textures.wallBump}
          bumpScale={0.04}
          roughness={0.68}
          metalness={0.3}
        />
      </mesh>

      {/* Floor Baseboard Skirting & Exposed Dark-Steel Conduit Pipes */}
      <mesh position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.035, 0.09, centerZ]}>
        <boxGeometry args={[0.07, 0.18, roomDepth]} />
        <meshStandardMaterial color="#272e45" roughness={0.45} metalness={0.65} />
      </mesh>
      <mesh position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.035, 0.09, centerZ]}>
        <boxGeometry args={[0.07, 0.18, roomDepth]} />
        <meshStandardMaterial color="#272e45" roughness={0.45} metalness={0.65} />
      </mesh>

      {/* Upper (Y = 3.65) & Lower (Y = 0.25) Horizontal Exposed Conduit Pipes */}
      {[-1, 1].map((side) => {
        const px = side * (CORRIDOR_BOUNDS.roomHalfWidth - 0.08);
        return (
          <group key={side}>
            <mesh position={[px, 3.65, centerZ]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.026, 0.026, roomDepth - 0.4, 12]} />
              <meshStandardMaterial color="#2f374f" roughness={0.38} metalness={0.78} />
            </mesh>
            <mesh position={[px, 0.25, centerZ]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, roomDepth - 0.4, 12]} />
              <meshStandardMaterial color="#2f374f" roughness={0.38} metalness={0.78} />
            </mesh>
          </group>
        );
      })}

      {/* Recessed Dark Louvered Air-Vent Grilles */}
      {VENT_Z.map((vz) =>
        [-1, 1].map((side) => (
          <group
            key={`${vz}-${side}`}
            position={[side * (CORRIDOR_BOUNDS.roomHalfWidth - 0.03), 0.72, vz]}
            rotation={[0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            <mesh>
              <boxGeometry args={[0.72, 0.44, 0.04]} />
              <meshStandardMaterial color="#181c2b" roughness={0.5} metalness={0.65} />
            </mesh>
            {[-0.14, -0.07, 0, 0.07, 0.14].map((ly) => (
              <mesh key={ly} position={[0, ly, 0.015]} rotation={[0.35, 0, 0]}>
                <boxGeometry args={[0.64, 0.024, 0.025]} />
                <meshStandardMaterial color="#0e111b" roughness={0.55} metalness={0.55} />
              </mesh>
            ))}
          </group>
        ))
      )}

      {/* Power Junction Boxes + Blinking Status LEDs + Floor Power Cables for Side Cabinets */}
      {SIDE_CABINET_Z.map((cz, idx) =>
        [-1, 1].map((side) => {
          const ledIdx = idx * 2 + (side > 0 ? 1 : 0);
          const wallX = side * (CORRIDOR_BOUNDS.roomHalfWidth - 0.05);
          const cabRearX = side * 3.5;
          return (
            <group key={`${cz}-${side}`}>
              {/* Wall-mounted junction box */}
              <mesh position={[wallX, 0.42, cz + 0.42]}>
                <boxGeometry args={[0.08, 0.22, 0.18]} />
                <meshStandardMaterial color="#262c42" roughness={0.45} metalness={0.65} />
              </mesh>
              <mesh position={[wallX - side * 0.042, 0.46, cz + 0.42]}>
                <boxGeometry args={[0.01, 0.022, 0.022]} />
                <meshBasicMaterial
                  ref={(el) => {
                    junctionLedRefs.current[ledIdx] = el;
                  }}
                  color={ledIdx % 3 === 0 ? "#22c55e" : ledIdx % 3 === 1 ? "#38bdf8" : "#f59e0b"}
                  transparent
                  opacity={0.9}
                  toneMapped={false}
                />
              </mesh>
              {/* Sleek floor-level power cable routing from cabinet rear to wall */}
              <mesh position={[(wallX + cabRearX) / 2, 0.014, cz + 0.36]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.014, 0.014, 0.42, 8]} />
                <meshStandardMaterial color="#0d1018" roughness={0.6} metalness={0.3} />
              </mesh>
            </group>
          );
        })
      )}

      {/* Power Junction Boxes + Floor Cables for Back Cabinets */}
      {[-2.45, 2.45].map((bx, idx) => (
        <group key={bx}>
          <mesh position={[bx + (idx === 0 ? -0.42 : 0.42), 0.42, -8.58]}>
            <boxGeometry args={[0.18, 0.22, 0.08]} />
            <meshStandardMaterial color="#262c42" roughness={0.45} metalness={0.65} />
          </mesh>
          <mesh position={[bx + (idx === 0 ? -0.42 : 0.42), 0.46, -8.535]}>
            <boxGeometry args={[0.022, 0.022, 0.01]} />
            <meshBasicMaterial
              ref={(el) => {
                junctionLedRefs.current[6 + idx] = el;
              }}
              color={idx === 0 ? "#22c55e" : "#38bdf8"}
              transparent
              opacity={0.9}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[bx, 0.014, -8.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.85, 8]} />
            <meshStandardMaterial color="#0d1018" roughness={0.6} metalness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Gunmetal Vertical Structural Pilasters + Subtle Metallic Trim Strips */}
      {PILASTER_Z.map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.08, height / 2, 0]}>
            <boxGeometry args={[0.16, height, 0.24]} />
            <meshStandardMaterial color="#23293d" roughness={0.5} metalness={0.55} />
          </mesh>
          <mesh position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.165, height / 2, 0]}>
            <boxGeometry args={[0.015, height - 0.3, 0.04]} />
            <meshStandardMaterial color="#475575" roughness={0.45} metalness={0.65} />
          </mesh>

          <mesh position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.08, height / 2, 0]}>
            <boxGeometry args={[0.16, height, 0.24]} />
            <meshStandardMaterial color="#23293d" roughness={0.5} metalness={0.55} />
          </mesh>
          <mesh position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.165, height / 2, 0]}>
            <boxGeometry args={[0.015, height - 0.3, 0.04]} />
            <meshStandardMaterial color="#475575" roughness={0.45} metalness={0.65} />
          </mesh>
        </group>
      ))}

      {/* 4 Backlit Framed Arcade Wall Posters / Lightboxes (Z = +1.15 & -1.55) */}
      {[
        { x: -3.73, z: 1.15, rotY: Math.PI / 2, tex: textures.posters.highScore },
        { x: -3.73, z: -1.55, rotY: Math.PI / 2, tex: textures.posters.sector01 },
        { x: 3.73, z: 1.15, rotY: -Math.PI / 2, tex: textures.posters.insertCoin },
        { x: 3.73, z: -1.55, rotY: -Math.PI / 2, tex: textures.posters.era1986 },
      ].map((poster) => (
        <group
          key={`${poster.x}-${poster.z}`}
          position={[poster.x, 2.58, poster.z]}
          rotation={[0, poster.rotY, 0]}
        >
          <mesh>
            <boxGeometry args={[0.74, 0.92, 0.045]} />
            <meshStandardMaterial color="#1d2336" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.025]}>
            <planeGeometry args={[0.66, 0.84]} />
            <meshBasicMaterial map={poster.tex} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* 2 Slim Live-Animated LED Ticker / Telemetry Strips on Upper Left & Right Walls */}
      <group position={[-3.72, 3.38, -0.7]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[6.8, 0.22, 0.035]} />
          <meshStandardMaterial color="#181d2e" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[6.65, 0.18]} />
          <meshBasicMaterial map={tickerHandle.texture} toneMapped={false} />
        </mesh>
      </group>
      <group position={[3.72, 3.38, -0.7]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[6.8, 0.22, 0.035]} />
          <meshStandardMaterial color="#181d2e" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[6.65, 0.18]} />
          <meshBasicMaterial map={tickerHandle.texture} toneMapped={false} />
        </mesh>
      </group>

      {/* Wall-Mounted Architectural LED Sconces Below Poster Bays */}
      {SCONCE_Z.map((z) => (
        <group key={z}>
          <group position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.18, 1.56, z]}>
            <mesh>
              <boxGeometry args={[0.07, 0.36, 0.11]} />
              <meshStandardMaterial color="#2f3752" roughness={0.4} metalness={0.72} />
            </mesh>
            <mesh position={[0.038, 0, 0]}>
              <boxGeometry args={[0.014, 0.28, 0.06]} />
              <meshBasicMaterial color="#b8dcff" toneMapped={false} />
            </mesh>
            <mesh position={[-0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[1.4, 1.8]} />
              <meshBasicMaterial
                map={textures.lightPool}
                color="#7dd3fc"
                transparent
                opacity={0.2}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>

          <group position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.18, 1.56, z]}>
            <mesh>
              <boxGeometry args={[0.07, 0.36, 0.11]} />
              <meshStandardMaterial color="#2f3752" roughness={0.4} metalness={0.72} />
            </mesh>
            <mesh position={[-0.038, 0, 0]}>
              <boxGeometry args={[0.014, 0.28, 0.06]} />
              <meshBasicMaterial color="#fbcfe8" toneMapped={false} />
            </mesh>
            <mesh position={[0.01, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[1.4, 1.8]} />
              <meshBasicMaterial
                map={textures.lightPool}
                color="#f472b6"
                transparent
                opacity={0.2}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>
      ))}

      {/* ==================== ARCHITECTURAL COFFERED CEILING + CONDUIT + HAZE ==================== */}
      <mesh position={[0, height, centerZ]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[roomWidth, roomDepth]} />
        <meshStandardMaterial
          map={textures.ceilingMap}
          color="#22283d"
          roughness={0.78}
          metalness={0.25}
        />
      </mesh>

      {/* Coffer Beams + Blinking Aviation/System Status LEDs */}
      {COFFER_BEAM_Z.map((z, idx) => (
        <group key={z} position={[0, height - 0.09, z]}>
          <mesh>
            <boxGeometry args={[roomWidth - 0.1, 0.18, 0.24]} />
            <meshStandardMaterial color="#1a2030" roughness={0.58} metalness={0.42} />
          </mesh>
          <mesh position={[-2.4, -0.095, 0]}>
            <boxGeometry args={[0.04, 0.01, 0.04]} />
            <meshBasicMaterial
              ref={(el) => {
                ribLedRefs.current[idx * 2] = el;
              }}
              color="#38bdf8"
              transparent
              opacity={0.85}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[2.4, -0.095, 0]}>
            <boxGeometry args={[0.04, 0.01, 0.04]} />
            <meshBasicMaterial
              ref={(el) => {
                ribLedRefs.current[idx * 2 + 1] = el;
              }}
              color="#f472b6"
              transparent
              opacity={0.85}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Longitudinal Gunmetal Side Coffer Rails + Overhead Cylindrical Conduit Pipes */}
      <mesh position={[-1.55, height - 0.08, centerZ]}>
        <boxGeometry args={[0.16, 0.16, roomDepth]} />
        <meshStandardMaterial color="#1a2030" roughness={0.58} metalness={0.42} />
      </mesh>
      <mesh position={[1.55, height - 0.08, centerZ]}>
        <boxGeometry args={[0.16, 0.16, roomDepth]} />
        <meshStandardMaterial color="#1a2030" roughness={0.58} metalness={0.42} />
      </mesh>
      {[-1.15, 1.15].map((cx) => (
        <mesh key={cx} position={[cx, height - 0.07, centerZ]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.028, 0.028, roomDepth - 0.4, 12]} />
          <meshStandardMaterial color="#343d59" roughness={0.4} metalness={0.75} />
        </mesh>
      ))}

      {/* Recessed Ceiling Vent Slats in Rear & Front Bays */}
      {[-2.5, 0.8].map((vz) => (
        <group key={vz} position={[0, height - 0.03, vz]}>
          {[-0.25, 0, 0.25].map((sx) => (
            <mesh key={sx} position={[sx, 0, 0]}>
              <boxGeometry args={[0.14, 0.02, 0.75]} />
              <meshStandardMaterial color="#0f131f" roughness={0.6} metalness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Slim Architectural Perimeter Cove Strips */}
      <mesh position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.06, height - 0.06, centerZ]}>
        <boxGeometry args={[0.04, 0.025, roomDepth - 0.5]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.72}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.06, height - 0.06, centerZ]}>
        <boxGeometry args={[0.04, 0.025, roomDepth - 0.5]} />
        <meshBasicMaterial
          color="#e879f9"
          transparent
          opacity={0.72}
          toneMapped={false}
        />
      </mesh>

      {/* 3 Physical Ceiling Light Fixtures + Soft Tapered Volumetric Light Haze */}
      {CEILING_FIXTURE_Z.map((z) => (
        <group key={z} position={[0, height - 0.13, z]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[2.35, 0.1, 0.36]} />
            <meshStandardMaterial color="#252c40" roughness={0.42} metalness={0.68} />
          </mesh>
          {[-0.95, 0, 0.95].map((bx) => (
            <mesh key={bx} position={[bx, 0.08, 0]}>
              <boxGeometry args={[0.08, 0.09, 0.42]} />
              <meshStandardMaterial color="#38415c" roughness={0.38} metalness={0.74} />
            </mesh>
          ))}
          <mesh position={[0, -0.012, 0]}>
            <boxGeometry args={[2.22, 0.014, 0.25]} />
            <meshBasicMaterial
              color="#7dd3fc"
              transparent
              opacity={0.58}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, -0.022, 0]}>
            <boxGeometry args={[2.14, 0.016, 0.19]} />
            <meshBasicMaterial color="#dce8ff" toneMapped={false} />
          </mesh>

          {/* Tapered Volumetric Light-Beam Cone + Cross-Plane Haze (opacity: 0.045) */}
          <mesh position={[0, -1.05, 0]}>
            <cylinderGeometry args={[1.1, 1.85, 2.0, 24, 1, true]} />
            <meshBasicMaterial
              map={textures.haze}
              transparent
              opacity={0.045}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Subtle Suspended Hall Sign Near Rear Arch (Y = 3.65, Z = -6.2 — never blocks Moon) */}
      <group position={[0, 3.65, -6.2]}>
        <mesh position={[-1.4, 0.38, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.76, 8]} />
          <meshStandardMaterial color="#38415c" roughness={0.35} metalness={0.8} />
        </mesh>
        <mesh position={[1.4, 0.38, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.76, 8]} />
          <meshStandardMaterial color="#38415c" roughness={0.35} metalness={0.8} />
        </mesh>
        <mesh>
          <boxGeometry args={[3.15, 0.34, 0.05]} />
          <meshStandardMaterial color="#1a2033" roughness={0.42} metalness={0.72} />
        </mesh>
        <mesh position={[0, 0, 0.028]}>
          <planeGeometry args={[3.04, 0.27]} />
          <meshBasicMaterial map={textures.posters.hallSign} toneMapped={false} />
        </mesh>
      </group>

      {/* Drifting Illuminated Dust Motes */}
      <points ref={dustPointsRef} geometry={dustGeometry}>
        <pointsMaterial
          map={textures.lightPool}
          size={0.032}
          vertexColors
          transparent
          opacity={0.38}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
          toneMapped={false}
        />
      </points>
    </group>
  );
}
