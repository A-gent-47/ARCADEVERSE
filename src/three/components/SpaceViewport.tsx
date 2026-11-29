"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { VisualQuality } from "@/store/settingsStore";
import { CORRIDOR_BOUNDS } from "@/three/layout/corridorLayout";

interface SpaceViewportProps {
  visualQuality: VisualQuality;
  reducedMotion: boolean;
}

const STEPS_BY_QUALITY: Record<VisualQuality, number> = {
  high: 130,
  medium: 96,
  low: 68,
};

function createWindowGlassSheenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "rgba(255, 224, 185, 0.22)");
    grad.addColorStop(0.22, "rgba(255, 224, 185, 0)");
    grad.addColorStop(0.78, "rgba(180, 225, 255, 0)");
    grad.addColorStop(1, "rgba(180, 225, 255, 0.18)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

const GARGANTUA_VERTEX_SHADER = `
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const GARGANTUA_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec3 uBhCenter;
  uniform float uRs;
  uniform int uMaxSteps;
  uniform float uReducedMotion;
  varying vec3 vWorldPos;

  /* ========== HASH & NOISE ========== */
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float valNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm4(vec2 p) {
    float v = 0.0, a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * valNoise(p);
      p = rot * p * 2.04 + vec2(17.1, 31.7);
      a *= 0.48;
    }
    return v;
  }

  /* ========== DISK FRAME ROTATIONS ========== */
  /* Pitch +0.135 rad (~7.7 deg) around X, then roll -0.16 rad (~-9 deg) around Z */
  vec3 toDiskFrame(vec3 v) {
    float cx = 0.99089, sx = 0.13474;
    vec3 r1 = vec3(v.x, v.y * cx - v.z * sx, v.y * sx + v.z * cx);
    float cz = 0.98723, sz = -0.15932;
    return vec3(r1.x * cz - r1.y * sz, r1.x * sz + r1.y * cz, r1.z);
  }

  vec3 fromDiskFrame(vec3 v) {
    float cz = 0.98723, sz = 0.15932;
    vec3 r1 = vec3(v.x * cz - v.y * sz, v.x * sz + v.y * cz, v.z);
    float cx = 0.99089, sx = -0.13474;
    return vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);
  }

  /* ========== TWO-PHASE CROSS-FADED KEPLERIAN FBM ========== */
  float diskFilaments(float diskR, float angle, float phase) {
    float omega = 1.6 * pow(1.85 / diskR, 1.35);
    float shearedAngle = angle + omega * phase * 42.0;
    vec2 uv = vec2(
      (diskR - 1.85) / (6.2 - 1.85) * 10.0,
      shearedAngle * (1.5 + (diskR - 1.85) / (6.2 - 1.85) * 3.5)
    );
    float n1 = fbm4(uv);
    float n2 = fbm4(uv * 2.1 + vec2(4.3, 7.8));
    float lanes = 0.45 + 0.55 * sin(diskR * 7.5 + n1 * 4.5);
    return pow(clamp((n1 * 0.52 + n2 * 0.48) * lanes, 0.0, 1.0), 1.55);
  }

  vec4 sampleAccretionDisk(vec3 hit, vec3 rayDir, float time) {
    float diskR = length(hit.xz);
    float angle = atan(hit.z, hit.x);

    /* Radial edge envelope */
    float innerFade = smoothstep(1.85, 2.25, diskR);
    float outerFade = pow(smoothstep(6.2, 2.1, diskR), 1.65);
    float temp = pow(1.85 / diskR, 1.55);

    /* Two-phase cross-faded FBM */
    float p0 = fract(time * 0.055);
    float p1 = fract(time * 0.055 + 0.5);
    float w0 = 1.0 - abs(2.0 * p0 - 1.0);
    float w1 = 1.0 - abs(2.0 * p1 - 1.0);
    float filaments = (diskFilaments(diskR, angle, p0) * w0
                     + diskFilaments(diskR, angle, p1) * w1) / (w0 + w1);

    /* Relativistic Doppler beaming */
    vec3 orbDir = normalize(vec3(-hit.z, 0.0, hit.x));
    float beta = sqrt(0.5 / diskR);
    float doppler = clamp(1.0 / (1.0 - 0.52 * beta * dot(orbDir, rayDir)), 0.62, 1.68);
    float beam = pow(doppler, 1.55);

    /* Blackbody colour ramp */
    float heat = clamp(temp * (0.45 + 0.95 * filaments) * beam, 0.0, 2.2);
    vec3 ember       = vec3(0.35, 0.07, 0.01);
    vec3 fieryOrange = vec3(1.15, 0.42, 0.08);
    vec3 luminGold   = vec3(1.85, 1.18, 0.45);
    vec3 whiteCream  = vec3(2.9,  2.55, 2.1);

    vec3 col = mix(ember, fieryOrange, smoothstep(0.0, 0.5, heat));
    col = mix(col, luminGold, smoothstep(0.5, 1.2, heat));
    col = mix(col, whiteCream, smoothstep(1.2, 2.0, heat));

    /* Semi-transparent optical depth */
    float alpha = clamp(innerFade * outerFade * (0.28 + 0.68 * filaments), 0.0, 0.92);
    vec3 emission = col * innerFade * outerFade * (0.35 + 1.35 * filaments) * beam * 1.45;

    return vec4(emission, alpha);
  }

  /* ========== STARFIELD ========== */
  vec3 starLayer(vec3 dir, float scale, float threshold, float sizeScale) {
    vec3 p = dir * scale;
    vec3 cell = floor(p);
    vec3 f = fract(p) - 0.5;

    float rnd = hash31(cell);
    if (rnd < threshold) return vec3(0.0);

    vec3 jitter = vec3(
      hash31(cell + vec3(11.3, 0.0, 0.0)),
      hash31(cell + vec3(0.0, 27.1, 0.0)),
      hash31(cell + vec3(0.0, 0.0, 41.7))
    ) - 0.5;

    float dist = length(f - jitter * 0.52);
    float radius = (0.055 + 0.1 * fract(rnd * 37.3)) * sizeScale;
    float core = smoothstep(radius, 0.0, dist);
    core = pow(core, 1.8);

    float twinkle = 0.88 + 0.12 * sin(uTime * (1.4 + 2.2 * fract(rnd * 13.7)) + rnd * 62.8);
    float t = fract(rnd * 91.1);
    vec3 starCol = t < 0.52
      ? vec3(1.0, 1.0, 1.0)
      : t < 0.78
        ? vec3(0.8, 0.92, 1.0)
        : vec3(1.0, 0.93, 0.78);

    return starCol * core * twinkle * (1.2 + 1.8 * fract(rnd * 19.3));
  }

  vec3 sampleStarfield(vec3 skyDir) {
    vec3 space = vec3(0.004, 0.007, 0.018);

    float bandAxis = abs(dot(skyDir, normalize(vec3(0.28, 0.88, -0.38))));
    float bandMask = exp(-bandAxis * bandAxis / 0.12);
    float dustNoise = fbm4(skyDir.xy * 4.5 + skyDir.zy * 2.5);
    vec3 nebula = mix(vec3(0.006, 0.012, 0.028), vec3(0.018, 0.028, 0.05), dustNoise);
    space += nebula * bandMask * (0.35 + 0.55 * dustNoise) * 0.45;

    space += starLayer(skyDir, 72.0, 0.955, 1.2) * 1.4;
    space += starLayer(skyDir, 135.0, 0.945, 1.0) * 1.25;
    space += starLayer(skyDir, 215.0, 0.935, 0.85) * 0.95;
    space += starLayer(skyDir, 330.0, 0.92, 0.65) * 0.68;

    return space;
  }

  /* ========== ACES FILMIC TONE MAPPING ========== */
  vec3 aces(vec3 x) {
    return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  }

  /* ========== MAIN: VELOCITY-VERLET SCHWARZSCHILD RAYMARCHER ========== */
  void main() {
    vec3 rd = normalize(vWorldPos - cameraPosition);

    /* Normalised coordinates: pos in units of rs */
    vec3 ro = (cameraPosition - uBhCenter) / uRs;

    /* Transform to disk-local frame (disk on y = 0) */
    vec3 pos = toDiskFrame(ro);
    vec3 vel = toDiskFrame(rd);

    vec3 hVec = cross(pos, vel);
    float h2 = dot(hVec, hVec);

    vec3 accumColor = vec3(0.0);
    vec3 photonAccum = vec3(0.0);
    float transmittance = 1.0;
    bool captured = false;

    for (int i = 0; i < 140; i++) {
      if (i >= uMaxSteps) break;

      float r2 = dot(pos, pos);
      float r  = sqrt(r2);

      /* Event horizon capture */
      if (r < 1.03) { captured = true; break; }
      /* Escape */
      if (r > 32.0 && dot(pos, vel) > 0.0) break;

      /* Adaptive step */
      float dt = clamp(0.055 * r, 0.032, 0.42);

      /* Velocity-Verlet Schwarzschild geodesic (h2 conserved) */
      float r5 = r2 * r2 * r;
      vec3 acc = -1.5 * h2 * pos / r5;

      vec3 nextPos = pos + vel * dt + 0.5 * acc * dt * dt;

      float nr2 = dot(nextPos, nextPos);
      float nr  = sqrt(nr2);
      float nr5 = nr2 * nr2 * nr;
      vec3 nextAcc = -1.5 * h2 * nextPos / nr5;

      vec3 nextVel = vel + 0.5 * (acc + nextAcc) * dt;

      /* Analytic disk-plane crossing (y = 0) */
      if (pos.y * nextPos.y <= 0.0 && transmittance > 0.015) {
        float frac2 = abs(pos.y) / (abs(pos.y) + abs(nextPos.y) + 1e-6);
        vec3 hit = mix(pos, nextPos, frac2);
        float diskR = length(hit.xz);

        if (diskR > 1.85 && diskR < 6.2) {
          float time = uReducedMotion > 0.5 ? 1.5 : uTime;
          vec4 diskSample = sampleAccretionDisk(hit, normalize(vel), time);
          accumColor += transmittance * diskSample.rgb;
          transmittance *= (1.0 - diskSample.a);
          if (transmittance < 0.015) break;
        }
      }

      /* Hairline photon-sphere rim (grazing-tangent & transmittance-occluded) */
      float photonGlow = exp(-abs(r - 1.52) * 16.0) * dt * 0.14;
      float tangent = 1.0 - smoothstep(0.0, 0.32, abs(dot(normalize(pos), normalize(vel))));
      photonAccum += transmittance * photonGlow * tangent * vec3(1.6, 1.15, 0.65);

      pos = nextPos;
      vel = nextVel;
    }

    vec3 color = accumColor;

    if (!captured) {
      color += photonAccum;
      /* Rotate exit direction back to world space for starfield */
      vec3 worldExitDir = fromDiskFrame(normalize(vel));
      color += transmittance * sampleStarfield(worldExitDir);
    }
    /* If captured: pure pitch-black #000000 — no background added */

    /* ACES filmic + gamma */
    color = aces(max(color, vec3(0.0)));
    color = pow(color, vec3(1.0 / 2.2));

    gl_FragColor = vec4(color, 1.0);
  }
`;

const STANCHION_X = [-3.3, -1.65, 0, 1.65, 3.3] as const;

export function SpaceViewport({
  visualQuality,
  reducedMotion,
}: SpaceViewportProps) {
  const portalMeshRef = useRef<THREE.Mesh>(null);

  const glassSheenTexture = useMemo(() => createWindowGlassSheenTexture(), []);

  useEffect(() => {
    return () => {
      glassSheenTexture.dispose();
    };
  }, [glassSheenTexture]);

  const portalMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 1.5 },
        uBhCenter: { value: new THREE.Vector3(0, 2.25, -24.5) },
        uRs: { value: 1.38 },
        uMaxSteps: { value: STEPS_BY_QUALITY.high },
        uReducedMotion: { value: 0.0 },
      },
      vertexShader: GARGANTUA_VERTEX_SHADER,
      fragmentShader: GARGANTUA_FRAGMENT_SHADER,
      fog: false,
      depthWrite: true,
      transparent: false,
    });
  }, []);

  useEffect(() => {
    return () => {
      portalMaterial.dispose();
    };
  }, [portalMaterial]);

  useFrame((state) => {
    if (!portalMeshRef.current) return;
    const mat = portalMeshRef.current.material as THREE.ShaderMaterial;
    mat.uniforms.uTime.value = reducedMotion ? 1.5 : state.clock.elapsedTime;
    mat.uniforms.uMaxSteps.value = STEPS_BY_QUALITY[visualQuality];
    mat.uniforms.uReducedMotion.value = reducedMotion ? 1.0 : 0.0;
  });

  const roomWidth = CORRIDOR_BOUNDS.roomHalfWidth * 2; // 7.6
  const windowZ = CORRIDOR_BOUNDS.roomMinZ; // -8.7

  return (
    <group>
      {/* ==================== FULL-WIDTH PANORAMIC OBSERVATION DECK WINDOW (7.0 x 3.7 at Z = -8.7) ==================== */}
      {/* Top Bulkhead Header (Y: 3.9 to 4.4) */}
      <mesh position={[0, 4.15, windowZ]}>
        <boxGeometry args={[roomWidth, 0.5, 0.24]} />
        <meshStandardMaterial color="#3c4663" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[0, 3.9, windowZ + 0.08]} rotation={[0.45, 0, 0]}>
        <boxGeometry args={[7.08, 0.05, 0.07]} />
        <meshStandardMaterial color="#4b5778" roughness={0.32} metalness={0.82} />
      </mesh>

      {/* Bottom Bulkhead Sill (Y: 0 to 0.2) */}
      <mesh position={[0, 0.1, windowZ]}>
        <boxGeometry args={[roomWidth, 0.2, 0.28]} />
        <meshStandardMaterial color="#3c4663" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[0, 0.205, windowZ + 0.12]}>
        <boxGeometry args={[7.0, 0.01, 0.015]} />
        <meshBasicMaterial color="#ffbe76" toneMapped={false} />
      </mesh>

      {/* Left & Right Outer Perimeter Jambs (X: ±3.5 to ±3.8) */}
      <mesh position={[-3.65, 2.05, windowZ]}>
        <boxGeometry args={[0.3, 3.7, 0.26]} />
        <meshStandardMaterial color="#3c4663" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[3.65, 2.05, windowZ]}>
        <boxGeometry args={[0.3, 3.7, 0.26]} />
        <meshStandardMaterial color="#3c4663" roughness={0.38} metalness={0.78} />
      </mesh>

      {/* Low Brushed-Steel Observation Handrail (Y = 0.95, Z = -7.85) */}
      <group position={[0, 0, -7.85]}>
        {/* Main horizontal top handrail */}
        <mesh position={[0, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.024, 0.024, 7.0, 16]} />
          <meshStandardMaterial color="#4b556e" roughness={0.28} metalness={0.86} />
        </mesh>
        {/* Lower mid safety rail */}
        <mesh position={[0, 0.52, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 7.0, 12]} />
          <meshStandardMaterial color="#394259" roughness={0.34} metalness={0.82} />
        </mesh>
        {/* Slim vertical stanchions */}
        {STANCHION_X.map((sx) => (
          <group key={sx} position={[sx, 0, 0]}>
            <mesh position={[0, 0.475, 0]} castShadow>
              <cylinderGeometry args={[0.018, 0.022, 0.95, 12]} />
              <meshStandardMaterial color="#394259" roughness={0.32} metalness={0.82} />
            </mesh>
            <mesh position={[0, 0.015, 0]}>
              <cylinderGeometry args={[0.045, 0.05, 0.03, 14]} />
              <meshStandardMaterial color="#272e40" roughness={0.4} metalness={0.75} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Crystal-Clear Uninterrupted Observation Glass (opacity: 0.015, no mullions, no corner reticles) */}
      <mesh position={[0, 2.05, windowZ - 0.02]}>
        <planeGeometry args={[7.0, 3.7]} />
        <meshStandardMaterial
          map={glassSheenTexture}
          color="#ffe6c4"
          transparent
          opacity={0.015}
          roughness={0.05}
          metalness={0.18}
          depthWrite={false}
        />
      </mesh>

      {/* ==================== RAYMARCHED GARGANTUA BLACK HOLE SPACE PORTAL (Z = -9.1) ==================== */}
      <mesh
        ref={portalMeshRef}
        position={[0, 2.05, -9.1]}
        material={portalMaterial}
      >
        <planeGeometry args={[20, 12]} />
      </mesh>
    </group>
  );
}
