"use client";

import { useEffect, useMemo, useRef } from "react";
import { MeshReflectorMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { VisualQuality } from "@/store/settingsStore";
import { CORRIDOR_BOUNDS } from "@/three/layout/corridorLayout";

interface CorridorEnvironmentProps {
  visualQuality: VisualQuality;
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

function createFloorTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = 512;
  mapCanvas.height = 512;
  const mapCtx = mapCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const roughCtx = roughCanvas.getContext("2d");

  if (mapCtx && roughCtx) {
    // Mid-dark slate floor tiles (#22273c) with crisp grout seams (#111422)
    mapCtx.fillStyle = "#111422";
    mapCtx.fillRect(0, 0, 512, 512);

    roughCtx.fillStyle = "#d0d0d0";
    roughCtx.fillRect(0, 0, 512, 512);

    const rand = createSeededRandom(7701);
    const tiles: Array<[number, number]> = [
      [0, 0],
      [256, 0],
      [0, 256],
      [256, 256],
    ];

    for (const [tx, ty] of tiles) {
      const grad = mapCtx.createLinearGradient(tx, ty, tx + 256, ty + 256);
      grad.addColorStop(0, "#272d45");
      grad.addColorStop(1, "#1e2337");
      mapCtx.fillStyle = grad;
      mapCtx.fillRect(tx + 4, ty + 4, 248, 248);

      // Subtle tile bevel & surface variation
      mapCtx.strokeStyle = "rgba(130, 150, 205, 0.08)";
      mapCtx.lineWidth = 2;
      mapCtx.strokeRect(tx + 6, ty + 6, 244, 244);

      for (let i = 0; i < 65; i++) {
        const sx = tx + 8 + rand() * 238;
        const sy = ty + 8 + rand() * 238;
        const sw = 2 + rand() * 8;
        mapCtx.fillStyle =
          rand() > 0.5
            ? "rgba(255, 255, 255, 0.025)"
            : "rgba(10, 14, 28, 0.08)";
        mapCtx.fillRect(sx, sy, sw, sw);
      }

      const rGrad = roughCtx.createRadialGradient(
        tx + 128,
        ty + 128,
        20,
        tx + 128,
        ty + 128,
        165
      );
      rGrad.addColorStop(0, "#5e5e5e");
      rGrad.addColorStop(1, "#8c8c8c");
      roughCtx.fillStyle = rGrad;
      roughCtx.fillRect(tx + 4, ty + 4, 248, 248);
    }

    mapCtx.strokeStyle = "#111422";
    mapCtx.lineWidth = 5;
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

  return { map, roughnessMap };
}

function createCeilingAcousticTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Mid-dark slate ceiling panels (#262c42) with darker coffer seams
    ctx.fillStyle = "#1c2133";
    ctx.fillRect(0, 0, 512, 512);

    const rand = createSeededRandom(3105);
    for (let x = 0; x < 512; x += 128) {
      for (let y = 0; y < 512; y += 128) {
        ctx.fillStyle = "#262c42";
        ctx.fillRect(x + 4, y + 4, 120, 120);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 6, y + 6, 116, 116);

        for (let i = 0; i < 45; i++) {
          ctx.fillStyle =
            rand() > 0.5
              ? "rgba(255,255,255,0.02)"
              : "rgba(12,16,28,0.09)";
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
} {
  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = 512;
  mapCanvas.height = 512;
  const mapCtx = mapCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const roughCtx = roughCanvas.getContext("2d");

  if (mapCtx && roughCtx) {
    // Mid-dark slate architectural panels (#2c334a) with crisp darker grooves (#171b29)
    mapCtx.fillStyle = "#2c334a";
    mapCtx.fillRect(0, 0, 512, 512);

    roughCtx.fillStyle = "#949494";
    roughCtx.fillRect(0, 0, 512, 512);

    const rand = createSeededRandom(5512);

    for (let x = 0; x < 512; x += 128) {
      const grad = mapCtx.createLinearGradient(x, 0, x + 128, 0);
      grad.addColorStop(0, "#242a3e");
      grad.addColorStop(0.5, "#303852");
      grad.addColorStop(1, "#242a3e");
      mapCtx.fillStyle = grad;
      mapCtx.fillRect(x + 3, 0, 122, 512);

      for (let i = 0; i < 75; i++) {
        const gx = x + 6 + rand() * 116;
        const gy = rand() * 480;
        const gh = 18 + rand() * 44;
        mapCtx.fillStyle =
          rand() > 0.5
            ? "rgba(255, 255, 255, 0.025)"
            : "rgba(10, 14, 26, 0.07)";
        mapCtx.fillRect(gx, gy, 1.5, gh);
      }

      // Horizontal architectural reveal groove
      mapCtx.fillStyle = "#171b29";
      mapCtx.fillRect(x, 254, 128, 5);
      roughCtx.fillStyle = "#cfcfcf";
      roughCtx.fillRect(x, 254, 128, 5);
    }

    // Crisp darker vertical panel grooves
    mapCtx.fillStyle = "#171b29";
    for (let x = 0; x <= 512; x += 128) {
      mapCtx.fillRect(x - 2, 0, 4, 512);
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

  return { map, roughnessMap };
}

function createSoftHazeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "rgba(216, 236, 255, 0.85)");
    grad.addColorStop(0.35, "rgba(180, 215, 255, 0.3)");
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
    grad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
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
  low: 30,
  medium: 75,
  high: 150,
};

const CEILING_FIXTURE_Z = [2.4, -0.8, -4.2] as const;
const COFFER_BEAM_Z = [4.1, 0.8, -2.5, -5.8] as const;
const PILASTER_Z = [4.0, 1.15, -1.55, -4.35] as const;
const SCONCE_Z = [1.15, -1.55] as const;

export function CorridorEnvironment({
  visualQuality,
  reducedMotion,
}: CorridorEnvironmentProps) {
  const dustPointsRef = useRef<THREE.Points>(null);

  const textures = useMemo(() => {
    const floor = createFloorTextures();
    const wall = createWallPanelTextures();
    return {
      floorMap: floor.map,
      floorRough: floor.roughnessMap,
      ceilingMap: createCeilingAcousticTexture(),
      wallMap: wall.map,
      wallRough: wall.roughnessMap,
      haze: createSoftHazeTexture(),
      lightPool: createRadialLightPoolTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((tex) => tex.dispose());
    };
  }, [textures]);

  const particleCount = PARTICLE_COUNT_BY_QUALITY[visualQuality];
  const dustGeometry = useMemo(() => {
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const rand = createSeededRandom(90914 + particleCount);

    const ice = new THREE.Color("#b8d8ff");
    const cyan = new THREE.Color("#5ec8f5");
    const slate = new THREE.Color("#94a3b8");

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (rand() - 0.5) * 6.0;
      positions[i * 3 + 1] = 0.35 + rand() * 3.7;
      positions[i * 3 + 2] = -7.2 + rand() * 12.6;

      const pick = rand();
      const col = pick < 0.5 ? ice : pick < 0.8 ? cyan : slate;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geometry;
  }, [particleCount]);

  useEffect(() => {
    return () => {
      dustGeometry.dispose();
    };
  }, [dustGeometry]);

  useFrame((_state, delta) => {
    if (reducedMotion || !dustPointsRef.current) return;
    const attr = dustPointsRef.current.geometry.getAttribute(
      "position"
    ) as THREE.BufferAttribute;
    for (let i = 0; i < attr.count; i++) {
      let y = attr.getY(i) + delta * 0.08;
      if (y > 4.15) y = 0.25;
      attr.setY(i, y);
    }
    attr.needsUpdate = true;
  });

  const roomWidth = CORRIDOR_BOUNDS.roomHalfWidth * 2; // 7.6
  const roomDepth = CORRIDOR_BOUNDS.roomMaxZ - CORRIDOR_BOUNDS.roomMinZ; // 15.5
  const centerZ = (CORRIDOR_BOUNDS.roomMaxZ + CORRIDOR_BOUNDS.roomMinZ) / 2; // -0.95
  const height = CORRIDOR_BOUNDS.roomHeight; // 4.4

  return (
    <group>
      {/* ==================== LIFTED SLATE FLOOR TILES & REFLECTIONS ==================== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, centerZ]}>
        <planeGeometry args={[roomWidth, roomDepth]} />
        {visualQuality === "low" ? (
          <meshStandardMaterial
            map={textures.floorMap}
            roughnessMap={textures.floorRough}
            color="#323956"
            roughness={0.36}
            metalness={0.42}
          />
        ) : (
          <MeshReflectorMaterial
            map={textures.floorMap}
            roughnessMap={textures.floorRough}
            blur={[300, 120]}
            resolution={visualQuality === "high" ? 512 : 256}
            mixBlur={2.0}
            mixStrength={1.2}
            roughness={0.36}
            depthScale={0.35}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#323956"
            metalness={0.42}
            mirror={0.62}
          />
        )}
      </mesh>

      {/* ==================== ARCHITECTURAL SIDE WALLS (MID-DARK SLATE #2c334a) ==================== */}
      <mesh
        position={[-CORRIDOR_BOUNDS.roomHalfWidth, height / 2, centerZ]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomDepth, height]} />
        <meshStandardMaterial
          map={textures.wallMap}
          roughnessMap={textures.wallRough}
          roughness={0.58}
          metalness={0.35}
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
          roughness={0.58}
          metalness={0.35}
        />
      </mesh>

      {/* Entrance Rear Wall (Z = +6.8) */}
      <mesh position={[0, height / 2, CORRIDOR_BOUNDS.roomMaxZ]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[roomWidth, height]} />
        <meshStandardMaterial
          map={textures.wallMap}
          roughnessMap={textures.wallRough}
          roughness={0.62}
          metalness={0.32}
        />
      </mesh>

      {/* Metallic Floor Baseboard / Skirting Trim */}
      <mesh position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.035, 0.09, centerZ]}>
        <boxGeometry args={[0.07, 0.18, roomDepth]} />
        <meshStandardMaterial color="#38415c" roughness={0.42} metalness={0.62} />
      </mesh>
      <mesh position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.035, 0.09, centerZ]}>
        <boxGeometry args={[0.07, 0.18, roomDepth]} />
        <meshStandardMaterial color="#38415c" roughness={0.42} metalness={0.62} />
      </mesh>

      {/* Gunmetal Vertical Structural Pilasters + Subtle Metallic Trim Strips (#475575) */}
      {PILASTER_Z.map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.08, height / 2, 0]}>
            <boxGeometry args={[0.16, height, 0.24]} />
            <meshStandardMaterial color="#272e45" roughness={0.5} metalness={0.52} />
          </mesh>
          <mesh position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.165, height / 2, 0]}>
            <boxGeometry args={[0.015, height - 0.3, 0.04]} />
            <meshStandardMaterial color="#475575" roughness={0.45} metalness={0.65} />
          </mesh>

          <mesh position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.08, height / 2, 0]}>
            <boxGeometry args={[0.16, height, 0.24]} />
            <meshStandardMaterial color="#272e45" roughness={0.5} metalness={0.52} />
          </mesh>
          <mesh position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.165, height / 2, 0]}>
            <boxGeometry args={[0.015, height - 0.3, 0.04]} />
            <meshStandardMaterial color="#475575" roughness={0.45} metalness={0.65} />
          </mesh>
        </group>
      ))}

      {/* Wall-Mounted Architectural LED Sconces Between Cabinets */}
      {SCONCE_Z.map((z) => (
        <group key={z}>
          {/* Left Wall Sconce */}
          <group position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.18, 2.3, z]}>
            <mesh>
              <boxGeometry args={[0.07, 0.42, 0.12]} />
              <meshStandardMaterial color="#38415c" roughness={0.4} metalness={0.72} />
            </mesh>
            <mesh position={[0.038, 0, 0]}>
              <boxGeometry args={[0.016, 0.34, 0.065]} />
              <meshBasicMaterial color="#b8dcff" toneMapped={false} />
            </mesh>
            <mesh position={[-0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[1.65, 2.2]} />
              <meshBasicMaterial
                map={textures.lightPool}
                color="#7dd3fc"
                transparent
                opacity={0.28}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Right Wall Sconce */}
          <group position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.18, 2.3, z]}>
            <mesh>
              <boxGeometry args={[0.07, 0.42, 0.12]} />
              <meshStandardMaterial color="#38415c" roughness={0.4} metalness={0.72} />
            </mesh>
            <mesh position={[-0.038, 0, 0]}>
              <boxGeometry args={[0.016, 0.34, 0.065]} />
              <meshBasicMaterial color="#fbcfe8" toneMapped={false} />
            </mesh>
            <mesh position={[0.01, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[1.65, 2.2]} />
              <meshBasicMaterial
                map={textures.lightPool}
                color="#f472b6"
                transparent
                opacity={0.28}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>
      ))}

      {/* ==================== ARCHITECTURAL COFFERED CEILING (Y = 4.4) ==================== */}
      <mesh position={[0, height, centerZ]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[roomWidth, roomDepth]} />
        <meshStandardMaterial
          map={textures.ceilingMap}
          color="#262c42"
          roughness={0.78}
          metalness={0.25}
        />
      </mesh>

      {/* Distinct Gunmetal Coffer Beams (#1c2133) Framing Ceiling Bays */}
      {COFFER_BEAM_Z.map((z) => (
        <mesh key={z} position={[0, height - 0.09, z]}>
          <boxGeometry args={[roomWidth - 0.1, 0.18, 0.24]} />
          <meshStandardMaterial color="#1c2133" roughness={0.58} metalness={0.42} />
        </mesh>
      ))}
      {/* Longitudinal Gunmetal Side Coffer Rails */}
      <mesh position={[-1.55, height - 0.08, centerZ]}>
        <boxGeometry args={[0.16, 0.16, roomDepth]} />
        <meshStandardMaterial color="#1c2133" roughness={0.58} metalness={0.42} />
      </mesh>
      <mesh position={[1.55, height - 0.08, centerZ]}>
        <boxGeometry args={[0.16, 0.16, roomDepth]} />
        <meshStandardMaterial color="#1c2133" roughness={0.58} metalness={0.42} />
      </mesh>

      {/* Slim Architectural Perimeter Cove Strips */}
      <mesh position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.06, height - 0.06, centerZ]}>
        <boxGeometry args={[0.04, 0.025, roomDepth - 0.5]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.78}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.06, height - 0.06, centerZ]}>
        <boxGeometry args={[0.04, 0.025, roomDepth - 0.5]} />
        <meshBasicMaterial
          color="#e879f9"
          transparent
          opacity={0.78}
          toneMapped={false}
        />
      </mesh>

      {/* 3 Physical Recessed / Suspended Linear Ceiling Light Fixtures */}
      {CEILING_FIXTURE_Z.map((z) => (
        <group key={z} position={[0, height - 0.13, z]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[2.35, 0.1, 0.36]} />
            <meshStandardMaterial color="#272d42" roughness={0.42} metalness={0.68} />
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
              opacity={0.62}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, -0.022, 0]}>
            <boxGeometry args={[2.14, 0.016, 0.19]} />
            <meshBasicMaterial color="#dce8ff" toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.82, 0]}>
            <planeGeometry args={[2.25, 1.55]} />
            <meshBasicMaterial
              map={textures.haze}
              transparent
              opacity={0.03}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Subtle Suspended Air Dust Motes */}
      <points ref={dustPointsRef} geometry={dustGeometry}>
        <pointsMaterial
          map={textures.lightPool}
          size={0.03}
          vertexColors
          transparent
          opacity={0.32}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
          toneMapped={false}
        />
      </points>
    </group>
  );
}
