"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { GameMetadata } from "@/games/types/game";
import { soundService } from "@/services/audio/soundService";
import { createMarqueeTexture } from "@/three/materials/marqueeTextures";

export interface ScreenProjectionRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface CabinetPlayPovProps {
  game: GameMetadata;
  reducedMotion: boolean;
  onProjectionUpdate: (rect: ScreenProjectionRect) => void;
  onContextLost?: () => void;
}

// Monitor opening dimensions at Z = 0.0 (centered slightly above origin)
const SCREEN_LEFT = -0.78;
const SCREEN_RIGHT = 0.78;
const SCREEN_TOP = 0.63;
const SCREEN_BOTTOM = -0.51;
const SCREEN_CENTER_Y = (SCREEN_TOP + SCREEN_BOTTOM) * 0.5; // +0.06

const CAMERA_FOV_DEG = 38;
const CAMERA_Y = 0.05;
const CAMERA_START_Z = 3.55;

interface DeckButtonSpec {
  id: string;
  label: string;
  keyCode: string;
  keyName: string;
  x: number;
  z: number;
  color: string;
}

const DECK_BUTTONS: readonly DeckButtonSpec[] = [
  {
    id: "action",
    label: "ACT",
    keyCode: "Space",
    keyName: " ",
    x: 0.14,
    z: 0.02,
    color: "#00E5FF",
  },
  {
    id: "select",
    label: "SEL",
    keyCode: "Enter",
    keyName: "Enter",
    x: 0.3,
    z: -0.02,
    color: "#FF4FA3",
  },
  {
    id: "alt",
    label: "ALT",
    keyCode: "KeyZ",
    keyName: "z",
    x: 0.46,
    z: 0.02,
    color: "#9B5CFF",
  },
  {
    id: "reset",
    label: "RST",
    keyCode: "KeyR",
    keyName: "r",
    x: 0.3,
    z: 0.11,
    color: "#FBBF24",
  },
];

function createControlDeckTexture(accentColor: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#121528";
    ctx.fillRect(0, 0, 512, 192);

    // Subtle carbon/brushed micro-grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
    ctx.lineWidth = 1;
    for (let x = 0; x < 512; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 192);
      ctx.stroke();
    }
    for (let y = 0; y < 192; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Accent racing stripe
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, 18);
    ctx.lineTo(496, 18);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10, 10, 492, 172);

    // Subtle 1P / ARCADEVERSE markings
    ctx.fillStyle = "rgba(226, 232, 240, 0.55)";
    ctx.font = "bold 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText("1P // ARCADEVERSE", 256, 39);

    ctx.font = "bold 12px monospace";
    ctx.fillStyle = "rgba(0, 229, 255, 0.7)";
    ctx.fillText("MOVE [WASD / ARROWS]", 132, 168);

    ctx.fillStyle = "rgba(255, 79, 163, 0.72)";
    ctx.fillText("ACT [SPACE]   RST [R]", 366, 168);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSlopedBezelGeometry(): {
  topGeo: THREE.BufferGeometry;
  bottomGeo: THREE.BufferGeometry;
  leftGeo: THREE.BufferGeometry;
  rightGeo: THREE.BufferGeometry;
} {
  // Quad strip builder connecting inner (z=0) to outer flared bezel opening (z=0.26)
  const buildQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number]
  ) => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array([
      ...p0,
      ...p1,
      ...p2,
      ...p0,
      ...p2,
      ...p3,
    ]);
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    return geo;
  };

  const outL = -0.89;
  const outR = 0.89;
  const outT = 0.71;
  const outB = -0.59;
  const outZ = 0.25;

  return {
    topGeo: buildQuad(
      [outL, outT, outZ],
      [SCREEN_LEFT, SCREEN_TOP, 0],
      [SCREEN_RIGHT, SCREEN_TOP, 0],
      [outR, outT, outZ]
    ),
    bottomGeo: buildQuad(
      [SCREEN_LEFT, SCREEN_BOTTOM, 0],
      [outL, outB, outZ],
      [outR, outB, outZ],
      [SCREEN_RIGHT, SCREEN_BOTTOM, 0]
    ),
    leftGeo: buildQuad(
      [outL, outT, outZ],
      [outL, outB, outZ],
      [SCREEN_LEFT, SCREEN_BOTTOM, 0],
      [SCREEN_LEFT, SCREEN_TOP, 0]
    ),
    rightGeo: buildQuad(
      [SCREEN_RIGHT, SCREEN_TOP, 0],
      [SCREEN_RIGHT, SCREEN_BOTTOM, 0],
      [outR, outB, outZ],
      [outR, outT, outZ]
    ),
  };
}

