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
import { WallArtworks } from "@/three/components/WallArtworks";
import { getAllCabinetTransforms } from "@/three/layout/corridorLayout";
import {
  createAttractScreenTexture,
  type AttractScreenHandle,
} from "@/three/materials/attractScreenTextures";

interface ArcadeCorridorSceneProps {
  mode: CorridorMode;
  visualQuality: VisualQuality;
  reducedMotion: boolean;
  paused: boolean;
  nearestCabinetId: GameId | null;
  walkTarget: WalkTargetCommand | null;
  pointerLockRequestNonce: number;
  enteringGameId: GameId | null;
  activePlayGameId: GameId | null;
  mobileControlsRef: React.MutableRefObject<MobileControlState>;
  onPointerLockChange: (locked: boolean) => void;
  onNearestCabinetChange: (gameId: GameId | null) => void;
  onSelectCabinet: (gameId: GameId) => void;
  onWalkTargetArrived: () => void;
  onDollyInComplete: (gameId: GameId) => void;
  onContextLost: () => void;
  onContextRestored?: () => void;
  onCanvasReady?: () => void;
}

const ATTRACT_FPS_BY_QUALITY: Record<VisualQuality, number> = {
  low: 8,
  medium: 14,
  high: 18,
};

const PRACTICAL_FIXTURE_Z = [2.4, -0.8, -4.2] as const;

interface TargetedSpotLightProps {
  position: [number, number, number];
  targetPosition: [number, number, number];
  color: string;
  intensity: number;
  distance: number;
  angle: number;
  penumbra: number;
  decay: number;
  castShadow?: boolean;
}

function TargetedSpotLight({
  position,
  targetPosition,
  color,
  intensity,
  distance,
  angle,
  penumbra,
  decay,
  castShadow = false,
}: TargetedSpotLightProps) {
  const target = useMemo(() => new THREE.Object3D(), []);
  const lightRef = useRef<THREE.SpotLight>(null);

  useEffect(() => {
    target.position.set(targetPosition[0], targetPosition[1], targetPosition[2]);
    target.updateMatrixWorld();
    if (lightRef.current) {
      lightRef.current.target = target;
    }
  }, [target, targetPosition]);

  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={lightRef}
        position={position}
        color={color}
        intensity={intensity}
        distance={distance}
        angle={angle}
        penumbra={penumbra}
        decay={decay}
        castShadow={castShadow}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-radius={4}
      />
    </>
  );
}

interface CorridorWorldProps
  extends Omit<
    ArcadeCorridorSceneProps,
    "onContextLost" | "onContextRestored" | "onCanvasReady"
  > {
  attractHandles: Record<GameId, AttractScreenHandle>;
}

