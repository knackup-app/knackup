"use client";

import { Html, Instance, Instances, OrbitControls, Sky } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { missions, type MissionId } from "@/content/missions";
import type { MissionStatus } from "@/store/progress";

/*
  Harbor Island in 3D. A dock road visits the 4 disaster stops and ends at the lighthouse.
  Every shape is built from simple geometry in code (no downloaded models, no copied art).
  World units: the island is about 22 x 18, the sea is flat at y = 0.
*/

type Statuses = Record<MissionId, MissionStatus>;

const STOPS: { id: MissionId; pos: [number, number] }[] = [
  { id: "crash", pos: [-6, 4] },
  { id: "bad-update", pos: [4, 3.2] },
  { id: "rush", pos: [-3, -2] },
  { id: "server-down", pos: [4.5, -4.5] },
];
const LIGHTHOUSE: [number, number] = [8.4, -8.6];

// Road control points; stops sit at indexes 1, 3, 5, 7 and the lighthouse at 9.
const ROAD: [number, number][] = [
  [-10, 6.5],
  STOPS[0].pos,
  [0, 5.2],
  STOPS[1].pos,
  [1.5, 0.6],
  STOPS[2].pos,
  [0.5, -4],
  STOPS[3].pos,
  [7, -6.6],
  LIGHTHOUSE,
];
const STOP_INDEX: Record<MissionId, number> = {
  crash: 1,
  "bad-update": 3,
  rush: 5,
  "server-down": 7,
};
const TOP = 0.55; // height of the grass

const ISLAND: [number, number][] = [
  [-12, 7.5],
  [-5, 9.5],
  [3, 8.6],
  [8.5, 6],
  [9, 0],
  [8.5, -4],
  [11, -8],
  [9.5, -11],
  [5.5, -9.5],
  [0, -7],
  [-5, -5.5],
  [-10, -2],
  [-12.5, 2.5],
];

// Low green hills [x, z, radius, height] and sea rocks [x, z, size], kept clear of the road.
const HILLS: [number, number, number, number][] = [
  [-9, 1.5, 2.2, 1.1],
  [-1.5, 7.2, 1.8, 0.7],
  [6.8, 0.5, 1.6, 0.9],
  [-6.5, -3.4, 1.5, 0.6],
];
const ROCKS: [number, number, number][] = [
  [-13.5, 5, 0.6],
  [11.5, -3, 0.5],
  [12, -10.5, 0.8],
  [-12, -3.5, 0.45],
  [2, 10.5, 0.5],
];

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const COLORS = {
  live: "#ffc23d",
  cleared: "#3cf0a0",
  locked: "#8a94a8",
};

function islandShape(scale = 1) {
  const pts = ISLAND.map(([x, z]) => new THREE.Vector2(x * scale, -z * scale));
  const shape = new THREE.Shape();
  shape.moveTo(pts[0].x, pts[0].y);
  shape.splineThru([...pts.slice(1), pts[0]]);
  return shape;
}

