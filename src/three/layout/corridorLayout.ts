import { GameRegistry } from "@/games/registry/gameRegistry";
import type { GameId, GameMetadata } from "@/games/types/game";

export const CORRIDOR_BOUNDS = {
  roomHalfWidth: 3.8,
  roomMinZ: -8.7,
  roomMaxZ: 6.8,
  roomHeight: 4.4,
  walkMinX: -1.85,
  walkMaxX: 1.85,
  walkMinZ: -6.9,
  walkMaxZ: 5.65,
  eyeHeight: 1.58,
} as const;

export const HERO_CAMERA_POSE = {
  position: [0, 1.58, 5.55] as const,
  target: [0, 1.85, -24.5] as const,
};

export interface CabinetWorldTransform {
  game: GameMetadata;
  position: [number, number, number];
  rotationY: number;
  vantagePosition: [number, number, number];
  vantageYaw: number;
  vantagePitch: number;
}

export const SIDE_WALL_Z_SLOTS = [0.85, -1.45, -3.75, -6.05] as const;

function clampWalkX(x: number): number {
  return Math.max(CORRIDOR_BOUNDS.walkMinX, Math.min(CORRIDOR_BOUNDS.walkMaxX, x));
}

function clampWalkZ(z: number): number {
  return Math.max(CORRIDOR_BOUNDS.walkMinZ, Math.min(CORRIDOR_BOUNDS.walkMaxZ, z));
}

export function getCabinetTransform(game: GameMetadata): CabinetWorldTransform {
  const { wall, slotIndex } = game.cabinetPlacement;

  if (wall === "left") {
    const z = SIDE_WALL_Z_SLOTS[slotIndex] ?? 0.6;
    const x = -3.05;
    const rotationY = Math.PI / 2;
    const vx = clampWalkX(x + 1.45);
    const vz = clampWalkZ(z);
    const dx = x - vx;
    const dz = z - vz;
    return {
      game,
      position: [x, 0, z],
      rotationY,
      vantagePosition: [vx, CORRIDOR_BOUNDS.eyeHeight, vz],
      vantageYaw: Math.atan2(-dx, -dz),
      vantagePitch: -0.04,
    };
  }

  if (wall === "right") {
    const z = SIDE_WALL_Z_SLOTS[slotIndex] ?? 0.6;
    const x = 3.05;
    const rotationY = -Math.PI / 2;
    const vx = clampWalkX(x - 1.45);
    const vz = clampWalkZ(z);
    const dx = x - vx;
    const dz = z - vz;
    return {
      game,
      position: [x, 0, z],
      rotationY,
      vantagePosition: [vx, CORRIDOR_BOUNDS.eyeHeight, vz],
      vantageYaw: Math.atan2(-dx, -dz),
      vantagePitch: -0.04,
    };
  }

  // Fallback for any legacy back-wall placement
  const z = -7.2;
  const x = slotIndex === 0 ? -2.2 : 2.2;
  const vx = clampWalkX(x);
  const vz = clampWalkZ(z + 1.5);
  const dx = x - vx;
  const dz = z - vz;
  return {
    game,
    position: [x, 0, z],
    rotationY: 0,
    vantagePosition: [vx, CORRIDOR_BOUNDS.eyeHeight, vz],
    vantageYaw: Math.atan2(-dx, -dz),
    vantagePitch: -0.04,
  };
}

export function getAllCabinetTransforms(): CabinetWorldTransform[] {
  return GameRegistry.getAll().map(getCabinetTransform);
}

export function getCabinetTransformById(
  gameId: GameId
): CabinetWorldTransform | undefined {
  const game = GameRegistry.getById(gameId);
  return game ? getCabinetTransform(game) : undefined;
}
