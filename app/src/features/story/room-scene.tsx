"use client";

import { Html } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { Crate, Engine, Locker, RoomCam, RoomScene, RoomSpot, Worker } from "@/content/room";
import { Captain3D } from "@/features/world/captain-3d";
import { type CaptainCtl } from "@/features/world/captain-model";

/*
  The engine room: one Linux server drawn as the inside of a ship.
  Left: the cargo hold (the disk) with crates (files) and a fill gauge.
  Back: engines (services) with their port pipes. Right: lockers (file permissions).
  Front right: the crew (processes). Front left: the control desk (config).
*/

type Labels = RefObject<HTMLDivElement | null>;
const STEEL = "#3a4250";

function Tag({
  labels,
  at,
  children,
  tone = "plain",
}: {
  labels: Labels;
  at: [number, number, number];
  children: React.ReactNode;
  tone?: "plain" | "bad" | "good" | "warn";
}) {
  return (
    <Html portal={labels as RefObject<HTMLElement>} position={at} center zIndexRange={[20, 0]}>
      <div className={`world-tag is-on room-${tone}`}>{children}</div>
    </Html>
  );
}

function Box({
  p,
  s,
  c,
  e,
  ei = 2,
  r,
}: {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  e?: string;
  ei?: number;
  r?: [number, number, number];
}) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial
        color={c}
        roughness={0.75}
        metalness={0.15}
        emissive={e ?? "#000000"}
        emissiveIntensity={e ? ei : 0}
      />
    </mesh>
  );
}

function Shell() {
  return (
    <group>
      {/* floor plates */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial color="#2a3039" roughness={0.85} metalness={0.25} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <Box key={i} p={[-8 + i * 2, 0.005, 0]} s={[0.03, 0.01, 12]} c="#323a47" />
      ))}
      {/* back wall with ribs and pipes */}
      <Box p={[0, 2.5, -4.6]} s={[18, 5, 0.2]} c={STEEL} />
      {Array.from({ length: 10 }, (_, i) => (
        <Box key={i} p={[-8.1 + i * 1.8, 2.5, -4.4]} s={[0.18, 5, 0.2]} c="#363e4b" />
      ))}
      {[3.9, 4.3].map((y, i) => (
        <mesh key={y} position={[0, y, -4.2]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.09, 0.09, 18, 10]} />
          <meshStandardMaterial color={i ? "#a8552b" : "#6b7480"} metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {/* side walls */}
      <Box p={[-8.8, 2.5, 0]} s={[0.2, 5, 12]} c={STEEL} />
      <Box p={[8.8, 2.5, 0]} s={[0.2, 5, 12]} c={STEEL} />
      {/* warm work lamps */}
      {[-5, 0, 5].map((x) => (
        <group key={x} position={[x, 4.6, -1]}>
          <Box p={[0, 0, 0]} s={[1.2, 0.08, 0.3]} c="#111" />
          <Box p={[0, -0.06, 0]} s={[1.1, 0.03, 0.22]} c="#000" e="#ffd8a0" ei={3} />
          <pointLight position={[0, -0.4, 0]} intensity={14} distance={11} color="#ffcf9e" />
        </group>
      ))}
    </group>
  );
}

/* ---------- Cargo hold: the disk ---------- */

const HOLD: [number, number, number] = [-5.6, 0, -2];

