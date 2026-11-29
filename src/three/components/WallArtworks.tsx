"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  createAllWallArtworkTextures,
  type MuralArtworkId,
  type VerticalPosterId,
} from "@/three/materials/posterTextures";

interface MuralPlacement {
  id: MuralArtworkId;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

interface VerticalPosterPlacement {
  id: VerticalPosterId;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

const MURAL_PLACEMENTS: readonly MuralPlacement[] = [
  // Left wall upper oversized murals (2.1 x 1.25) above cabinets
  { id: "web-slinger-skyline", x: -3.755, y: 3.4, z: 2.5, rotY: Math.PI / 2 },
  { id: "space-invaders-siege", x: -3.755, y: 3.4, z: -0.2, rotY: Math.PI / 2 },
  { id: "controller-blueprint", x: -3.755, y: 3.4, z: -2.9, rotY: Math.PI / 2 },
  // Right wall upper oversized murals (2.1 x 1.25) above cabinets
  { id: "retro-fighter-duel", x: 3.755, y: 3.4, z: 2.5, rotY: -Math.PI / 2 },
  { id: "brick-breaker-prism", x: 3.755, y: 3.4, z: -0.2, rotY: -Math.PI / 2 },
  { id: "maze-chomp-retro", x: 3.755, y: 3.4, z: -2.9, rotY: -Math.PI / 2 },
];

const POSTER_PLACEMENTS: readonly VerticalPosterPlacement[] = [
  // Left wall tall vertical posters (1.25 x 1.85) in open bays between/flanking cabinets
  { id: "spider-mask-pop", x: -3.755, y: 1.72, z: 4.4, rotY: Math.PI / 2 },
  { id: "cyber-snake", x: -3.755, y: 1.72, z: 1.15, rotY: Math.PI / 2 },
  { id: "flappy-neon-wing", x: -3.755, y: 1.72, z: -1.55, rotY: Math.PI / 2 },
  // Right wall tall vertical posters (1.25 x 1.85) in open bays between/flanking cabinets
  { id: "graffiti-spider-emblem", x: 3.755, y: 1.72, z: 4.4, rotY: -Math.PI / 2 },
  { id: "tetris-monolith", x: 3.755, y: 1.72, z: 1.15, rotY: -Math.PI / 2 },
  { id: "arcadeverse-insert-coin", x: 3.755, y: 1.72, z: -1.55, rotY: -Math.PI / 2 },
];

interface FramedLightboxProps {
  width: number;
  height: number;
  position: [number, number, number];
  rotY: number;
  texture: THREE.CanvasTexture;
}

function FramedLightbox({
  width,
  height,
  position,
  rotY,
  texture,
}: FramedLightboxProps) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Dark matte-metal outer lightbox frame */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width + 0.08, height + 0.08, 0.05]} />
        <meshStandardMaterial color="#161926" roughness={0.42} metalness={0.78} />
      </mesh>
      {/* Subtle inner metallic bevel */}
      <mesh position={[0, 0, 0.015]}>
        <boxGeometry args={[width + 0.03, height + 0.03, 0.03]} />
        <meshStandardMaterial color="#2a3248" roughness={0.35} metalness={0.82} />
      </mesh>
      {/* Vivid backlit arcade poster display */}
      <mesh position={[0, 0, 0.032]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={0.68}
          roughness={0.25}
          metalness={0.1}
        />
      </mesh>
    </group>
  );
}

export function WallArtworks() {
  const textures = useMemo(() => createAllWallArtworkTextures(), []);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  return (
    <group>
      {MURAL_PLACEMENTS.map((m) => (
        <FramedLightbox
          key={m.id}
          width={2.1}
          height={1.25}
          position={[m.x, m.y, m.z]}
          rotY={m.rotY}
          texture={textures.murals[m.id]}
        />
      ))}

      {POSTER_PLACEMENTS.map((p) => (
        <FramedLightbox
          key={p.id}
          width={1.25}
          height={1.85}
          position={[p.x, p.y, p.z]}
          rotY={p.rotY}
          texture={textures.posters[p.id]}
        />
      ))}
    </group>
  );
}