function dispatchSyntheticKey(keyCode: string, keyName: string) {
  window.dispatchEvent(
    new KeyboardEvent("keydown", { code: keyCode, key: keyName, bubbles: true })
  );
  window.setTimeout(() => {
    window.dispatchEvent(
      new KeyboardEvent("keyup", { code: keyCode, key: keyName, bubbles: true })
    );
  }, 110);
}

interface CabinetRigProps {
  game: GameMetadata;
  reducedMotion: boolean;
  onProjectionUpdate: (rect: ScreenProjectionRect) => void;
}

function CabinetRig({
  game,
  reducedMotion,
  onProjectionUpdate,
}: CabinetRigProps) {
  const { size, camera } = useThree();

  const joystickPivotRef = useRef<THREE.Group>(null);
  const buttonMeshRefs = useRef<(THREE.Group | null)[]>([]);
  const buttonMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const syntheticPressedRef = useRef<Set<string>>(new Set());

  // Dolly-in animation state (tracked in refs — zero per-frame React state)
  const animElapsedRef = useRef(0);
  const animDoneRef = useRef(reducedMotion);
  const lastSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const tlVecRef = useRef(new THREE.Vector3(SCREEN_LEFT, SCREEN_TOP, 0));
  const brVecRef = useRef(new THREE.Vector3(SCREEN_RIGHT, SCREEN_BOTTOM, 0));

  const marqueeHandle = useMemo(() => createMarqueeTexture(game), [game]);
  const deckTexture = useMemo(
    () => createControlDeckTexture(game.accentColor),
    [game.accentColor]
  );
  const bezelGeos = useMemo(() => createSlopedBezelGeometry(), []);

  useEffect(() => {
    return () => {
      marqueeHandle.dispose();
      deckTexture.dispose();
      bezelGeos.topGeo.dispose();
      bezelGeos.bottomGeo.dispose();
      bezelGeos.leftGeo.dispose();
      bezelGeos.rightGeo.dispose();
      document.body.style.cursor = "auto";
    };
  }, [marqueeHandle, deckTexture, bezelGeos]);

  // Keyboard listeners driving live 3D joystick + 3D buttons
  useEffect(() => {
    const pressed = pressedKeysRef.current;
    const handleKeyDown = (event: KeyboardEvent) => {
      pressed.add(event.code);
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      pressed.delete(event.code);
    };
    const handleBlur = () => {
      pressed.clear();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const aspect = size.width / Math.max(1, size.height);
    const targetZ = Math.max(2.74, 3.12 / Math.max(0.75, aspect));

    const sizeChanged =
      lastSizeRef.current.w !== size.width ||
      lastSizeRef.current.h !== size.height;

    if (sizeChanged) {
      lastSizeRef.current = { w: size.width, h: size.height };
    }

    // Smooth ~550ms cubic ease-out dolly-in (instant when reducedMotion is enabled)
    if (!animDoneRef.current) {
      if (reducedMotion) {
        animElapsedRef.current = 0.55;
        animDoneRef.current = true;
        state.camera.position.set(0, CAMERA_Y, targetZ);
      } else {
        animElapsedRef.current = Math.min(0.55, animElapsedRef.current + dt);
        const progress = animElapsedRef.current / 0.55;
        const eased = 1 - Math.pow(1 - progress, 3);
        const currentZ = THREE.MathUtils.lerp(CAMERA_START_Z, targetZ, eased);
        state.camera.position.set(0, CAMERA_Y, currentZ);
        if (progress >= 1) {
          animDoneRef.current = true;
        }
      }
      state.camera.lookAt(0, SCREEN_CENTER_Y - 0.05, 0);
      state.camera.updateMatrixWorld();
    } else if (sizeChanged) {
      state.camera.position.set(0, CAMERA_Y, targetZ);
      state.camera.lookAt(0, SCREEN_CENTER_Y - 0.05, 0);
      state.camera.updateMatrixWorld();
    }

    // Project exact world corners ONLY while animating or resizing
    if (!animDoneRef.current || sizeChanged || animElapsedRef.current <= 0.56) {
      tlVecRef.current.set(SCREEN_LEFT, SCREEN_TOP, 0).project(camera);
      brVecRef.current.set(SCREEN_RIGHT, SCREEN_BOTTOM, 0).project(camera);

      const left = (tlVecRef.current.x * 0.5 + 0.5) * size.width;
      const top = (-tlVecRef.current.y * 0.5 + 0.5) * size.height;
      const right = (brVecRef.current.x * 0.5 + 0.5) * size.width;
      const bottom = (-brVecRef.current.y * 0.5 + 0.5) * size.height;

      onProjectionUpdate({
        left,
        top,
        width: Math.max(120, right - left),
        height: Math.max(120, bottom - top),
      });

      if (animDoneRef.current && animElapsedRef.current <= 0.56) {
        animElapsedRef.current = 1.0;
      }
    }

    // Live 3D joystick physics tilt (WASD + Arrows)
    const keys = pressedKeysRef.current;
    const tiltX =
      (keys.has("KeyS") || keys.has("ArrowDown") ? 0.34 : 0) -
      (keys.has("KeyW") || keys.has("ArrowUp") ? 0.34 : 0);
    const tiltZ =
      (keys.has("KeyA") || keys.has("ArrowLeft") ? 0.34 : 0) -
      (keys.has("KeyD") || keys.has("ArrowRight") ? 0.34 : 0);

    if (joystickPivotRef.current) {
      const stickFactor = reducedMotion ? 1 : 1 - Math.exp(-dt * 24);
      joystickPivotRef.current.rotation.x = THREE.MathUtils.lerp(
        joystickPivotRef.current.rotation.x,
        tiltX,
        stickFactor
      );
      joystickPivotRef.current.rotation.z = THREE.MathUtils.lerp(
        joystickPivotRef.current.rotation.z,
        tiltZ,
        stickFactor
      );
    }

    // Live 3D arcade push-buttons depression & emissive glow boost
    DECK_BUTTONS.forEach((btn, idx) => {
      const meshGroup = buttonMeshRefs.current[idx];
      const mat = buttonMatRefs.current[idx];
      const isAlt = btn.keyCode === "KeyZ" && keys.has("KeyX");
      const isEnterAction = btn.keyCode === "Space" && keys.has("Enter");
      const syntheticActive = syntheticPressedRef.current.has(btn.id);
      const isPressed =
        keys.has(btn.keyCode) || isAlt || isEnterAction || syntheticActive;

      if (meshGroup) {
        const targetY = isPressed ? -0.014 : 0;
        const btnFactor = reducedMotion ? 1 : 1 - Math.exp(-dt * 28);
        meshGroup.position.y = THREE.MathUtils.lerp(
          meshGroup.position.y,
          targetY,
          btnFactor
        );
      }

      if (mat) {
        mat.emissiveIntensity = isPressed ? 2.1 : 0.95;
      }
    });
  });

  function handleButtonClick(
    event: ThreeEvent<MouseEvent>,
    btn: DeckButtonSpec
  ) {
    event.stopPropagation();
    syntheticPressedRef.current.add(btn.id);
    window.setTimeout(() => {
      syntheticPressedRef.current.delete(btn.id);
    }, 140);
    soundService.playClick();
    dispatchSyntheticKey(btn.keyCode, btn.keyName);
  }

  const accent = game.accentColor;
  const secondary = game.cabinetPlacement.secondaryGlow;

  return (
    <group>
      {/* Lighting Rig tuned for 60 FPS specular cabinet framing */}
      <ambientLight intensity={0.42} color="#1e2444" />
      <directionalLight position={[0, 2.8, 3.6]} intensity={1.3} color="#e2ecff" />
      <pointLight
        position={[-1.4, 0.4, 1.8]}
        color={accent}
        intensity={4.5}
        distance={6}
        decay={2}
      />
      <pointLight
        position={[1.4, -0.2, 1.8]}
        color={secondary}
        intensity={3.5}
        distance={6}
        decay={2}
      />

      {/* Dark CRT Screen Backing Plate (behind live overlay opening) */}
      <mesh position={[0, SCREEN_CENTER_Y, -0.015]}>
        <planeGeometry args={[1.6, 1.18]} />
        <meshBasicMaterial color="#03050e" />
      </mesh>

      {/* Subtle Inner Bevel Glow Trim Framing Z = 0.0 */}
      <mesh position={[0, SCREEN_TOP + 0.006, 0.008]}>
        <boxGeometry args={[1.58, 0.01, 0.01]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      <mesh position={[0, SCREEN_BOTTOM - 0.006, 0.008]}>
        <boxGeometry args={[1.58, 0.01, 0.01]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>

      {/* Deep Recessed Matte-Charcoal CRT Bezel Cavity (Z = 0.0 to +0.25) */}
      <mesh geometry={bezelGeos.topGeo}>
        <meshStandardMaterial color="#121422" roughness={0.62} metalness={0.32} />
      </mesh>
      <mesh geometry={bezelGeos.bottomGeo}>
        <meshStandardMaterial color="#121422" roughness={0.62} metalness={0.32} />
      </mesh>
      <mesh geometry={bezelGeos.leftGeo}>
        <meshStandardMaterial color="#101220" roughness={0.65} metalness={0.32} />
      </mesh>
      <mesh geometry={bezelGeos.rightGeo}>
        <meshStandardMaterial color="#101220" roughness={0.65} metalness={0.32} />
      </mesh>

      {/* Deep Angled Left & Right Cabinet Side Cheeks + Neon T-Molding */}
      <group position={[-0.93, 0.1, 0.16]}>
        <mesh>
          <boxGeometry args={[0.09, 2.35, 0.96]} />
          <meshStandardMaterial color="#191e34" roughness={0.4} metalness={0.55} />
        </mesh>
        <mesh position={[0.048, 0, 0.46]}>
          <boxGeometry args={[0.016, 2.28, 0.024]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      </group>

      <group position={[0.93, 0.1, 0.16]}>
        <mesh>
          <boxGeometry args={[0.09, 2.35, 0.96]} />
          <meshStandardMaterial color="#191e34" roughness={0.4} metalness={0.55} />
        </mesh>
        <mesh position={[-0.048, 0, 0.46]}>
          <boxGeometry args={[0.016, 2.28, 0.024]} />
          <meshBasicMaterial color={secondary} toneMapped={false} />
        </mesh>
      </group>

      {/* Overhanging Backlit Top Marquee Hood */}
      <group position={[0, 0.79, 0.3]} rotation={[0.22, 0, 0]}>
        <mesh position={[0, 0, -0.09]}>
          <boxGeometry args={[1.8, 0.27, 0.28]} />
          <meshStandardMaterial color="#15192d" roughness={0.38} metalness={0.55} />
        </mesh>
        {/* Backlit marquee graphic */}
        <mesh position={[0, 0, 0.055]}>
          <planeGeometry args={[1.66, 0.22]} />
          <meshBasicMaterial map={marqueeHandle.texture} toneMapped={false} />
        </mesh>
        {/* Hood top accent strip */}
        <mesh position={[0, 0.125, 0.058]}>
          <boxGeometry args={[1.76, 0.016, 0.016]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      </group>

      {/* Lower Front Apron Under Control Deck */}
      <mesh position={[0, -0.94, 0.26]}>
        <boxGeometry args={[1.78, 0.56, 0.42]} />
        <meshStandardMaterial color="#121629" roughness={0.45} metalness={0.5} />
      </mesh>

      {/* Protruding Slanted 3D Control Deck (angled forward toward player) */}
      <group position={[0, -0.63, 0.36]} rotation={[0.28, 0, 0]}>
        {/* Main deck chassis */}
        <mesh>
          <boxGeometry args={[1.78, 0.1, 0.46]} />
          <meshStandardMaterial
            map={deckTexture}
            color="#d8e2ff"
            roughness={0.34}
            metalness={0.45}
          />
        </mesh>

        {/* Glowing front edge trim */}
        <mesh position={[0, 0.048, 0.225]}>
          <boxGeometry args={[1.74, 0.012, 0.014]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>

        {/* ===== LIVE REACTIVE 3D JOYSTICK (LEFT SIDE) ===== */}
        <group position={[-0.42, 0.052, 0.02]}>
          {/* Dust washer */}
          <mesh>
            <cylinderGeometry args={[0.052, 0.06, 0.012, 24]} />
            <meshStandardMaterial color="#0b0d18" roughness={0.35} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.007, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.036, 0.046, 24]} />
            <meshBasicMaterial color={accent} toneMapped={false} />
          </mesh>

          {/* Tilting shaft + illuminated ball top */}
          <group ref={joystickPivotRef}>
            <mesh position={[0, 0.058, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.116, 16]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.18} metalness={0.92} />
            </mesh>
            <mesh position={[0, 0.122, 0]}>
              <sphereGeometry args={[0.038, 24, 24]} />
              <meshStandardMaterial
                color={accent}
                emissive={accent}
                emissiveIntensity={0.85}
                roughness={0.15}
                metalness={0.25}
              />
            </mesh>
          </group>
        </group>

        {/* ===== LIVE REACTIVE & CLICKABLE 3D ARCADE BUTTONS (RIGHT SIDE) ===== */}
        {DECK_BUTTONS.map((btn, idx) => (
          <group key={btn.id} position={[btn.x, 0.052, btn.z]}>
            {/* Outer dark bezel collar */}
            <mesh>
              <cylinderGeometry args={[0.042, 0.047, 0.014, 24]} />
              <meshStandardMaterial color="#0b0d18" roughness={0.38} metalness={0.72} />
            </mesh>

            {/* Depressing glowing plunger */}
            <group
              ref={(el) => {
                buttonMeshRefs.current[idx] = el;
              }}
              onPointerOver={(event) => {
                event.stopPropagation();
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={(event) => {
                event.stopPropagation();
                document.body.style.cursor = "auto";
              }}
              onClick={(event) => handleButtonClick(event, btn)}
            >
              <mesh position={[0, 0.012, 0]}>
                <cylinderGeometry args={[0.033, 0.034, 0.022, 24]} />
                <meshStandardMaterial
                  ref={(el) => {
                    buttonMatRefs.current[idx] = el;
                  }}
                  color={btn.color}
                  emissive={btn.color}
                  emissiveIntensity={0.95}
                  roughness={0.22}
                  metalness={0.2}
                />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}

export function CabinetPlayPov({
  game,
  reducedMotion,
  onProjectionUpdate,
  onContextLost,
}: CabinetPlayPovProps) {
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
      dpr={[1, 1.25]}
      camera={{
        fov: CAMERA_FOV_DEG,
        near: 0.1,
        far: 30,
        position: [0, CAMERA_Y, CAMERA_START_Z],
      }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        failIfMajorPerformanceCaveat: false,
      }}
      onCreated={({ gl }) => {
        cleanupRef.current?.();
        const canvas = gl.domElement;
        const handleLost = (event: Event) => {
          event.preventDefault();
          if (!mountedRef.current) return;
          onContextLost?.();
        };
        canvas.addEventListener("webglcontextlost", handleLost);
        cleanupRef.current = () => {
          canvas.removeEventListener("webglcontextlost", handleLost);
        };
      }}
      className="h-full w-full"
    >
      <color attach="background" args={["#060711"]} />
      <CabinetRig
        game={game}
        reducedMotion={reducedMotion}
        onProjectionUpdate={onProjectionUpdate}
      />
    </Canvas>
  );
}

export default CabinetPlayPov;