function Hold({
  crates,
  disk,
  target,
  onAct,
  labels,
  still,
}: {
  crates: Crate[];
  disk: number;
  target?: string;
  onAct: (id: string) => void;
  labels: Labels;
  still: boolean;
}) {
  const gauge = useRef<THREE.Mesh>(null);
  useFrame((_, d) => {
    if (!gauge.current) return;
    const goal = Math.max(0.02, disk / 100);
    gauge.current.scale.y += (goal - gauge.current.scale.y) * (still ? 1 : Math.min(1, d * 3));
    gauge.current.position.y = 0.1 + (gauge.current.scale.y * 3) / 2;
  });
  const full = disk >= 90;
  // Lay crates side by side: work out each one's width and x before drawing.
  const laid = crates.reduce<{ c: Crate; w: number; h: number; px: number; next: number }[]>(
    (acc, c) => {
      const rotated = c.s === "rotated";
      const empty = c.s === "empty";
      const w = rotated ? 0.5 : empty ? 0.35 : 0.5 + c.size * 2.4;
      const h = rotated ? 0.45 : empty ? 0.25 : 0.4 + c.size * 2.6;
      const start = acc.length ? acc[acc.length - 1].next : -1.3;
      return [...acc, { c, w, h, px: start + w / 2, next: start + w + 0.08 }];
    },
    [],
  );
  return (
    <group position={HOLD}>
      {/* bay frame */}
      <Box p={[0, 0.05, 0]} s={[3.6, 0.1, 2.4]} c="#3a3226" />
      <Box p={[-1.85, 1.6, 0]} s={[0.1, 3.2, 2.4]} c="#4a4f5a" />
      <Box p={[1.85, 1.6, 0]} s={[0.1, 3.2, 2.4]} c="#4a4f5a" />
      <Box p={[0, 3.2, 0]} s={[3.8, 0.1, 2.4]} c="#4a4f5a" />
      {/* fill gauge on the side */}
      <Box p={[2.25, 1.6, 0.9]} s={[0.32, 3.2, 0.32]} c="#0b0f19" />
      <mesh ref={gauge} position={[2.25, 0.1, 1.08]} scale={[1, 0.02, 1]}>
        <boxGeometry args={[0.2, 3, 0.04]} />
        <meshStandardMaterial
          color="#000"
          emissive={full ? "#ff3b4a" : disk > 70 ? "#ffb020" : "#3cf0a0"}
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>

      {laid.map(({ c, w, h, px }) => {
        const rotated = c.s === "rotated";
        const empty = c.s === "empty";
        const isTarget = target === c.id;
        return (
          <group key={c.id}>
            {rotated ? (
              [0, 1, 2].map((k) => (
                <Box
                  key={k}
                  p={[px + k * 0.55, 0.33 + (k === 1 ? 0.45 : 0), 0.2]}
                  s={[0.5, 0.42, 0.6]}
                  c="#6b5a3f"
                />
              ))
            ) : (
              <CrateBox
                id={c.id}
                p={[px, 0.1 + h / 2, 0]}
                s={[w, h, 1.6]}
                isTarget={isTarget}
                big={c.size > 0.5 && !empty}
                onAct={onAct}
              />
            )}
            <Tag
              labels={labels}
              at={[px + (rotated ? 0.55 : 0), rotated ? 1.4 : h + 0.45, 0]}
              tone={c.size > 0.5 && !empty && !rotated ? "bad" : "plain"}
            >
              <b>{rotated ? "gz" : "f"}</b>
              <span>{rotated ? `${c.label}.1.gz` : empty ? `${c.label} (0 B)` : c.label}</span>
            </Tag>
          </group>
        );
      })}
    </group>
  );
}

function CrateBox({
  id,
  p,
  s,
  isTarget,
  big,
  onAct,
}: {
  id: string;
  p: [number, number, number];
  s: [number, number, number];
  isTarget: boolean;
  big: boolean;
  onAct: (id: string) => void;
}) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state, d) => {
    if (ref.current) {
      // grow and shrink smoothly when the file size changes
      ref.current.scale.x += (s[0] - ref.current.scale.x) * Math.min(1, d * 4);
      ref.current.scale.y += (s[1] - ref.current.scale.y) * Math.min(1, d * 4);
      ref.current.position.y = 0.1 + ref.current.scale.y / 2;
    }
    if (mat.current)
      mat.current.emissiveIntensity = isTarget
        ? 0.5 + Math.sin(state.clock.elapsedTime * 6) * 0.4
        : 0;
  });
  return (
    <mesh
      ref={ref}
      position={[p[0], p[1], p[2]]}
      scale={[s[0], s[1], s[2]]}
      castShadow
      onClick={(e) => {
        e.stopPropagation();
        onAct(id);
      }}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        ref={mat}
        color={big ? "#8a6a3f" : "#6b5a3f"}
        roughness={0.85}
        emissive="#ffc23d"
        emissiveIntensity={0}
      />
    </mesh>
  );
}

