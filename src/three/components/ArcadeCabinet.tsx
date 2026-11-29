"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { CabinetWall, GameMetadata } from "@/games/types/game";
import type { AttractScreenHandle } from "@/three/materials/attractScreenTextures";
import { createMarqueeTexture } from "@/three/materials/marqueeTextures";

export interface SharedCabinetAssets {
  sideWallGeo: THREE.ExtrudeGeometry;
  leftTubeGeo: THREE.TubeGeometry;
  rightTubeGeo: THREE.TubeGeometry;
  leftHaloGeo: THREE.TubeGeometry;
  rightHaloGeo: THREE.TubeGeometry;
  softGlowTexture: THREE.CanvasTexture;
  dispose: () => void;
}

function buildEdgeCurve(xOffset: number): THREE.CurvePath<THREE.Vector3> {
  const points: THREE.Vector3[] = [
    new THREE.Vector3(xOffset, 0.02, 0.495),
    new THREE.Vector3(xOffset, 0.85, 0.495),
    new THREE.Vector3(xOffset, 0.94, 0.665),
    new THREE.Vector3(xOffset, 1.02, 0.645),
    new THREE.Vector3(xOffset, 1.04, 0.345),
    new THREE.Vector3(xOffset, 1.78, 0.105),
    new THREE.Vector3(xOffset, 1.94, 0.525),
    new THREE.Vector3(xOffset, 2.28, 0.465),
    new THREE.Vector3(xOffset, 2.28, -0.44),
  ];

  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 0; i < points.length - 1; i++) {
    path.add(new THREE.LineCurve3(points[i], points[i + 1]));
  }
  return path;
}

function createSoftGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    grad.addColorStop(0.45, "rgba(255, 255, 255, 0.4)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createSharedCabinetAssets(): SharedCabinetAssets {
  const shape = new THREE.Shape();
  shape.moveTo(0.46, 0);
  shape.lineTo(-0.49, 0);
  shape.lineTo(-0.49, 0.85);
  shape.lineTo(-0.66, 0.94);
  shape.lineTo(-0.64, 1.02);
  shape.lineTo(-0.34, 1.04);
  shape.lineTo(-0.1, 1.78);
  shape.lineTo(-0.52, 1.94);
  shape.lineTo(-0.46, 2.28);
  shape.lineTo(0.46, 2.28);
  shape.closePath();

  const sideWallGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });

  const leftCurve = buildEdgeCurve(-0.514);
  const rightCurve = buildEdgeCurve(0.514);

  // Sleek halved tube radii: ~0.009 core + ~0.022 soft halo
  const leftTubeGeo = new THREE.TubeGeometry(leftCurve, 64, 0.009, 8, false);
  const rightTubeGeo = new THREE.TubeGeometry(rightCurve, 64, 0.009, 8, false);
  const leftHaloGeo = new THREE.TubeGeometry(leftCurve, 64, 0.022, 8, false);
  const rightHaloGeo = new THREE.TubeGeometry(rightCurve, 64, 0.022, 8, false);

  const softGlowTexture = createSoftGlowTexture();

  return {
    sideWallGeo,
    leftTubeGeo,
    rightTubeGeo,
    leftHaloGeo,
    rightHaloGeo,
    softGlowTexture,
    dispose: () => {
      sideWallGeo.dispose();
      leftTubeGeo.dispose();
      rightTubeGeo.dispose();
      leftHaloGeo.dispose();
      rightHaloGeo.dispose();
      softGlowTexture.dispose();
    },
  };
}

interface WallZoneTheme {
  primaryTrim: string;
  secondaryTrim: string;
  deckSpill: string;
  floorSpill: string;
  floorSpillOpacity: number;
  buttons: readonly string[];
  stick1: string;
  stick2: string;
}

const ZONE_THEMES: Record<CabinetWall, WallZoneTheme> = {
  left: {
    primaryTrim: "#00e5ff",
    secondaryTrim: "#5b5bff",
    deckSpill: "#00c8ff",
    floorSpill: "#00c8ff",
    floorSpillOpacity: 0.16,
    buttons: ["#00e5ff", "#7c5cff", "#ff6be1", "#00e5ff", "#5b5bff", "#ff4fa3"],
    stick1: "#00e5ff",
    stick2: "#7c5cff",
  },
  right: {
    primaryTrim: "#ff2fa8",
    secondaryTrim: "#a855f7",
    deckSpill: "#ff4fd8",
    floorSpill: "#ff2fa8",
    floorSpillOpacity: 0.18,
    buttons: ["#ff9e44", "#ff4fa3", "#ffb84d", "#ff2fa8", "#ff9e44", "#ff6be1"],
    stick1: "#ff4fa3",
    stick2: "#ff9e44",
  },
  back: {
    primaryTrim: "#4f7cff",
    secondaryTrim: "#22e6ff",
    deckSpill: "#22d3ee",
    floorSpill: "#22d3ee",
    floorSpillOpacity: 0.12,
    buttons: ["#22e6ff", "#4f7cff", "#ffb84d", "#22e6ff", "#7c5cff", "#5cf8ff"],
    stick1: "#22e6ff",
    stick2: "#4f7cff",
  },
};