function CorridorWorld({
  mode,
  visualQuality,
  reducedMotion,
  paused,
  nearestCabinetId,
  walkTarget,
  pointerLockRequestNonce,
  enteringGameId,
  activePlayGameId,
  mobileControlsRef,
  attractHandles,
  onPointerLockChange,
  onNearestCabinetChange,
  onSelectCabinet,
  onWalkTargetArrived,
  onDollyInComplete,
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

  useFrame((state) => {
    if (paused) return;
    const elapsed = state.clock.elapsedTime;
    if (elapsed - lastAttractTickRef.current < targetInterval) {
      return;
    }
    lastAttractTickRef.current = elapsed;

    const animTime = reducedMotion ? 0.4 : elapsed;
    for (const cab of cabinets) {
      attractHandles[cab.game.id].update(animTime);
    }
  });

  return (
    <>
      <color attach="background" args={["#020308"]} />
      <fogExp2 attach="fog" args={["#080b14", 0.006]} />

      {/* Subtle Procedural IBL Environment (warm rear accretion bounce + cool arcade fill) */}
      <Environment resolution={256} frames={1} environmentIntensity={0.48}>
        {PRACTICAL_FIXTURE_Z.map((z) => (
          <Lightformer
            key={z}
            form="rect"
            intensity={1.6}
            color="#d8e6f8"
            scale={[2.2, 0.8, 1]}
            position={[0, 4.3, z]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        ))}
        <Lightformer
          form="rect"
          intensity={0.95}
          color="#22d3ee"
          scale={[8, 2.2, 1]}
          position={[-6, 1.7, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.95}
          color="#f43f97"
          scale={[8, 2.2, 1]}
          position={[6, 1.7, 0]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.35}
          color="#ffbe76"
          scale={[7, 3.5, 1]}
          position={[0, 2.2, -10]}
        />
        <Lightformer
          form="rect"
          intensity={0.65}
          color="#263044"
          scale={[8, 4, 1]}
          position={[0, 2, 8]}
          rotation={[0, Math.PI, 0]}
        />
      </Environment>

      {/* Balanced Base Illumination (Preserves room brightness & shadow depth) */}
      <ambientLight intensity={0.2} color="#283248" />
      <hemisphereLight args={["#7c94ba", "#101420", 0.48]} />

      {/* 3 Cool-Neutral Overhead Ceiling Fixture SpotLights */}
      {PRACTICAL_FIXTURE_Z.map((z, idx) => {
        const shouldCastShadow =
          (idx === 1 && visualQuality !== "low") ||
          (idx === 0 && visualQuality === "high");
        return (
          <TargetedSpotLight
            key={z}
            position={[0, 4.25, z]}
            targetPosition={[0, 0, z]}
            color="#d8e6ff"
            intensity={22}
            distance={11}
            angle={0.82}
            penumbra={0.92}
            decay={1.55}
            castShadow={shouldCastShadow}
          />
        );
      })}

      {/* Short-Range Screen Bounce Lights Beside Left & Right Rows */}
      <pointLight
        position={[-2.0, 1.8, -0.2]}
        color="#22d3ee"
        intensity={8.0}
        distance={5.8}
        decay={2}
      />
      <pointLight
        position={[2.0, 1.8, -0.2]}
        color="#f43f97"
        intensity={8.0}
        distance={5.8}
        decay={2}
      />

      {/* Black Hole Warm Golden-Amber Accretion Light Streaming Through Observation Window */}
      <pointLight
        position={[0, 2.6, -7.8]}
        color="#ffbe76"
        intensity={18}
        distance={14}
        decay={1.4}
      />
      <pointLight
        position={[0, 1.8, -5.5]}
        color="#ff9f5a"
        intensity={8}
        distance={10}
        decay={1.6}
      />

      <CorridorEnvironment
        visualQuality={visualQuality}
        reducedMotion={reducedMotion}
      />

      <WallArtworks />

      <SpaceViewport
        visualQuality={visualQuality}
        reducedMotion={reducedMotion}
      />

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
        enteringGameId={enteringGameId}
        activePlayGameId={activePlayGameId}
        mobileControlsRef={mobileControlsRef}
        onPointerLockChange={onPointerLockChange}
        onNearestCabinetChange={onNearestCabinetChange}
        onWalkTargetArrived={onWalkTargetArrived}
        onDollyInComplete={onDollyInComplete}
      />
    </>
  );
}

export function ArcadeCorridorScene({
  onContextLost,
  onContextRestored,
  onCanvasReady,
  visualQuality,
  paused,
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

  useEffect(() => {
    return () => {
      Object.values(attractHandles).forEach((handle) => handle.dispose());
    };
  }, [attractHandles]);

  const dpr: [number, number] | number =
    visualQuality === "high"
      ? [1, 1.5]
      : visualQuality === "medium"
        ? [1, 1.25]
        : 1;

  const mountedRef = useRef(true);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  return (
    <Canvas
      frameloop={paused ? "never" : "always"}
      shadows="percentage"
      dpr={dpr}
      camera={{ fov: 58, near: 0.1, far: 120, position: [0, 1.58, 5.25] }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
        powerPreference: "high-performance",
        failIfMajorPerformanceCaveat: false,
      }}
      onCreated={({ gl }) => {
        cleanupRef.current?.();
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
        const canvas = gl.domElement;
        const handleLost = (event: Event) => {
          event.preventDefault();
          if (!mountedRef.current) return;
          onContextLost();
        };
        const handleRestored = () => {
          if (!mountedRef.current) return;
          onContextRestored?.();
        };
        canvas.addEventListener("webglcontextlost", handleLost);
        canvas.addEventListener("webglcontextrestored", handleRestored);
        cleanupRef.current = () => {
          canvas.removeEventListener("webglcontextlost", handleLost);
          canvas.removeEventListener("webglcontextrestored", handleRestored);
        };
        onCanvasReady?.();
      }}
    >
      <CorridorWorld
        {...props}
        paused={paused}
        visualQuality={visualQuality}
        attractHandles={attractHandles}
      />
    </Canvas>
  );
}