/* ---------- Engines: services ---------- */

function EngineBlock({
  e,
  x,
  target,
  onAct,
  labels,
  still,
}: {
  e: Engine;
  x: number;
  target?: string;
  onAct: (id: string) => void;
  labels: Labels;
  still: boolean;
}) {
  const piston = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.MeshStandardMaterial>(null);
  const running = e.s === "running";
  const failed = e.s === "failed";
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (piston.current)
      piston.current.position.y = running && !still ? 1.55 + Math.abs(Math.sin(t * 9)) * 0.22 : 1.5;
    if (lamp.current) {
      lamp.current.emissiveIntensity = failed
        ? 1.5 + Math.sin(t * 8) * 1.2
        : target === e.id
          ? 1 + Math.sin(t * 6)
          : 1.6;
    }
  });
  return (
    <group
      position={[x, 0, -3]}
      onClick={(ev) => {
        ev.stopPropagation();
        onAct(e.id);
      }}
    >
      <Box
        p={[0, 0.6, 0]}
        s={[1.5, 1.2, 1.1]}
        c={running ? "#3d5a80" : failed ? "#5a3240" : "#3a3f49"}
      />
      <Box p={[0, 1.25, 0]} s={[1.2, 0.12, 0.9]} c="#252a33" />
      <group ref={piston} position-y={1.5}>
        {[-0.35, 0, 0.35].map((px) => (
          <mesh key={px} position-x={px}>
            <cylinderGeometry args={[0.12, 0.12, 0.4, 12]} />
            <meshStandardMaterial color="#b8c0cc" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
      </group>
      {/* status lamp */}
      <mesh position={[0.55, 1.05, 0.56]}>
        <sphereGeometry args={[0.1, 12, 10]} />
        <meshStandardMaterial
          ref={lamp}
          color="#000"
          emissive={running ? "#3cf0a0" : failed ? "#ff3b4a" : "#6b7480"}
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>
      {/* port pipe to the wall */}
      {e.port && (
        <mesh position={[0, 0.9, -1.05]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.12, 0.12, 1.1, 12]} />
          <meshStandardMaterial
            color={running ? "#c08a3e" : "#5d636e"}
            metalness={0.6}
            roughness={0.4}
          />
        </mesh>
      )}
      {failed && <Puffs at={[0, 1.8, 0]} still={still} />}
      <Tag labels={labels} at={[0, 2.35, 0]} tone={running ? "good" : failed ? "bad" : "plain"}>
        <b>{e.port ?? "·"}</b>
        <span>
          {e.name} · {e.s}
        </span>
      </Tag>
    </group>
  );
}

function Puffs({ at, still }: { at: [number, number, number]; still: boolean }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const k = still ? 0.5 : (t * 0.6 + i / 5) % 1;
      m.position.set(Math.sin(i * 2 + t) * 0.12, k * 1.4, 0);
      m.scale.setScalar(0.1 + k * 0.3);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - k);
    });
  });
  return (
    <group position={at}>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            refs.current[i] = m;
          }}
        >
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#45454d" transparent depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- Lockers: file permissions ---------- */

