"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { GameId } from "@/games/types/game";
import {
  CORRIDOR_BOUNDS,
  HERO_CAMERA_POSE,
  type CabinetWorldTransform,
} from "@/three/layout/corridorLayout";

export type CorridorMode = "hero" | "walk";

export interface WalkTargetCommand {
  gameId: GameId;
  nonce: number;
}

export interface MobileControlState {
  forward: boolean;
  backward: boolean;
  turnLeft: boolean;
  turnRight: boolean;
}

interface FirstPersonControllerProps {
  mode: CorridorMode;
  reducedMotion: boolean;
  cabinets: readonly CabinetWorldTransform[];
  walkTarget: WalkTargetCommand | null;
  pointerLockRequestNonce: number;
  enteringGameId: GameId | null;
  activePlayGameId: GameId | null;
  mobileControlsRef: React.MutableRefObject<MobileControlState>;
  onPointerLockChange: (locked: boolean) => void;
  onNearestCabinetChange: (gameId: GameId | null) => void;
  onWalkTargetArrived: () => void;
  onDollyInComplete: (gameId: GameId) => void;
}

const MAX_PITCH = 0.44;
const WALK_SPEED = 3.2;

export function FirstPersonController({
  mode,
  reducedMotion,
  cabinets,
  walkTarget,
  pointerLockRequestNonce,
  enteringGameId,
  activePlayGameId,
  mobileControlsRef,
  onPointerLockChange,
  onNearestCabinetChange,
  onWalkTargetArrived,
  onDollyInComplete,
}: FirstPersonControllerProps) {
  const { gl } = useThree();
  const controlsSuspended =
    enteringGameId !== null || activePlayGameId !== null;

  const keysRef = useRef<Set<string>>(new Set());
  const draggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const mouseParallaxRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const posRef = useRef(
    new THREE.Vector3(
      HERO_CAMERA_POSE.position[0],
      HERO_CAMERA_POSE.position[1],
      HERO_CAMERA_POSE.position[2]
    )
  );
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(0);

  const autoWalkGoalRef = useRef<{
    pos: THREE.Vector3;
    yaw: number;
    pitch: number;
  } | null>(null);

  const savedPlayReturnRef = useRef<{
    pos: THREE.Vector3;
    yaw: number;
    pitch: number;
  } | null>(null);

  const dollyTransitionRef = useRef<{
    kind: "enter" | "exit";
    gameId?: GameId;
    startPos: THREE.Vector3;
    startYaw: number;
    startPitch: number;
    endPos: THREE.Vector3;
    endYaw: number;
    endPitch: number;
    elapsed: number;
    duration: number;
    finished: boolean;
  } | null>(null);

  const prevEnteringRef = useRef<GameId | null>(null);
  const prevActivePlayRef = useRef<GameId | null>(null);

  const prevModeRef = useRef<CorridorMode>(mode);
  const lastNearestRef = useRef<GameId | null>(null);
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, "YXZ"));
  const forwardVecRef = useRef(new THREE.Vector3());
  const rightVecRef = useRef(new THREE.Vector3());
  const camForwardRef = useRef(new THREE.Vector3());
  const toCabinetRef = useRef(new THREE.Vector3());
  const moveScratchRef = useRef(new THREE.Vector3());

  // Handle mode transitions (hero <-> walk)
  useEffect(() => {
    if (prevModeRef.current === mode) return;
    prevModeRef.current = mode;

    if (mode === "hero") {
      if (document.pointerLockElement === gl.domElement) {
        document.exitPointerLock();
      }
      autoWalkGoalRef.current = {
        pos: new THREE.Vector3(
          HERO_CAMERA_POSE.position[0],
          HERO_CAMERA_POSE.position[1],
          HERO_CAMERA_POSE.position[2]
        ),
        yaw: 0,
        pitch: 0,
      };
      if (lastNearestRef.current !== null) {
        lastNearestRef.current = null;
        onNearestCabinetChange(null);
      }
    } else if (mode === "walk" && !walkTarget) {
      // Gently glide forward just inside the entrance so all 8 cabinets lie visibly ahead
      autoWalkGoalRef.current = {
        pos: new THREE.Vector3(0, CORRIDOR_BOUNDS.eyeHeight, 5.3),
        yaw: 0,
        pitch: 0,
      };
    }
  }, [mode, walkTarget, gl.domElement, onNearestCabinetChange]);

  // Handle explicit click-to-walk target commands
  useEffect(() => {
    if (!walkTarget) return;
    const target = cabinets.find((c) => c.game.id === walkTarget.gameId);
    if (!target) return;

    autoWalkGoalRef.current = {
      pos: new THREE.Vector3(
        target.vantagePosition[0],
        target.vantagePosition[1],
        target.vantagePosition[2]
      ),
      yaw: target.vantageYaw,
      pitch: target.vantagePitch,
    };
  }, [walkTarget, cabinets]);

  // Handle seamless dolly-in to cabinet CRT & ease-back on exit
  useEffect(() => {
    const prevEntering = prevEnteringRef.current;
    const prevActivePlay = prevActivePlayRef.current;
    prevEnteringRef.current = enteringGameId;
    prevActivePlayRef.current = activePlayGameId;

    if (enteringGameId !== null && enteringGameId !== prevEntering) {
      const cab = cabinets.find((c) => c.game.id === enteringGameId);
      if (!cab) return;

      const standingPos = new THREE.Vector3(
        posRef.current.x,
        CORRIDOR_BOUNDS.eyeHeight,
        posRef.current.z
      );

      savedPlayReturnRef.current = {
        pos: standingPos.clone(),
        yaw: yawRef.current,
        pitch: pitchRef.current,
      };

      const fwdX = Math.sin(cab.rotationY);
      const fwdZ = Math.cos(cab.rotationY);
      const crtApproachPos = new THREE.Vector3(
        cab.position[0] + fwdX * 0.56,
        1.41,
        cab.position[2] + fwdZ * 0.56
      );

      autoWalkGoalRef.current = null;
      dollyTransitionRef.current = {
        kind: "enter",
        gameId: enteringGameId,
        startPos: standingPos,
        startYaw: yawRef.current,
        startPitch: pitchRef.current,
        endPos: crtApproachPos,
        endYaw: cab.vantageYaw,
        endPitch: -0.02,
        elapsed: 0,
        duration: reducedMotion ? 0 : 0.36,
        finished: false,
      };
      return;
    }

    const cancelledMidEnter =
      prevEntering !== null &&
      enteringGameId === null &&
      activePlayGameId === null;
    const exitedActivePlay =
      prevActivePlay !== null &&
      activePlayGameId === null &&
      enteringGameId === null;

    if ((cancelledMidEnter || exitedActivePlay) && savedPlayReturnRef.current) {
      const ret = savedPlayReturnRef.current;
      savedPlayReturnRef.current = null;
      dollyTransitionRef.current = {
        kind: "exit",
        startPos: posRef.current.clone(),
        startYaw: yawRef.current,
        startPitch: pitchRef.current,
        endPos: ret.pos.clone(),
        endYaw: ret.yaw,
        endPitch: ret.pitch,
        elapsed: 0,
        duration: reducedMotion ? 0 : 0.32,
        finished: false,
      };
    }
  }, [enteringGameId, activePlayGameId, cabinets, reducedMotion]);

  // Handle optional Pointer Lock toggle button
  useEffect(() => {
    if (pointerLockRequestNonce === 0 || mode !== "walk" || controlsSuspended)
      return;
    const el = gl.domElement;
    if (document.pointerLockElement === el) {
      document.exitPointerLock();
    } else if (el.requestPointerLock) {
      el.requestPointerLock();
    }
  }, [pointerLockRequestNonce, mode, controlsSuspended, gl.domElement]);

  // Keyboard, mouse drag, pointer lock, and hero parallax listeners
  useEffect(() => {
    const keys = keysRef.current;
    const mobile = mobileControlsRef.current;

    if (controlsSuspended) {
      keys.clear();
      draggingRef.current = false;
      mobile.forward = false;
      mobile.backward = false;
      mobile.turnLeft = false;
      mobile.turnRight = false;
      return;
    }

    const domElement = gl.domElement;

    const handleKeyDown = (event: KeyboardEvent) => {
      const code = event.code;
      keysRef.current.add(code);
      if (
        code === "KeyW" ||
        code === "KeyA" ||
        code === "KeyS" ||
        code === "KeyD" ||
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight"
      ) {
        if (mode === "walk") {
          autoWalkGoalRef.current = null;
        }
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      keysRef.current.delete(event.code);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (mode !== "walk") return;
      draggingRef.current = true;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
    };

    const handlePointerUp = () => {
      draggingRef.current = false;
    };

    const handleWindowMouseMove = (event: MouseEvent) => {
      if (mode === "hero") {
        const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        mouseParallaxRef.current = { x: nx, y: ny };
        return;
      }

      if (document.pointerLockElement === domElement) {
        targetYawRef.current -= event.movementX * 0.0024;
        targetPitchRef.current = Math.max(
          -MAX_PITCH,
          Math.min(MAX_PITCH, targetPitchRef.current - event.movementY * 0.002)
        );
        return;
      }

      if (draggingRef.current) {
        const dx = event.clientX - lastPointerRef.current.x;
        const dy = event.clientY - lastPointerRef.current.y;
        lastPointerRef.current = { x: event.clientX, y: event.clientY };

        targetYawRef.current -= dx * 0.0042;
        targetPitchRef.current = Math.max(
          -MAX_PITCH,
          Math.min(MAX_PITCH, targetPitchRef.current - dy * 0.0032)
        );
      }
    };

    const handlePointerLockChange = () => {
      onPointerLockChange(document.pointerLockElement === domElement);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("mousemove", handleWindowMouseMove);
    window.addEventListener("pointerup", handlePointerUp);
    domElement.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("pointerlockchange", handlePointerLockChange);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("mousemove", handleWindowMouseMove);
      window.removeEventListener("pointerup", handlePointerUp);
      domElement.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
    };
  }, [gl.domElement, mode, controlsSuspended, mobileControlsRef, onPointerLockChange]);

  useFrame((state, delta) => {
    if (state.camera.rotation.order !== "YXZ") {
      state.camera.rotation.order = "YXZ";
    }
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (mode === "hero") {
      const heroBaseX = HERO_CAMERA_POSE.position[0];
      const heroBaseY = HERO_CAMERA_POSE.position[1];
      const heroBaseZ = HERO_CAMERA_POSE.position[2];

      const idleBreathY = reducedMotion ? 0 : Math.sin(t * 1.1) * 0.025;
      const px = reducedMotion ? 0 : mouseParallaxRef.current.x * 0.08;
      const py = reducedMotion ? 0 : mouseParallaxRef.current.y * -0.04;
      const lookOffsetX = reducedMotion ? 0 : mouseParallaxRef.current.x * 0.9;
      const lookOffsetY = reducedMotion ? 0 : mouseParallaxRef.current.y * -0.45;

      const lerpFactor = 1 - Math.exp(-dt * 4.5);
      posRef.current.x = THREE.MathUtils.lerp(
        posRef.current.x,
        heroBaseX + px,
        lerpFactor
      );
      posRef.current.y = THREE.MathUtils.lerp(
        posRef.current.y,
        heroBaseY + idleBreathY + py,
        lerpFactor
      );
      posRef.current.z = THREE.MathUtils.lerp(
        posRef.current.z,
        heroBaseZ,
        lerpFactor
      );

      state.camera.position.copy(posRef.current);
      state.camera.lookAt(
        HERO_CAMERA_POSE.target[0] + lookOffsetX,
        HERO_CAMERA_POSE.target[1] + lookOffsetY,
        HERO_CAMERA_POSE.target[2]
      );
      return;
    }

    // Handle active enter/exit dolly transition
    const dolly = dollyTransitionRef.current;
    if (dolly && !dolly.finished) {
      dolly.elapsed = dolly.duration <= 0 ? 1 : dolly.elapsed + dt;
      const rawT =
        dolly.duration <= 0 ? 1 : Math.min(1, dolly.elapsed / dolly.duration);
      const eased =
        dolly.kind === "enter"
          ? rawT * rawT * (3 - 2 * rawT)
          : 1 - Math.pow(1 - rawT, 3);

      posRef.current.lerpVectors(dolly.startPos, dolly.endPos, eased);
      const yawDelta = Math.atan2(
        Math.sin(dolly.endYaw - dolly.startYaw),
        Math.cos(dolly.endYaw - dolly.startYaw)
      );
      yawRef.current = dolly.startYaw + yawDelta * eased;
      targetYawRef.current = yawRef.current;
      pitchRef.current = THREE.MathUtils.lerp(
        dolly.startPitch,
        dolly.endPitch,
        eased
      );
      targetPitchRef.current = pitchRef.current;

      state.camera.position.copy(posRef.current);
      eulerRef.current.set(pitchRef.current, yawRef.current, 0, "YXZ");
      state.camera.quaternion.setFromEuler(eulerRef.current);

      if (rawT >= 1) {
        dolly.finished = true;
        if (dolly.kind === "enter" && dolly.gameId) {
          onDollyInComplete(dolly.gameId);
        } else if (dolly.kind === "exit") {
          dollyTransitionRef.current = null;
        }
      }
      return;
    }

    if (controlsSuspended) {
      return;
    }

    // Walk mode
    const keys = keysRef.current;
    const mobile = mobileControlsRef.current;

    if (keys.has("KeyQ") || mobile.turnLeft) {
      targetYawRef.current += dt * 1.8;
    }
    if (!keys.has("KeyE") && mobile.turnRight) {
      targetYawRef.current -= dt * 1.8;
    }

    // Auto-walk goal interpolation
    if (autoWalkGoalRef.current) {
      const goal = autoWalkGoalRef.current;
      const posAlpha = 1 - Math.exp(-dt * 4.5);
      posRef.current.lerp(goal.pos, posAlpha);

      const yawDiff = Math.atan2(
        Math.sin(goal.yaw - targetYawRef.current),
        Math.cos(goal.yaw - targetYawRef.current)
      );
      targetYawRef.current += yawDiff * (1 - Math.exp(-dt * 5.6));
      targetPitchRef.current = THREE.MathUtils.lerp(
        targetPitchRef.current,
        goal.pitch,
        1 - Math.exp(-dt * 5.6)
      );

      if (posRef.current.distanceTo(goal.pos) < 0.05 && Math.abs(yawDiff) < 0.04) {
        posRef.current.copy(goal.pos);
        targetYawRef.current = goal.yaw;
        targetPitchRef.current = goal.pitch;
        autoWalkGoalRef.current = null;
        onWalkTargetArrived();
      }
    }

    // Manual WASD / Arrow movement
    let moveZ = 0;
    let moveX = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp") || mobile.forward) moveZ += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown") || mobile.backward) moveZ -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) moveX += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) moveX -= 1;

    const isMoving = moveZ !== 0 || moveX !== 0;

    if (isMoving) {
      const sinY = Math.sin(yawRef.current);
      const cosY = Math.cos(yawRef.current);

      forwardVecRef.current.set(-sinY, 0, -cosY);
      rightVecRef.current.set(cosY, 0, -sinY);

      const moveVec = moveScratchRef.current
        .set(0, 0, 0)
        .addScaledVector(forwardVecRef.current, moveZ)
        .addScaledVector(rightVecRef.current, moveX);

      if (moveVec.lengthSq() > 0) {
        moveVec.normalize().multiplyScalar(WALK_SPEED * dt);
        posRef.current.add(moveVec);
      }
    }

    // Strict corridor collision clamping
    posRef.current.x = Math.max(
      CORRIDOR_BOUNDS.walkMinX,
      Math.min(CORRIDOR_BOUNDS.walkMaxX, posRef.current.x)
    );
    posRef.current.z = Math.max(
      CORRIDOR_BOUNDS.walkMinZ,
      Math.min(CORRIDOR_BOUNDS.walkMaxZ, posRef.current.z)
    );

    const rotAlpha = 1 - Math.exp(-dt * 14);
    yawRef.current += (targetYawRef.current - yawRef.current) * rotAlpha;
    pitchRef.current += (targetPitchRef.current - pitchRef.current) * rotAlpha;

    const headBob =
      isMoving && !reducedMotion ? Math.sin(t * 9.5) * 0.022 : 0;

    state.camera.position.set(
      posRef.current.x,
      CORRIDOR_BOUNDS.eyeHeight + headBob,
      posRef.current.z
    );

    eulerRef.current.set(pitchRef.current, yawRef.current, 0, "YXZ");
    state.camera.quaternion.setFromEuler(eulerRef.current);

    // Proximity & facing check for cabinet prompt
    camForwardRef.current.set(0, 0, -1).applyQuaternion(state.camera.quaternion);
    camForwardRef.current.y = 0;
    camForwardRef.current.normalize();

    let bestId: GameId | null = null;
    let bestScore = Infinity;

    for (const cab of cabinets) {
      const dx = cab.position[0] - posRef.current.x;
      const dz = cab.position[2] - posRef.current.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= 2.45) {
        toCabinetRef.current.set(dx, 0, dz).normalize();
        const dot = camForwardRef.current.dot(toCabinetRef.current);
        if (dot > 0.42 && dist < bestScore) {
          bestScore = dist;
          bestId = cab.game.id;
        }
      }
    }

    if (bestId !== lastNearestRef.current) {
      lastNearestRef.current = bestId;
      onNearestCabinetChange(bestId);
    }
  });

  return null;
}