function Island() {
  const sand = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(islandShape(1), {
      depth: 0.9,
      bevelEnabled: true,
      bevelThickness: 0.3,
      bevelSize: 0.6,
      bevelSegments: 3,
      curveSegments: 48,
    });
    return g;
  }, []);
  const grass = useMemo(
    () =>
      new THREE.ExtrudeGeometry(islandShape(0.9), {
        depth: 0.2,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.25,
        bevelSegments: 2,
        curveSegments: 48,
      }),
    [],
  );
  const foam = useMemo(() => {
    const outer = islandShape(1.12);
    outer.holes.push(islandShape(1.02));
    return new THREE.ShapeGeometry(outer, 48);
  }, []);
  return (
    <group>
      <mesh geometry={sand} rotation-x={-Math.PI / 2} position-y={-0.75} receiveShadow>
        <meshStandardMaterial color="#e8c48a" roughness={0.95} />
      </mesh>
      <mesh geometry={grass} rotation-x={-Math.PI / 2} position-y={0.3} receiveShadow>
        <meshStandardMaterial color="#5aa752" roughness={0.9} />
      </mesh>
      <mesh geometry={foam} rotation-x={-Math.PI / 2} position-y={0.02}>
        <meshBasicMaterial color="#e9fbff" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      {HILLS.map(([x, z, r, h], i) => (
        <mesh
          key={i}
          position={[x, TOP - 0.05, z]}
          scale={[r, h, r * 0.8]}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color={i % 2 ? "#4f9a4a" : "#62ad55"}
            roughness={0.95}
            flatShading
          />
        </mesh>
      ))}
      {ROCKS.map(([x, z, r], i) => (
        <mesh key={i} position={[x, 0.1, z]} scale={r} rotation={[i, i * 2, 0]} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#8d8a83" roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Sea({ still }: { still: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(240, 240, 90, 90), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  useFrame((state) => {
    if (still || !ref.current) return;
    const t = state.clock.elapsedTime;
    const g = ref.current.geometry;
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const y = base[i * 3 + 1];
      pos.setZ(i, Math.sin(x * 0.35 + t * 1.1) * 0.12 + Math.cos(y * 0.28 + t * 0.8) * 0.1);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  });
  return (
    <mesh ref={ref} geometry={geo} rotation-x={-Math.PI / 2} position-y={-0.1} receiveShadow>
      <meshStandardMaterial color="#2a93b4" roughness={0.22} metalness={0.3} />
    </mesh>
  );
}

function useRoadCurve() {
  return useMemo(
    () => new THREE.CatmullRomCurve3(ROAD.map(([x, z]) => new THREE.Vector3(x, 0, z))),
    [],
  );
}

function Road({ curve, progress }: { curve: THREE.CatmullRomCurve3; progress: number }) {
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 240, 0.42, 8, false), [curve]);
  const dashes = useMemo(() => {
    const out: { p: THREE.Vector3; a: number; t: number }[] = [];
    for (let i = 0; i <= 90; i++) {
      const t = i / 90;
      const p = curve.getPoint(t);
      const d = curve.getTangent(t);
      out.push({ p, a: Math.atan2(d.x, d.z), t });
    }
    return out;
  }, [curve]);
  // A lamp every few metres, set off to the side of the road.
  const lamps = useMemo(() => {
    const out: { x: number; z: number }[] = [];
    for (let i = 1; i < 18; i++) {
      const t = i / 18;
      const p = curve.getPoint(t);
      const d = curve.getTangent(t);
      const side = i % 2 ? 1 : -1;
      const x = p.x + d.z * 0.75 * side;
      const z = p.z - d.x * 0.75 * side;
      const clear = STOPS.every((s) => Math.hypot(s.pos[0] - x, s.pos[1] - z) > 1.3);
      if (clear) out.push({ x, z });
    }
    return out;
  }, [curve]);
  return (
    <group>
      <mesh geometry={tube} scale={[1, 0.1, 1]} position-y={TOP + 0.02} receiveShadow>
        <meshStandardMaterial color="#2c3140" roughness={0.8} />
      </mesh>
      {lamps.map((l, i) => (
        <group key={i} position={[l.x, TOP, l.z]}>
          <mesh position-y={0.55}>
            <cylinderGeometry args={[0.03, 0.04, 1.1, 5]} />
            <meshStandardMaterial color="#1d2230" />
          </mesh>
          <mesh position-y={1.12}>
            <sphereGeometry args={[0.09, 10, 8]} />
            <meshBasicMaterial color="#ffd38a" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <Instances limit={dashes.length}>
        <boxGeometry args={[0.09, 0.03, 0.32]} />
        <meshBasicMaterial toneMapped={false} />
        {dashes.map((d, i) => (
          <Instance
            key={i}
            position={[d.p.x, TOP + 0.08, d.p.z]}
            rotation-y={d.a}
            color={d.t <= progress ? "#ffd36b" : "#6c7385"}
          />
        ))}
      </Instances>
    </group>
  );
}

function Box({
  p,
  s,
  c,
  r = 0,
  e,
}: {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  r?: number;
  e?: string;
}) {
  return (
    <mesh position={p} rotation-y={r} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial
        color={c}
        roughness={0.7}
        emissive={e ?? "#000000"}
        emissiveIntensity={e ? 2.2 : 0}
      />
    </mesh>
  );
}

const CONTAINER = ["#e84a5f", "#2f80ed", "#f2c94c", "#27ae60", "#9b51e0", "#f2994a"];

function Containers({ x, z, n, seed }: { x: number; z: number; n: number; seed: number }) {
  const rnd = seeded(seed);
  const items = Array.from({ length: n }, (_, i) => ({
    p: [
      x + (i % 3) * 0.75,
      TOP + 0.25 + Math.floor(i / 6) * 0.5,
      z + (Math.floor(i / 3) % 2) * 0.42,
    ] as [number, number, number],
    c: CONTAINER[Math.floor(rnd() * CONTAINER.length)],
  }));
  return (
    <Instances limit={n} castShadow receiveShadow>
      <boxGeometry args={[0.7, 0.48, 0.38]} />
      <meshStandardMaterial roughness={0.6} />
      {items.map((it, i) => (
        <Instance key={i} position={it.p} color={it.c} />
      ))}
    </Instances>
  );
}

function Crane({ x, z, r = 0 }: { x: number; z: number; r?: number }) {
  return (
    <group position={[x, TOP, z]} rotation-y={r}>
      <Box p={[-0.4, 1.3, 0]} s={[0.12, 2.6, 0.12]} c="#e84a5f" />
      <Box p={[0.4, 1.3, 0]} s={[0.12, 2.6, 0.12]} c="#e84a5f" />
      <Box p={[0, 2.65, -0.6]} s={[0.16, 0.16, 3]} c="#e84a5f" />
      <Box p={[0, 2.2, -1.8]} s={[0.04, 0.9, 0.04]} c="#1d2230" />
      <Box p={[0, 1.7, -1.8]} s={[0.5, 0.2, 0.3]} c="#f2c94c" />
    </group>
  );
}

function PodDocks() {
  const [x, z] = STOPS[0].pos;
  return (
    <group>
      <Box p={[x - 3.2, 0.25, z + 2.2]} s={[4, 0.3, 1.4]} c="#7a5a3a" r={0.3} />
      <Crane x={x - 2.4} z={z + 1.6} r={0.3} />
      <Containers x={x - 2.2} z={z - 1.6} n={12} seed={3} />
    </group>
  );
}

function RolloutRow() {
  const [x, z] = STOPS[1].pos;
  return (
    <group>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[x + 1.6, TOP, z - 1.2 + i * 1.1]}>
          <Box p={[0, 0.4, 0]} s={[2, 0.8, 0.85]} c={i === 1 ? "#d9dee8" : "#b9c2d3"} />
          <Box p={[0, 0.86, 0]} s={[2.05, 0.1, 0.9]} c="#2f80ed" />
          {[-0.6, 0, 0.6].map((wx) => (
            <Box key={wx} p={[wx, 0.45, 0.43]} s={[0.3, 0.2, 0.02]} c="#000" e="#ffcf7a" />
          ))}
        </group>
      ))}
      <Box p={[x + 0.2, TOP + 0.12, z + 1.4]} s={[2.4, 0.18, 0.5]} c="#1d2230" />
    </group>
  );
}