function LockerUnit({
  l,
  x,
  target,
  onAct,
  labels,
}: {
  l: Locker;
  x: number;
  target?: string;
  onAct: (id: string) => void;
  labels: Labels;
}) {
  const door = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state, d) => {
    if (door.current)
      door.current.rotation.y +=
        ((l.open ? -1.6 : 0) - door.current.rotation.y) * Math.min(1, d * 4);
    if (mat.current)
      mat.current.emissiveIntensity =
        target === l.id ? 0.6 + Math.sin(state.clock.elapsedTime * 6) * 0.5 : 0;
  });
  return (
    <group
      position={[x, 0, -2.6]}
      onClick={(e) => {
        e.stopPropagation();
        onAct(l.id);
      }}
    >
      <Box p={[0, 1.1, 0]} s={[0.9, 2.2, 0.7]} c="#3b4a3f" />
      <Box p={[0, 1.1, 0.2]} s={[0.78, 2.0, 0.3]} c="#1a1f26" />
      <group ref={door} position={[-0.42, 1.1, 0.37]}>
        <mesh position-x={0.42}>
          <boxGeometry args={[0.84, 2.1, 0.05]} />
          <meshStandardMaterial
            ref={mat}
            color="#4f6a57"
            roughness={0.6}
            metalness={0.3}
            emissive="#ffc23d"
            emissiveIntensity={0}
          />
        </mesh>
        <mesh position={[0.7, 0, 0.05]}>
          <boxGeometry args={[0.12, 0.16, 0.05]} />
          <meshStandardMaterial
            color={l.open ? "#3cf0a0" : "#ff5577"}
            emissive={l.open ? "#3cf0a0" : "#ff5577"}
            emissiveIntensity={1.5}
            toneMapped={false}
          />
        </mesh>
      </group>
      <Tag labels={labels} at={[0, 2.75, 0]} tone={l.open ? "good" : "bad"}>
        <b>{l.open ? "✓" : "✕"}</b>
        <span>
          {l.name}
          <br />
          <small className="font-mono">
            {l.perm} {l.owner}
          </small>
        </span>
      </Tag>
    </group>
  );
}

/* ---------- Crew: processes ---------- */

function CrewMember({
  w,
  home,
  target,
  onAct,
  labels,
  still,
}: {
  w: Worker;
  home: [number, number, number];
  target?: string;
  onAct: (id: string) => void;
  labels: Labels;
  still: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const s = w.s ?? "ok";
  useFrame((state, d) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    if (s === "hog" && !still) {
      // running in circles, burning CPU
      g.position.set(
        home[0] + Math.cos(t * 3) * 0.7,
        Math.abs(Math.sin(t * 12)) * 0.12,
        home[2] + Math.sin(t * 3) * 0.5,
      );
      g.rotation.y = -t * 3;
    } else {
      g.position.x += (home[0] - g.position.x) * Math.min(1, d * 3);
      g.position.z += (home[2] - g.position.z) * Math.min(1, d * 3);
      g.position.y = s === "ok" && !still ? Math.abs(Math.sin(t * 4 + home[0])) * 0.04 : 0;
    }
    const big = s === "leak" ? 1.6 : 1;
    g.scale.setScalar(g.scale.x + (big - g.scale.x) * Math.min(1, d * 2));
    if (mat.current) {
      const pulse = 0.5 + Math.sin(t * 7) * 0.5;
      mat.current.emissiveIntensity =
        s === "hog" || s === "leak" ? 0.6 + pulse : target === w.id ? 0.4 + pulse * 0.6 : 0;
    }
  });
  const body =
    s === "stopped" ? "#5d636e" : s === "hog" ? "#c2402f" : s === "leak" ? "#7a4dff" : "#d9a441";
  return (
    <group
      ref={ref}
      position={home}
      onClick={(e) => {
        e.stopPropagation();
        onAct(w.id);
      }}
    >
      <mesh position-y={0.45} castShadow>
        <capsuleGeometry args={[0.22, 0.4, 6, 12]} />
        <meshStandardMaterial
          ref={mat}
          color={body}
          roughness={0.6}
          emissive={s === "leak" ? "#7a4dff" : "#ff5a1f"}
          emissiveIntensity={0}
        />
      </mesh>
      <mesh position-y={0.98} castShadow>
        <sphereGeometry args={[0.18, 14, 12]} />
        <meshStandardMaterial color={s === "stopped" ? "#8a8f99" : "#e0ac82"} />
      </mesh>
      <mesh position-y={1.12}>
        <cylinderGeometry args={[0.19, 0.19, 0.08, 14]} />
        <meshStandardMaterial color="#f2c94c" />
      </mesh>
      {/* bigger invisible hit area */}
      <mesh position-y={0.6} visible={false}>
        <cylinderGeometry args={[0.5, 0.5, 1.4, 8]} />
      </mesh>
      <Tag
        labels={labels}
        at={[0, 1.65, 0]}
        tone={s === "hog" || s === "leak" ? "bad" : s === "stopped" ? "plain" : "good"}
      >
        <b>{s === "leak" ? "M" : "P"}</b>
        <span>
          {w.name} {s === "stopped" ? "off" : s === "leak" ? `${w.mem}% mem` : `${w.cpu}%`}
        </span>
      </Tag>
    </group>
  );
}