const BUTTON_COORDS: ReadonlyArray<[number, number]> = [
  [-0.08, -0.02],
  [-0.03, -0.03],
  [0.02, -0.02],
  [-0.08, 0.03],
  [-0.03, 0.02],
  [0.02, 0.03],
];

interface ArcadeCabinetProps {
  game: GameMetadata;
  position: [number, number, number];
  rotationY: number;
  assets: SharedCabinetAssets;
  attractHandle: AttractScreenHandle;
  isNearest: boolean;
  reducedMotion: boolean;
  onSelect: (gameId: GameMetadata["id"]) => void;
}

export function ArcadeCabinet({
  game,
  position,
  rotationY,
  assets,
  attractHandle,
  isNearest,
  reducedMotion,
  onSelect,
}: ArcadeCabinetProps) {
  const [hovered, setHovered] = useState(false);

  const stick1Ref = useRef<THREE.Group>(null);
  const stick2Ref = useRef<THREE.Group>(null);
  const leftHaloMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rightHaloMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const underglowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const marqueeHandle = useMemo(() => createMarqueeTexture(game), [game]);

  useEffect(() => {
    return () => {
      marqueeHandle.dispose();
    };
  }, [marqueeHandle]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "auto";
    };
  }, []);

  const phaseOffset = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < game.id.length; i++) {
      hash = (hash * 31 + game.id.charCodeAt(i)) % 100;
    }
    return hash * 0.19;
  }, [game.id]);

  const active = hovered || isNearest;
  const theme = ZONE_THEMES[game.cabinetPlacement.wall];

  useFrame((state) => {
    const t = state.clock.elapsedTime + phaseOffset;

    if (!reducedMotion) {
      if (stick1Ref.current) {
        stick1Ref.current.rotation.z = Math.sin(t * 3.1) * 0.24;
        stick1Ref.current.rotation.x = Math.cos(t * 2.4) * 0.16;
      }
      if (stick2Ref.current) {
        stick2Ref.current.rotation.z = Math.cos(t * 2.7) * 0.18;
        stick2Ref.current.rotation.x = Math.sin(t * 2.1) * 0.14;
      }

      const haloPulse = (active ? 0.34 : 0.22) + Math.sin(t * 2.1) * 0.04;
      if (leftHaloMatRef.current) leftHaloMatRef.current.opacity = haloPulse;
      if (rightHaloMatRef.current) rightHaloMatRef.current.opacity = haloPulse;
    } else {
      const staticOpacity = active ? 0.34 : 0.22;
      if (leftHaloMatRef.current) leftHaloMatRef.current.opacity = staticOpacity;
      if (rightHaloMatRef.current) rightHaloMatRef.current.opacity = staticOpacity;
    }

    if (underglowMatRef.current) {
      underglowMatRef.current.opacity = active
        ? theme.floorSpillOpacity + 0.12
        : theme.floorSpillOpacity;
    }
  });

  function handlePointerOver(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  }

  function handlePointerOut(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    setHovered(false);
    document.body.style.cursor = "auto";
  }

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    onSelect(game.id);
  }

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {/* Wide, Low-Opacity Split-Tone Floor Light-Spill Decal */}
      <mesh position={[0, 0.012, 0.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.1, 2.2]} />
        <meshBasicMaterial
          ref={underglowMatRef}
          map={assets.softGlowTexture}
          color={theme.floorSpill}
          transparent
          opacity={theme.floorSpillOpacity}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Sculpted Side Profile Panels (Satin Dark Slate-Navy #20243b) */}
      <mesh
        geometry={assets.sideWallGeo}
        position={[-0.535, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <meshStandardMaterial
          color="#20243b"
          roughness={0.42}
          metalness={0.48}
        />
      </mesh>
      <mesh
        geometry={assets.sideWallGeo}
        position={[0.49, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <meshStandardMaterial
          color="#20243b"
          roughness={0.42}
          metalness={0.48}
        />
      </mesh>

      {/* Sleek Halved Neon T-Molding + Soft Additive Halo Tubes */}
      <mesh geometry={assets.leftTubeGeo}>
        <meshBasicMaterial color={theme.primaryTrim} toneMapped={false} />
      </mesh>
      <mesh geometry={assets.leftHaloGeo}>
        <meshBasicMaterial
          ref={leftHaloMatRef}
          color={theme.primaryTrim}
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh geometry={assets.rightTubeGeo}>
        <meshBasicMaterial color={theme.secondaryTrim} toneMapped={false} />
      </mesh>
      <mesh geometry={assets.rightHaloGeo}>
        <meshBasicMaterial
          ref={rightHaloMatRef}
          color={theme.secondaryTrim}
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Cabinet Core Chassis */}
      <mesh position={[0, 0.44, 0.02]}>
        <boxGeometry args={[0.98, 0.88, 0.92]} />
        <meshStandardMaterial
          color="#20243b"
          roughness={0.42}
          metalness={0.48}
        />
      </mesh>

      <mesh position={[0, 1.56, -0.18]}>
        <boxGeometry args={[0.98, 1.42, 0.56]} />
        <meshStandardMaterial
          color="#20243b"
          roughness={0.42}
          metalness={0.48}
        />
      </mesh>

      {/* Top Marquee Roof & Warmly Backlit Unobstructed Marquee */}
      <mesh position={[0, 2.13, -0.02]}>
        <boxGeometry args={[0.98, 0.3, 0.84]} />
        <meshStandardMaterial
          color="#242942"
          roughness={0.38}
          metalness={0.5}
        />
      </mesh>
      <group position={[0, 2.09, 0.495]} rotation={[0.14, 0, 0]}>
        <mesh position={[0, 0, -0.012]}>
          <boxGeometry args={[0.98, 0.3, 0.02]} />
          <meshStandardMaterial color="#14182b" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.004]}>
          <planeGeometry args={[0.94, 0.27]} />
          <meshBasicMaterial map={marqueeHandle.texture} toneMapped={false} />
        </mesh>
      </group>

      {/* Recessed Tilted CRT Monitor Bay (~18° back) */}
      <group position={[0, 1.41, 0.22]} rotation={[-0.314, 0, 0]}>
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[0.96, 0.78, 0.06]} />
          <meshStandardMaterial
            color="#0c0c22"
            roughness={0.35}
            metalness={0.55}
          />
        </mesh>
        {/* Thin subtle inner bezel trim */}
        <mesh position={[0, 0, 0.011]}>
          <planeGeometry args={[0.825, 0.65]} />
          <meshBasicMaterial
            color={theme.primaryTrim}
            transparent
            opacity={0.7}
            toneMapped={false}
          />
        </mesh>
        {/* Brightly Illuminated Attract Screen */}
        <mesh position={[0, 0, 0.017]}>
          <planeGeometry args={[0.8, 0.63]} />
          <meshBasicMaterial map={attractHandle.texture} toneMapped={false} />
        </mesh>
        {/* Subtle Glass Specular Overlay */}
        <mesh position={[0, 0, 0.021]}>
          <planeGeometry args={[0.8, 0.63]} />
          <meshStandardMaterial
            color="#cffafe"
            transparent
            opacity={0.07}
            roughness={0.08}
            metalness={0.9}
          />
        </mesh>
      </group>

      {/* Protruding Angled Control Deck */}
      <group position={[0, 0.96, 0.49]} rotation={[0.21, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.98, 0.13, 0.34]} />
          <meshStandardMaterial
            color="#18163a"
            roughness={0.28}
            metalness={0.56}
          />
        </mesh>

        {/* Soft Additive CRT Screen Light-Spill Plane Over Control Deck */}
        <mesh position={[0, 0.068, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.92, 0.32]} />
          <meshBasicMaterial
            map={assets.softGlowTexture}
            color={theme.deckSpill}
            transparent
            opacity={0.24}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* Sleek Thin Deck Edge Trim */}
        <mesh position={[0, 0.067, 0.158]}>
          <boxGeometry args={[0.96, 0.008, 0.01]} />
          <meshBasicMaterial color={theme.primaryTrim} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.067, -0.148]}>
          <boxGeometry args={[0.96, 0.008, 0.01]} />
          <meshBasicMaterial color={theme.secondaryTrim} toneMapped={false} />
        </mesh>

        {/* Player 1 Joystick */}
        <group position={[-0.31, 0.07, 0.02]}>
          <mesh>
            <cylinderGeometry args={[0.034, 0.04, 0.014, 16]} />
            <meshStandardMaterial color="#090914" metalness={0.8} roughness={0.25} />
          </mesh>
          <group ref={stick1Ref}>
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.009, 0.009, 0.078, 12]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.084, 0]}>
              <sphereGeometry args={[0.024, 16, 16]} />
              <meshBasicMaterial color={theme.stick1} toneMapped={false} />
            </mesh>
          </group>
        </group>

        {/* Player 1 Cluster of 6 Glowing Buttons */}
        <group position={[-0.14, 0.07, 0.02]}>
          {BUTTON_COORDS.map(([bx, bz], idx) => (
            <mesh key={idx} position={[bx, 0, bz]}>
              <cylinderGeometry args={[0.016, 0.016, 0.015, 14]} />
              <meshBasicMaterial color={theme.buttons[idx]} toneMapped={false} />
            </mesh>
          ))}
        </group>

        {/* Player 2 Joystick */}
        <group position={[0.12, 0.07, 0.02]}>
          <mesh>
            <cylinderGeometry args={[0.034, 0.04, 0.014, 16]} />
            <meshStandardMaterial color="#090914" metalness={0.8} roughness={0.25} />
          </mesh>
          <group ref={stick2Ref}>
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.009, 0.009, 0.078, 12]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.084, 0]}>
              <sphereGeometry args={[0.024, 16, 16]} />
              <meshBasicMaterial color={theme.stick2} toneMapped={false} />
            </mesh>
          </group>
        </group>

        {/* Player 2 Cluster of 6 Glowing Buttons */}
        <group position={[0.29, 0.07, 0.02]}>
          {BUTTON_COORDS.map(([bx, bz], idx) => (
            <mesh key={idx} position={[bx, 0, bz]}>
              <cylinderGeometry args={[0.016, 0.016, 0.015, 14]} />
              <meshBasicMaterial color={theme.buttons[idx]} toneMapped={false} />
            </mesh>
          ))}
        </group>

        {/* Illuminated 1P / 2P Start Buttons */}
        <mesh position={[-0.04, 0.07, -0.095]}>
          <boxGeometry args={[0.034, 0.012, 0.022]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
        </mesh>
        <mesh position={[0.04, 0.07, -0.095]}>
          <boxGeometry args={[0.034, 0.012, 0.022]} />
          <meshBasicMaterial color={theme.primaryTrim} toneMapped={false} />
        </mesh>
      </group>

      {/* Compact Detailed Lower Coin Door (No chunky neon blocks) */}
      <mesh position={[0, 0.43, 0.482]}>
        <boxGeometry args={[0.5, 0.54, 0.02]} />
        <meshStandardMaterial color="#100f26" roughness={0.38} metalness={0.65} />
      </mesh>
      {/* Thin metallic silver-blue bezel frame */}
      <mesh position={[0, 0.43, 0.494]}>
        <boxGeometry args={[0.44, 0.48, 0.006]} />
        <meshStandardMaterial color="#272c58" roughness={0.28} metalness={0.78} />
      </mesh>
      <mesh position={[0, 0.43, 0.498]}>
        <boxGeometry args={[0.41, 0.45, 0.006]} />
        <meshStandardMaterial color="#0b0b1c" roughness={0.44} metalness={0.5} />
      </mesh>

      {/* Compact Recessed Coin-Return Slots (tiny amber/red micro-LED slits) */}
      <mesh position={[-0.09, 0.51, 0.503]}>
        <boxGeometry args={[0.055, 0.08, 0.008]} />
        <meshStandardMaterial color="#1c2246" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[-0.09, 0.515, 0.508]}>
        <boxGeometry args={[0.022, 0.042, 0.005]} />
        <meshBasicMaterial color="#ff5a36" toneMapped={false} />
      </mesh>

      <mesh position={[0.09, 0.51, 0.503]}>
        <boxGeometry args={[0.055, 0.08, 0.008]} />
        <meshStandardMaterial color="#1c2246" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0.09, 0.515, 0.508]}>
        <boxGeometry args={[0.022, 0.042, 0.005]} />
        <meshBasicMaterial color="#ff9e44" toneMapped={false} />
      </mesh>

      {/* Compact Coin Return Cups */}
      <mesh position={[-0.09, 0.31, 0.503]}>
        <boxGeometry args={[0.06, 0.06, 0.01]} />
        <meshStandardMaterial color="#191e40" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[0.09, 0.31, 0.503]}>
        <boxGeometry args={[0.06, 0.06, 0.01]} />
        <meshStandardMaterial color="#191e40" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Subtle Blue Vertical Corner Vent Glow */}
      <mesh position={[-0.43, 0.38, 0.488]}>
        <boxGeometry args={[0.009, 0.48, 0.008]} />
        <meshBasicMaterial
          color="#3b82f6"
          transparent
          opacity={0.55}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0.43, 0.38, 0.488]}>
        <boxGeometry args={[0.009, 0.48, 0.008]} />
        <meshBasicMaterial
          color="#3b82f6"
          transparent
          opacity={0.55}
          toneMapped={false}
        />
      </mesh>

      {/* Subtle Active Hover / Proximity Highlight */}
      {active && (
        <pointLight
          position={[0, 1.45, 0.95]}
          color={theme.primaryTrim}
          intensity={2.4}
          distance={3.2}
          decay={2}
        />
      )}
    </group>
  );
}