function RushMarket() {
  const [x, z] = STOPS[2].pos;
  const roofs = ["#e84a5f", "#f2c94c", "#2f80ed", "#27ae60", "#f2994a"];
  return (
    <group>
      {roofs.map((c, i) => (
        <group key={i} position={[x - 2.4 + (i % 3) * 1.1, TOP, z - 1.2 + Math.floor(i / 3) * 1.2]}>
          <Box p={[0, 0.3, 0]} s={[0.8, 0.6, 0.7]} c="#f4ead6" />
          <Box p={[0, 0.28, 0.36]} s={[0.4, 0.22, 0.02]} c="#000" e="#ffb85c" />
          <mesh position={[0, 0.85, 0]} castShadow rotation-y={Math.PI / 4}>
            <coneGeometry args={[0.66, 0.45, 4]} />
            <meshStandardMaterial color={c} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function NodeYard() {
  const [x, z] = STOPS[3].pos;
  return (
    <group>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[x + 1.3 + (i % 2) * 0.9, TOP, z - 0.6 + Math.floor(i / 2) * 1.1]}>
          <Box p={[0, 0.65, 0]} s={[0.7, 1.3, 0.7]} c="#2a3142" />
          <Box p={[0, 0.9, 0.36]} s={[0.5, 0.05, 0.02]} c="#000" e="#3ab8ff" />
          <Box p={[0, 0.6, 0.36]} s={[0.5, 0.05, 0.02]} c="#000" e="#3ab8ff" />
        </group>
      ))}
      <Box p={[x - 0.6, TOP + 1.6, z - 1.4]} s={[0.08, 3.2, 0.08]} c="#cfd6e4" />
      <Box p={[x - 0.6, TOP + 3.2, z - 1.4]} s={[0.16, 0.16, 0.16]} c="#000" e="#ff4b4b" />
    </group>
  );
}

function Palms() {
  const items = useMemo(() => {
    const rnd = seeded(11);
    const spots: [number, number][] = [];
    while (spots.length < 26) {
      const x = -11 + rnd() * 20;
      const z = -9 + rnd() * 17;
      const nearStop = [...STOPS.map((s) => s.pos), LIGHTHOUSE].some(
        ([sx, sz]) => Math.hypot(sx - x, sz - z) < 3.2,
      );
      const nearRoad = ROAD.some(([rx, rz]) => Math.hypot(rx - x, rz - z) < 1.6);
      const inside = Math.hypot(x / 10, z / 8) < 1;
      if (inside && !nearStop && !nearRoad) spots.push([x, z]);
    }
    return spots.map(([x, z]) => ({ x, z, h: 0.9 + rnd() * 0.7, r: rnd() * 6 }));
  }, []);
  return (
    <group>
      {items.map((p, i) => (
        <group key={i} position={[p.x, TOP, p.z]} rotation-y={p.r}>
          <mesh position-y={p.h / 2} castShadow>
            <cylinderGeometry args={[0.05, 0.08, p.h, 5]} />
            <meshStandardMaterial color="#8a5a35" />
          </mesh>
          <mesh position-y={p.h + 0.1} castShadow>
            <coneGeometry args={[0.55, 0.35, 6]} />
            <meshStandardMaterial color="#2f8f4e" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Lighthouse({ still }: { still: boolean }) {
  const beam = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (!still && beam.current) beam.current.rotation.y += d * 0.9;
  });
  const [x, z] = LIGHTHOUSE;
  return (
    <group position={[x, TOP, z]}>
      <mesh position-y={1.5} castShadow>
        <cylinderGeometry args={[0.3, 0.5, 3, 16]} />
        <meshStandardMaterial color="#f5f5f2" />
      </mesh>
      {[0.8, 1.9].map((y) => (
        <mesh key={y} position-y={y}>
          <cylinderGeometry args={[0.47 - y * 0.06, 0.5 - y * 0.06, 0.4, 16]} />
          <meshStandardMaterial color="#e84a5f" />
        </mesh>
      ))}
      <mesh position-y={3.25}>
        <cylinderGeometry args={[0.3, 0.3, 0.5, 12]} />
        <meshBasicMaterial color="#fff1b0" toneMapped={false} />
      </mesh>
      <mesh position-y={3.7}>
        <coneGeometry args={[0.42, 0.45, 12]} />
        <meshStandardMaterial color="#e84a5f" />
      </mesh>
      <group ref={beam} position-y={3.25}>
        <mesh position-x={5} rotation-z={Math.PI / 2}>
          <coneGeometry args={[0.8, 10, 24, 1, true]} />
          <meshBasicMaterial
            color="#fff1b0"
            transparent
            opacity={0.07}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}

function Ship({
  radius,
  speed,
  phase,
  cargo,
}: {
  radius: number;
  speed: number;
  phase: number;
  cargo: number;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const a = phase + state.clock.elapsedTime * speed;
    ref.current.position.set(
      Math.cos(a) * radius,
      Math.sin(a * 3) * 0.05,
      Math.sin(a) * radius * 0.8,
    );
    ref.current.rotation.y = -a + (speed > 0 ? Math.PI : 0);
  });
  return (
    <group ref={ref}>
      <Box p={[0, 0.2, 0]} s={[3, 0.5, 0.9]} c="#1d2230" />
      <Box p={[-1.1, 0.75, 0]} s={[0.6, 0.7, 0.7]} c="#f5f5f2" />
      {Array.from({ length: cargo }, (_, i) => (
        <Box
          key={i}
          p={[-0.4 + i * 0.55, 0.65, 0]}
          s={[0.5, 0.4, 0.7]}
          c={CONTAINER[(i + cargo) % 6]}
        />
      ))}
      <Box p={[-1.1, 1.15, 0]} s={[0.1, 0.1, 0.1]} c="#000" e="#ffd36b" />
    </group>
  );
}

/*
  The captain: a small jointed person (hips, knees, shoulders, elbows) in a navy uniform and cap.
  Walks with a real stride, breathes when standing, and waves on arrival.
*/
const SKIN = "#e0ac82";
const NAVY = "#2b4c8f";
const TROUSERS = "#ecebe4";

function Limb({
  len,
  r,
  color,
  children,
}: {
  len: number;
  r: number;
  color: string;
  children?: React.ReactNode;
}) {
  // A capsule that hangs down from its pivot; children attach at its far end.
  return (
    <group>
      <mesh position-y={-len / 2} castShadow>
        <capsuleGeometry args={[r, len - r * 2, 4, 10]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
      <group position-y={-len}>{children}</group>
    </group>
  );
}

function Hand() {
  return (
    <mesh castShadow>
      <sphereGeometry args={[0.06, 10, 10]} />
      <meshStandardMaterial color={SKIN} />
    </mesh>
  );
}

function Boot() {
  return (
    <mesh position={[0, 0, 0.06]} castShadow>
      <boxGeometry args={[0.13, 0.08, 0.26]} />
      <meshStandardMaterial color="#111111" roughness={0.4} />
    </mesh>
  );
}

function Captain({
  curve,
  target,
  still,
}: {
  curve: THREE.CatmullRomCurve3;
  target: number;
  still: boolean;
}) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const hipL = useRef<THREE.Group>(null);
  const hipR = useRef<THREE.Group>(null);
  const kneeL = useRef<THREE.Group>(null);
  const kneeR = useRef<THREE.Group>(null);
  const shL = useRef<THREE.Group>(null);
  const shR = useRef<THREE.Group>(null);
  const elR = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const t = useRef(target);
  const phase = useRef(0);
  const blend = useRef(0); // 0 standing, 1 walking
  const arrivedAt = useRef(-10);
  const yaw = useRef(0);

  useFrame((state, d) => {
    if (!root.current) return;
    const now = state.clock.elapsedTime;
    const diff = target - t.current;
    const walking = !still && Math.abs(diff) > 0.0015;
    if (still) t.current = target;
    else t.current += Math.sign(diff) * Math.min(Math.abs(diff), d * 0.045);
    if (!walking && blend.current > 0.5) arrivedAt.current = now;
    blend.current += ((walking ? 1 : 0) - blend.current) * Math.min(1, d * 8);
    const w = blend.current;

    const u = Math.min(1, Math.max(0, t.current));
    const p = curve.getPoint(u);
    const ahead = curve.getPoint(Math.min(1, Math.max(0, u + (diff >= 0 ? 0.01 : -0.01))));
    root.current.position.set(p.x, TOP + 0.03, p.z);
    if (walking) yaw.current = Math.atan2(ahead.x - p.x, ahead.z - p.z);
    // Turn smoothly; when standing, turn a little toward the camera.
    const goalYaw = walking ? yaw.current : yaw.current + 0.9;
    let dy = goalYaw - root.current.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    root.current.rotation.y += dy * Math.min(1, d * 6);

    phase.current += d * 9 * w;
    const s = Math.sin(phase.current);
    const c = Math.cos(phase.current);
    // Legs swing at the hip and bend at the knee on the back swing.
    if (hipL.current && hipR.current && kneeL.current && kneeR.current) {
      hipL.current.rotation.x = s * 0.6 * w;
      hipR.current.rotation.x = -s * 0.6 * w;
      kneeL.current.rotation.x = Math.max(0, -c) * 0.9 * w;
      kneeR.current.rotation.x = Math.max(0, c) * 0.9 * w;
    }
    // Arms swing opposite to the legs; the right arm waves after arriving.
    const waving = !still && now - arrivedAt.current < 1.8;
    if (shL.current) shL.current.rotation.x = -s * 0.5 * w;
    if (shR.current && elR.current) {
      if (waving) {
        shR.current.rotation.x = -0.2;
        shR.current.rotation.z = THREE.MathUtils.lerp(
          shR.current.rotation.z,
          2.6,
          Math.min(1, d * 10),
        );
        elR.current.rotation.z = Math.sin(now * 14) * 0.5;
      } else {
        shR.current.rotation.x = s * 0.5 * w;
        shR.current.rotation.z = THREE.MathUtils.lerp(
          shR.current.rotation.z,
          0.08,
          Math.min(1, d * 8),
        );
        elR.current.rotation.z = THREE.MathUtils.lerp(
          elR.current.rotation.z,
          0,
          Math.min(1, d * 8),
        );
      }
    }
    if (body.current) {
      const breathe = still ? 0 : Math.sin(now * 2.2) * 0.008 * (1 - w);
      body.current.position.y = Math.abs(c) * 0.035 * w + breathe;
      body.current.rotation.z = s * 0.04 * w;
    }
    if (head.current && !still) head.current.rotation.y = Math.sin(now * 0.7) * 0.35 * (1 - w);
  });

  return (
    <group ref={root} scale={0.95}>
      {/* soft shadow under the feet so the captain sits on the road */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <circleGeometry args={[0.32, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <group ref={body}>
        {/* legs */}
        <group ref={hipL} position={[-0.11, 0.92, 0]}>
          <Limb len={0.46} r={0.075} color={TROUSERS}>
            <group ref={kneeL}>
              <Limb len={0.42} r={0.065} color={TROUSERS}>
                <Boot />
              </Limb>
            </group>
          </Limb>
        </group>
        <group ref={hipR} position={[0.11, 0.92, 0]}>
          <Limb len={0.46} r={0.075} color={TROUSERS}>
            <group ref={kneeR}>
              <Limb len={0.42} r={0.065} color={TROUSERS}>
                <Boot />
              </Limb>
            </group>
          </Limb>
        </group>
        {/* torso: navy jacket, belt, white collar, gold buttons */}
        <mesh position-y={1.22} castShadow>
          <capsuleGeometry args={[0.2, 0.34, 6, 14]} />
          <meshStandardMaterial color={NAVY} roughness={0.7} />
        </mesh>
        <mesh position-y={0.98}>
          <cylinderGeometry args={[0.205, 0.205, 0.06, 16]} />
          <meshStandardMaterial color="#0b0f19" />
        </mesh>
        <mesh position={[0, 1.5, 0.05]}>
          <cylinderGeometry args={[0.1, 0.15, 0.08, 14]} />
          <meshStandardMaterial color="#f2f2ee" />
        </mesh>
        {[1.12, 1.24, 1.36].map((y) => (
          <mesh key={y} position={[0, y, 0.2]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#e8b84a" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {/* arms */}
        <group ref={shL} position={[-0.27, 1.44, 0]} rotation-z={-0.08}>
          <Limb len={0.32} r={0.06} color={NAVY}>
            <Limb len={0.3} r={0.052} color={NAVY}>
              <Hand />
            </Limb>
          </Limb>
        </group>
        <group ref={shR} position={[0.27, 1.44, 0]}>
          <Limb len={0.32} r={0.06} color={NAVY}>
            <group ref={elR}>
              <Limb len={0.3} r={0.052} color={NAVY}>
                <Hand />
              </Limb>
            </group>
          </Limb>
        </group>
        {/* head: face, beard, nose, eyes, captain's cap */}
        <group ref={head} position-y={1.7}>
          <mesh castShadow>
            <sphereGeometry args={[0.16, 20, 16]} />
            <meshStandardMaterial color={SKIN} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.07, 0.04]} scale={[1, 0.75, 0.95]}>
            <sphereGeometry args={[0.15, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color="#5a3a26" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.16]}>
            <sphereGeometry args={[0.028, 8, 8]} />
            <meshStandardMaterial color="#d49a70" />
          </mesh>
          {[-0.055, 0.055].map((x) => (
            <mesh key={x} position={[x, 0.04, 0.14]}>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshBasicMaterial color="#1a1a1a" />
            </mesh>
          ))}
          <mesh position-y={0.12}>
            <cylinderGeometry args={[0.19, 0.16, 0.1, 20]} />
            <meshStandardMaterial color="#f5f5f2" roughness={0.5} />
          </mesh>
          <mesh position-y={0.075}>
            <cylinderGeometry args={[0.165, 0.165, 0.04, 20]} />
            <meshStandardMaterial color="#0b0f19" />
          </mesh>
          <mesh position={[0, 0.06, 0.15]} rotation-x={0.35}>
            <boxGeometry args={[0.22, 0.02, 0.1]} />
            <meshStandardMaterial color="#0b0f19" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.12, 0.185]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshStandardMaterial color="#e8b84a" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function Marker({
  id,
  status,
  selected,
  still,
  onSelect,
  labels,
}: {
  id: MissionId;
  status: MissionStatus;
  selected: boolean;
  still: boolean;
  onSelect: (id: MissionId) => void;
  labels: RefObject<HTMLDivElement | null>;
}) {
  const gem = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const [x, z] = STOPS.find((s) => s.id === id)!.pos;
  const color = COLORS[status];
  const m = missions.find((mm) => mm.id === id)!;
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (gem.current && !still) {
      gem.current.rotation.y = t * 1.4;
      gem.current.position.y = 2.6 + Math.sin(t * 2) * 0.15;
    }
    if (ring.current && !still) {
      const k = 1 + ((t * 0.8) % 1) * 1.4;
      ring.current.scale.setScalar(k);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - ((t * 0.8) % 1));
    }
  });
  const pillar = status !== "locked";
  return (
    <group
      position={[x, TOP, z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = "";
      }}
    >
      {pillar && (
        <mesh position-y={4}>
          <cylinderGeometry args={[0.32, 0.45, 8, 24, 1, true]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={selected || hover ? 0.42 : 0.26}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      )}
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.1}>
        <ringGeometry args={[0.55, 0.7, 40]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.6}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={gem} position-y={2.6} scale={selected || hover ? 1.25 : 1}>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={status === "locked" ? 0.2 : 1.6}
          toneMapped={status === "locked"}
        />
      </mesh>
      {/* a big invisible hit area so the stop is easy to tap */}
      <mesh position-y={1.4} visible={false}>
        <cylinderGeometry args={[1, 1, 3, 8]} />
      </mesh>
      <Html
        portal={labels as RefObject<HTMLElement>}
        position={[0, 3.4, 0]}
        center
        zIndexRange={[20, 0]}
      >
        <div className={`world-tag ${selected ? "is-on" : ""} ${status}`} aria-hidden>
          <b>{m.number}</b>
          <span>{m.district}</span>
        </div>
      </Html>
    </group>
  );
}

function CameraRig({ focus, still }: { focus: [number, number]; still: boolean }) {
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null;
  const get = useThree((s) => s.get);
  const aspect = useThree((s) => s.size.width / s.size.height);
  useEffect(() => {
    const cam = get().camera as THREE.PerspectiveCamera;
    cam.fov = aspect < 0.9 ? 58 : aspect < 1.3 ? 48 : 40;
    cam.updateProjectionMatrix();
  }, [aspect, get]);
  const goal = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, d) => {
    if (!controls) return;
    // Tall phone screens look a little behind the stop so the whole island fits.
    const k = aspect < 0.9 ? 0.3 : 0.7;
    goal.set(focus[0] * k, 0.4, focus[1] * k - (aspect < 0.9 ? 3 : 0));
    controls.target.lerp(goal, still ? 1 : 1 - Math.exp(-d * 2));
  });
  const tall = aspect < 0.9;
  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      enableZoom={false}
      minPolarAngle={tall ? 0.7 : 0.85}
      maxPolarAngle={tall ? 1.02 : 1.25}
      minDistance={tall ? 21 : 22}
      maxDistance={tall ? 26 : 30}
      autoRotate={!still}
      autoRotateSpeed={0.35}
      enableDamping
    />
  );
}

export default function HarborWorld({
  statuses,
  selected,
  onSelect,
  still,
  active,
  labels,
}: {
  statuses: Statuses;
  selected: MissionId;
  onSelect: (id: MissionId) => void;
  still: boolean;
  active: boolean;
  labels: RefObject<HTMLDivElement | null>;
}) {
  const curve = useRoadCurve();
  const liveIdx = STOPS.findIndex((s) => statuses[s.id] === "live");
  const progress = liveIdx >= 0 ? STOP_INDEX[STOPS[liveIdx].id] / (ROAD.length - 1) : 1;
  const target =
    statuses[selected] === "locked" ? progress : STOP_INDEX[selected] / (ROAD.length - 1);
  const focus = STOPS.find((s) => s.id === selected)!.pos;

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [6, 9, 25], fov: 40 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <Sky
        distance={4500}
        sunPosition={[70, 7, -90]}
        turbidity={5}
        rayleigh={3.2}
        mieCoefficient={0.006}
        mieDirectionalG={0.85}
      />
      <fog attach="fog" args={["#f0a77c", 45, 150]} />
      <hemisphereLight args={["#ffd9b0", "#20425a", 0.9]} />
      <directionalLight
        position={[24, 12, -16]}
        intensity={3}
        color="#ffcf9e"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0005}
      />
      <Sea still={still} />
      <Island />
      <Road curve={curve} progress={progress} />
      <PodDocks />
      <RolloutRow />
      <RushMarket />
      <NodeYard />
      <Palms />
      <Lighthouse still={still} />
      <Ship radius={17} speed={still ? 0 : 0.05} phase={0.6} cargo={4} />
      <Ship radius={21} speed={still ? 0 : -0.035} phase={2.4} cargo={3} />
      {/* Season 2 waits far out in the haze */}
      <mesh position={[-34, 0.2, -38]} scale={[9, 1, 6]}>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#7e9a8a" />
      </mesh>
      <Captain curve={curve} target={Math.max(0, target - 0.035)} still={still} />
      {STOPS.map((s) => (
        <Marker
          key={s.id}
          id={s.id}
          status={statuses[s.id]}
          selected={selected === s.id}
          still={still}
          onSelect={onSelect}
          labels={labels}
        />
      ))}
      <CameraRig focus={focus} still={still} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.95} luminanceSmoothing={0.2} />
        <Vignette offset={0.25} darkness={0.6} />
      </EffectComposer>
    </Canvas>
  );
}