function Desk({
  target,
  onAct,
  still,
}: {
  target?: string;
  onAct: (id: string) => void;
  still: boolean;
}) {
  const screen = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state) => {
    if (screen.current)
      screen.current.emissiveIntensity =
        target === "desk" && !still ? 1.2 + Math.sin(state.clock.elapsedTime * 6) * 0.8 : 1.2;
  });
  return (
    <group
      position={[-3.2, 0, 1.6]}
      rotation-y={0.5}
      onClick={(e) => {
        e.stopPropagation();
        onAct("desk");
      }}
    >
      <Box p={[0, 0.45, 0]} s={[1.6, 0.9, 0.8]} c="#2c333f" />
      <Box p={[0, 0.95, -0.1]} s={[1.7, 0.08, 0.9]} c="#1a1f26" />
      <Box p={[0, 1.45, -0.35]} s={[1.1, 0.7, 0.06]} c="#0b0f19" />
      <mesh position={[0, 1.45, -0.31]}>
        <planeGeometry args={[1, 0.6]} />
        <meshStandardMaterial
          ref={screen}
          color="#000"
          emissive={target === "desk" ? "#ffc23d" : "#1fae74"}
          emissiveIntensity={1.2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/* ---------- Captain and camera ---------- */

const SPOTS: Record<RoomSpot, [number, number, number]> = {
  door: [0, 0, 3.6],
  hold: [-3.1, 0, 1.3],
  engines: [-2.5, 0, -1.4],
  lockers: [3.2, 0, -0.9],
  crew: [2.4, 0, 1.4],
  desk: [-2.2, 0, 2.2],
};
const LOOK: Record<RoomSpot, [number, number, number]> = {
  door: [0, 1, 6],
  hold: [-5.6, 1, -2],
  engines: [1, 1, -3],
  lockers: [4.5, 1, -2.6],
  crew: [4.6, 1, 1.6],
  desk: [-3.2, 1, 1.6],
};

function RoomWalker({
  spot,
  pose,
  still,
}: {
  spot: RoomSpot;
  pose: "idle" | "point" | "wave";
  still: boolean;
}) {
  const root = useRef<THREE.Group>(null);
  const ctl = useRef<CaptainCtl>({ walking: false, pose: "idle" });
  const pos = useRef(new THREE.Vector3(...SPOTS.door));
  useFrame((_, d) => {
    const g = root.current;
    if (!g) return;
    const goal = new THREE.Vector3(...SPOTS[spot]);
    const to = goal.clone().sub(pos.current);
    const dist = to.length();
    const step = d * 2.4;
    let walking = false;
    if (still || dist <= step) pos.current.copy(goal);
    else {
      pos.current.add(to.multiplyScalar(step / dist));
      walking = true;
    }
    g.position.copy(pos.current);
    const aim = walking ? goal : new THREE.Vector3(...LOOK[spot]);
    const yaw = Math.atan2(aim.x - pos.current.x, aim.z - pos.current.z);
    let dy = yaw - g.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    g.rotation.y += dy * (still ? 1 : Math.min(1, d * 8));
    ctl.current.walking = walking;
    ctl.current.pose = pose;
  });
  return (
    <group ref={root} position={SPOTS.door}>
      <Captain3D ctl={ctl} still={still} />
    </group>
  );
}

const CAMS: Record<RoomCam, { pos: [number, number, number]; look: [number, number, number] }> = {
  wide: { pos: [0, 6.2, 10.5], look: [0, 1, -1] },
  hold: { pos: [-3.8, 3.4, 6], look: [-5.2, 1.2, -1.8] },
  engines: { pos: [0.8, 3.4, 4.8], look: [0.6, 1.2, -2.6] },
  lockers: { pos: [3.6, 3.2, 4.8], look: [4.2, 1.4, -2.2] },
  crew: { pos: [2.4, 3.4, 6.4], look: [4.2, 0.8, 1] },
  desk: { pos: [-1.2, 3, 5.6], look: [-2.8, 1.1, 1.4] },
};

function Director({ cam, still }: { cam: RoomCam; still: boolean }) {
  const look = useRef(new THREE.Vector3(...CAMS.wide.look));
  const aspect = useThree((s) => s.size.width / s.size.height);
  const get = useThree((s) => s.get);
  useEffect(() => {
    const c = get().camera as THREE.PerspectiveCamera;
    c.fov = aspect < 0.9 ? 64 : aspect < 1.3 ? 52 : 44;
    c.updateProjectionMatrix();
  }, [aspect, get]);
  useFrame((state, d) => {
    const p = CAMS[cam];
    const back = aspect < 0.9 ? 1.3 : 1;
    const lookV = new THREE.Vector3(...p.look);
    const goal = new THREE.Vector3(...p.pos).sub(lookV).multiplyScalar(back).add(lookV);
    const k = still ? 1 : 1 - Math.exp(-d * 1.8);
    state.camera.position.lerp(goal, k);
    look.current.lerp(lookV, k);
    state.camera.lookAt(look.current);
  });
  return null;
}

export default function RoomSceneView({
  scene,
  target,
  onAct,
  still,
  labels,
}: {
  scene: RoomScene;
  target?: string;
  onAct: (id: string) => void;
  still: boolean;
  labels: Labels;
}) {
  const engineXs = useMemo(
    () => (scene.engines ?? []).map((_, i, a) => (i - (a.length - 1) / 2) * 2.2 + 0.4),
    [scene.engines],
  );
  return (
    <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ position: CAMS.wide.pos, fov: 44 }}>
      <color attach="background" args={["#0d1016"]} />
      <fog attach="fog" args={["#0d1016", 18, 36]} />
      <hemisphereLight args={["#ffe2c0", "#2a3140", 1.1]} />
      <directionalLight
        position={[4, 9, 6]}
        intensity={1.4}
        color="#ffd9b0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <Shell />
      <Hold
        crates={scene.crates ?? []}
        disk={scene.disk}
        target={target}
        onAct={onAct}
        labels={labels}
        still={still}
      />
      <Desk target={target} onAct={onAct} still={still} />
      {(scene.engines ?? []).map((e, i) => (
        <EngineBlock
          key={e.id}
          e={e}
          x={engineXs[i]}
          target={target}
          onAct={onAct}
          labels={labels}
          still={still}
        />
      ))}
      {(scene.lockers ?? []).map((l, i) => (
        <LockerUnit
          key={l.id}
          l={l}
          x={3.9 + i * 1.75}
          target={target}
          onAct={onAct}
          labels={labels}
        />
      ))}
      {(scene.crew ?? []).map((w, i) => (
        <CrewMember
          key={w.id}
          w={w}
          home={[3.4 + (i % 3) * 1.6, 0, 0.9 + (i % 2) * 0.9]}
          target={target}
          onAct={onAct}
          labels={labels}
          still={still}
        />
      ))}
      <RoomWalker spot={scene.cap} pose={scene.pose ?? "idle"} still={still} />
      <Director cam={scene.cam} still={still} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.9} luminanceSmoothing={0.2} />
        <Vignette offset={0.25} darkness={0.6} />
      </EffectComposer>
    </Canvas>
  );
}
