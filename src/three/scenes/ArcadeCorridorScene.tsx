"use client";

import { useEffect, useMemo, useRef } from "react";
import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GameId } from "@/games/types/game";
import type { VisualQuality } from "@/store/settingsStore";
import {
  ArcadeCabinet,
  createSharedCabinetAssets,
} from "@/three/components/ArcadeCabinet";
import { CorridorEnvironment } from "@/three/components/CorridorEnvironment";
import {
  FirstPersonController,
  type CorridorMode,
  type MobileControlState,
  type WalkTargetCommand,
} from "@/three/components/FirstPersonController";
import { SpaceViewport } from "@/three/components/SpaceViewport";
import { getAllCabinetTransforms } from "@/three/layout/corridorLayout";
import {
  createAttractScreenTexture,
  type AttractScreenHandle,
} from "@/three/materials/attractScreenTextures";
import {
  createTickerTexture,
  type TickerTextureHandle,
} from "@/three/materials/hallDetailTextures";

interface ArcadeCorridorSceneProps {
  mode: CorridorMode;
  visualQuality: VisualQuality;
  reducedMotion: boolean;
  nearestCabinetId: GameId | null;
  walkTarget: WalkTargetCommand | null;
  pointerLockRequestNonce: number;
  mobileControlsRef: React.MutableRefObject<MobileControlState>;
  onPointerLockChange: (locked: boolean) => void;
  onNearestCabinetChange: (gameId: GameId | null) => void;
  onSelectCabinet: (gameId: GameId) => void;
  onWalkTargetArrived: () => void;
  onContextLost: () => void;
}

const ATTRACT_FPS_BY_QUALITY: Record<VisualQuality, number> = {
  low: 8,
  medium: 14,
  high: 18,
};

const PRACTICAL_FIXTURE_Z = [2.4, -0.8, -4.2] as const;

interface CorridorWorldProps
  extends Omit<ArcadeCorridorSceneProps, "onContextLost"> {
  attractHandles: Record<GameId, AttractScreenHandle>;
  tickerHandle: TickerTextureHandle;
}

function CorridorWorld({
  mode,
  visualQuality,
  reducedMotion,
  nearestCabinetId,
  walkTarget,
  pointerLockRequestNonce,
  mobileControlsRef,
  attractHandles,
  tickerHandle,
  onPointerLockChange,
  onNearestCabinetChange,
  onSelectCabinet,
  onWalkTargetArrived,
}: CorridorWorldProps) {
  const cabinets = useMemo(() => getAllCabinetTransforms(), []);
  const sharedCabinetAssets = useMemo(() => createSharedCabinetAssets(), []);
  const lastAttractTickRef = useRef(0);

  useEffect(() => {
    return () => {
      sharedCabinetAssets.dispose();
    };
  }, [sharedCabinetAssets]);

  const targetInterval = 1 / ATTRACT_FPS_BY_QUALITY[visualQuality];

  // Single shared throttled loop for all 8 attract screens + animated LED tickers
  useFrame((state) => {
    const elapsed = state.clock.elapsedTime;
    if (elapsed - lastAttractTickRef.current < targetInterval) {
      return;
    }
    lastAttractTickRef.current = elapsed;

    const animTime = reducedMotion ? 0.4 : elapsed;
    for (const cab of cabinets) {
      attractHandles[cab.game.id].update(animTime);
    }
    tickerHandle.update(animTime);
  });

  return (
    <>
      <color attach="background" args={["#02040b"]} />
      <fogExp2 attach="fog" args={["#0b0e1a", 0.006]} />

      {/* Zero-Cost Procedural IBL Environment (rendered once on mount) */}
      <Environment resolution={256} frames={1}>
        {PRACTICAL_FIXTURE_Z.map((z) => (
          <Lightformer
            key={z}
            form="rect"
            intensity={2.4}
            color="#dce8ff"
            scale={[2.6, 1.2, 1]}
            position={[0, 4.3, z]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        ))}
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#38bdf8"
          scale={[10, 3, 1]}
          position={[-6, 1.8, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#ec4899"
          scale={[10, 3, 1]}
          position={[6, 1.8, 0]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#4f83cc"
          scale={[8, 4, 1]}
          position={[0, 2.2, -10]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#475569"
          scale={[8, 4, 1]}
          position={[0, 2, 8]}
          rotation={[0, Math.PI, 0]}
        />
      </Environment>

      {/* Dramatic Moodier Physical Room Illumination */}
      <ambientLight intensity={0.4} color="#425070" />
      <hemisphereLight args={["#b0c8f5", "#242c44", 0.78]} />

      {/* 3 Downward Practical Ceiling Fixture Lights (16 for natural dramatic pools) */}
      {PRACTICAL_FIXTURE_Z.map((z) => (
        <pointLight
          key={z}
          position={[0, 4.05, z]}
          color="#d8e8ff"
          intensity={16}
          distance={13}
          decay={1.4}
        />
      ))}

      {/* Left & Right Cabinet Row Bounce Lights */}
      <pointLight
        position={[-2.0, 1.9, 0.2]}
        color="#22d3ee"
        intensity={14}
        distance={10}
        decay={1.5}
      />
      <pointLight
        position={[2.0, 1.9, 0.2]}
        color="#f43f97"
        intensity={14}
        distance={10}
        decay={1.5}
      />

      {/* Soft Rear Observation Window Spill */}
      <pointLight
        position={[0, 2.5, -7.2]}
        color="#7dd3fc"
        intensity={12}
        distance={10}
        decay={1.5}
      />

      <CorridorEnvironment
        visualQuality={visualQuality}
        reducedMotion={reducedMotion}
        tickerHandle={tickerHandle}
      />

      <SpaceViewport reducedMotion={reducedMotion} />

      {cabinets.map((cab) => (
        <ArcadeCabinet
          key={cab.game.id}
          game={cab.game}
          position={cab.position}
          rotationY={cab.rotationY}
          assets={sharedCabinetAssets}
          attractHandle={attractHandles[cab.game.id]}
          isNearest={nearestCabinetId === cab.game.id}
          reducedMotion={reducedMotion}
          onSelect={onSelectCabinet}
        />
      ))}

      <FirstPersonController
        mode={mode}
        reducedMotion={reducedMotion}
        cabinets={cabinets}
        walkTarget={walkTarget}
        pointerLockRequestNonce={pointerLockRequestNonce}
        mobileControlsRef={mobileControlsRef}
        onPointerLockChange={onPointerLockChange}
        onNearestCabinetChange={onNearestCabinetChange}
        onWalkTargetArrived={onWalkTargetArrived}
      />
    </>
  );
}

export function ArcadeCorridorScene({
  onContextLost,
  visualQuality,
  ...props
}: ArcadeCorridorSceneProps) {
  const attractHandles = useMemo(() => {
    const cabinets = getAllCabinetTransforms();
    const record = {} as Record<GameId, AttractScreenHandle>;
    for (const cab of cabinets) {
      record[cab.game.id] = createAttractScreenTexture(cab.game.id);
    }
    return record;
  }, []);

  const tickerHandle = useMemo(() => createTickerTexture(), []);

  useEffect(() => {
    return () => {
      Object.values(attractHandles).forEach((handle) => handle.dispose());
      tickerHandle.dispose();
    };
  }, [attractHandles, tickerHandle]);

  const dpr: [number, number] | number =
    visualQuality === "high"
      ? [1, 1.5]
      : visualQuality === "medium"
        ? [1, 1.25]
        : 1;

  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  return (
    <Canvas
      dpr={dpr}
      camera={{ fov: 58, near: 0.1, far: 120, position: [0, 1.58, 5.25] }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.25,
        powerPreference: "high-performance",
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const handleLost = (event: Event) => {
          event.preventDefault();
          onContextLost();
        };
        canvas.addEventListener("webglcontextlost", handleLost);
        cleanupRef.current = () => {
          canvas.removeEventListener("webglcontextlost", handleLost);
        };
      }}
    >
      <CorridorWorld
        {...props}
        visualQuality={visualQuality}
        attractHandles={attractHandles}
        tickerHandle={tickerHandle}
      />
    </Canvas>
  );
}
