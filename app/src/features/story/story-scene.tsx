"use client";

import { Html, Sky } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { Cam, Pod, Scene, Spot } from "@/content/stories";
import { Captain3D } from "@/features/world/captain-3d";
import { type CaptainCtl } from "@/features/world/captain-model";

/*
  The backend view: a dock, one or two ships (Nodes) carrying containers (Pods),
  a crane that brings new copies, the harbor master's board, a rollback lever,
  boats of users at sea, and the captain who walks, points and explains.
*/

const DECK = 0.85;
const DOCK = 0.5;
const SHIP_Z = -1.2;
const shipX = (i: number, ships: number) => (ships === 1 ? 0 : i === 0 ? -3.4 : 3.4);
const slotPos = (p: Pod, ships: number): [number, number, number] => [
  shipX(p.ship, ships) - 1.5 + (p.slot % 3) * 0.95,
  DECK + 0.26 + Math.floor(p.slot / 3) * 0.54,
  SHIP_Z,
];
const CRANE: [number, number, number] = [-7, DOCK, 2.4];
const SPARE: [number, number, number] = [-7.8, DOCK + 0.8, 3.9];
const BOARD: [number, number, number] = [4.6, DOCK, 3.7];
const LEVER: [number, number, number] = [2.2, DOCK, 3.9];
const VERSION = { 1: "#2f80ed", 2: "#f2994a" } as const;

/** How far the captain's ship has sailed, and whether he is aboard. One story plays at a time. */
const RIDE = { sail: 0, onDeck: false };

function Sea({ still }: { still: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(160, 160, 60, 60), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  useFrame((state) => {
    if (still || !ref.current) return;
    const t = state.clock.elapsedTime;
    const g = ref.current.geometry;
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const y = base[i * 3 + 1];
      pos.setZ(i, Math.sin(x * 0.4 + t * 1.2) * 0.08 + Math.cos(y * 0.3 + t * 0.9) * 0.07);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  });
  return (
    <mesh ref={ref} geometry={geo} rotation-x={-Math.PI / 2} receiveShadow>
      <meshStandardMaterial color="#2a93b4" roughness={0.22} metalness={0.3} />
    </mesh>
  );
}

function Block({
  p,
  s,
  c,
  e,
  r,
}: {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  e?: string;
  r?: [number, number, number];
}) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial
        color={c}
        roughness={0.7}
        emissive={e ?? "#000000"}
        emissiveIntensity={e ? 2 : 0}
      />
    </mesh>
  );
}

function Dock() {
  return (
    <group>
      <Block p={[0, 0.3, 3.1]} s={[20, 0.4, 3.8]} c="#8a6a48" />
      {Array.from({ length: 11 }, (_, i) => (
        <Block key={i} p={[-9 + i * 1.8, -0.2, 1.3]} s={[0.25, 1.2, 0.25]} c="#5a4430" />
      ))}
      {/* bollards along the edge */}
      {[-4, -1.5, 1.5, 4].map((x) => (
        <mesh key={x} position={[x, DOCK + 0.15, 1.45]} castShadow>
          <cylinderGeometry args={[0.1, 0.12, 0.3, 10]} />
          <meshStandardMaterial color="#2a2f3a" />
        </mesh>
      ))}
    </group>
  );
}

/** A soft column of smoke for crashes and dead ships. */
function Smoke({ at, still }: { at: [number, number, number]; still: boolean }) {
  const puffs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    puffs.current.forEach((m, i) => {
      if (!m) return;
      const k = still ? 0.5 : (t * 0.5 + i / 6) % 1;
      m.position.set(Math.sin(i * 2 + t) * 0.15 * k, k * 2.2, 0);
      m.scale.setScalar(0.15 + k * 0.45);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - k);
    });
  });
  return (
    <group position={at}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            puffs.current[i] = m;
          }}
        >
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#3a3a40" transparent depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function Ship({
  i,
  ships,
  dead,
  cordoned,
  showLabel,
  target,
  onAct,
  labels,
  still,
}: {
  i: number;
  ships: number;
  dead: boolean;
  cordoned: boolean;
  showLabel: boolean;
  target?: string;
  onAct: (id: string) => void;
  labels: RefObject<HTMLDivElement | null>;
  still: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const x = shipX(i, ships);
  const isTarget = target === `ship-${i}`;
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const off = i === 0 ? RIDE.sail : 0;
    ref.current.position.x = x - off;
    ref.current.position.y = still ? 0 : Math.sin(t * 1.1 + i) * 0.04;
    ref.current.rotation.z = dead ? 0.06 : still ? 0 : Math.sin(t * 0.9 + i) * 0.015;
    if (ring.current) {
      const k = (t * 0.9) % 1;
      ring.current.scale.setScalar(1 + k * 0.25);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - k);
    }
  });
  const hull = dead ? "#2b2f38" : "#1d2433";
  return (
    <group
      ref={ref}
      position={[x, 0, SHIP_Z]}
      onClick={(e) => {
        e.stopPropagation();
        onAct(`ship-${i}`);
      }}
    >
      <Block p={[0, 0.35, 0]} s={[5.4, 1, 2.2]} c={hull} />
      <Block p={[0, 0.1, 0]} s={[5.42, 0.18, 2.22]} c={dead ? "#4a2a2a" : "#b8323f"} />
      <mesh position={[-2.95, 0.35, 0]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[1.1, 1.1, 0.6, 3, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color={hull} />
      </mesh>
      <Block p={[2, 1.35, 0]} s={[1.1, 1, 1.8]} c={dead ? "#6c6f78" : "#eef0f2"} />
      {[-0.5, 0, 0.5].map((z) => (
        <Block
          key={z}
          p={[2.56, 1.45, z]}
          s={[0.02, 0.22, 0.3]}
          c="#000000"
          e={dead ? undefined : "#ffd38a"}
        />
      ))}
      <Block p={[2, 2.05, 0]} s={[0.12, 0.6, 0.12]} c="#cfd6e4" />
      <Block
        p={[2, 2.38, 0]}
        s={[0.12, 0.12, 0.12]}
        c="#000000"
        e={dead ? undefined : cordoned ? "#ffb020" : "#3cf0a0"}
      />
      {dead && !cordoned && <Smoke at={[2, 2.2, 0]} still={still} />}
      {isTarget && (
        <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.05}>
          <ringGeometry args={[3.2, 3.45, 48]} />
          <meshBasicMaterial color="#ffc23d" transparent toneMapped={false} depthWrite={false} />
        </mesh>
      )}
      {showLabel && (
        <Html
          portal={labels as RefObject<HTMLElement>}
          position={[0, 3, 0]}
          center
          zIndexRange={[20, 0]}
        >
          <div className={`world-tag is-on ${dead ? "dead" : ""}`}>
            <b>{i === 0 ? "A" : "B"}</b>
            <span>
              {dead && cordoned
                ? "Off for maintenance"
                : dead
                  ? "Node NotReady"
                  : cordoned
                    ? "SchedulingDisabled"
                    : "Node Ready"}
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}

function Container({
  pod,
  ships,
  isTarget,
  onAct,
  still,
}: {
  pod: Pod;
  ships: number;
  isTarget: boolean;
  onAct: (id: string) => void;
  still: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const born = useRef<number | null>(null);
  const sunk = useRef(0);
  const target = slotPos(pod, ships);
  const s = pod.s ?? "ok";
  const base = s === "off" ? "#5d6270" : s === "broken" ? "#c23a3a" : VERSION[pod.v ?? 1];

  useFrame((state, d) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    if (born.current === null) born.current = t;
    const off = pod.ship === 0 ? RIDE.sail : 0;
    let [x, y, z] = target;
    x -= off;
    // New copies fly in from the crane's stack on an arc.
    if (pod.spawn && !still) {
      const p = Math.min(1, Math.max(0, (t - born.current - 0.3) / 1.6));
      const e = p * p * (3 - 2 * p);
      x = SPARE[0] + (x - SPARE[0]) * e;
      z = SPARE[2] + (z - SPARE[2]) * e;
      y = SPARE[1] + (y - SPARE[1]) * e + Math.sin(Math.PI * p) * 3.4;
    }
    // Gone: sink into the sea.
    if (s === "gone") {
      sunk.current = still ? 1 : Math.min(1, sunk.current + d * 0.8);
      y -= sunk.current * 2;
      g.rotation.z = sunk.current * 0.6;
      g.visible = sunk.current < 1;
    }
    const shake = s === "broken" && !still ? Math.sin(t * 40) * 0.03 : 0;
    g.position.set(x + shake, y, z);
    if (mat.current) {
      const pulse = 0.5 + Math.sin(t * 6) * 0.5;
      if (s === "hot") {
        mat.current.emissive.set("#ff7a1a");
        mat.current.emissiveIntensity = 0.4 + pulse * 0.8;
      } else if (s === "broken") {
        mat.current.emissive.set("#ff2020");
        mat.current.emissiveIntensity = 0.6 + pulse;
      } else if (isTarget) {
        mat.current.emissive.set("#ffc23d");
        mat.current.emissiveIntensity = 0.3 + pulse * 0.9;
      } else {
        mat.current.emissiveIntensity = 0;
      }
    }
  });

  return (
    <group
      ref={ref}
      onClick={(e) => {
        e.stopPropagation();
        onAct(pod.id);
      }}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.86, 0.5, 1.7]} />
        <meshStandardMaterial ref={mat} color={base} roughness={0.55} />
      </mesh>
      {/* ribbed sides so it reads as a shipping container */}
      {[-0.6, -0.3, 0, 0.3, 0.6].map((zz) => (
        <mesh key={zz} position={[0, 0, zz]}>
          <boxGeometry args={[0.88, 0.44, 0.04]} />
          <meshStandardMaterial color={base} roughness={0.8} />
        </mesh>
      ))}
      {s === "broken" && <Smoke at={[0, 0.3, 0]} still={still} />}
    </group>
  );
}

function Crane({ aim, still }: { aim: [number, number, number] | null; still: boolean }) {
  const arm = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (!arm.current) return;
    const goal = aim ? Math.atan2(aim[0] - CRANE[0], aim[2] - CRANE[2]) : Math.PI * 0.9;
    const k = still ? 1 : Math.min(1, d * 2);
    let dy = goal - arm.current.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    arm.current.rotation.y += dy * k;
  });
  return (
    <group position={CRANE}>
      {[
        [-0.35, -0.35],
        [0.35, -0.35],
        [-0.35, 0.35],
        [0.35, 0.35],
      ].map(([x, z]) => (
        <Block key={`${x}${z}`} p={[x, 2.1, z]} s={[0.12, 4.2, 0.12]} c="#f2c94c" />
      ))}
      <group ref={arm} position-y={4.3}>
        <Block p={[0, 0, 2.4]} s={[0.3, 0.3, 6.4]} c="#f2c94c" />
        <Block p={[0, 0, -0.9]} s={[0.8, 0.5, 0.9]} c="#2a2f3a" />
        <Block p={[0, -0.9, 5.2]} s={[0.04, 1.8, 0.04]} c="#1d2230" />
        <Block p={[0, -1.85, 5.2]} s={[0.5, 0.12, 0.5]} c="#e84a5f" />
      </group>
      {/* spare containers waiting on the dock */}
      {[0, 1].map((i) => (
        <Block
          key={i}
          p={[-0.8, 0.25 + i * 0.5, 1.5]}
          s={[0.86, 0.5, 1.7]}
          c={i ? "#27ae60" : "#9b51e0"}
        />
      ))}
    </group>
  );
}

function Board({
  ok,
  still,
  isTarget,
  onAct,
}: {
  ok: boolean;
  still: boolean;
  isTarget: boolean;
  onAct: (id: string) => void;
}) {
  const screen = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state) => {
    if (!screen.current) return;
    const t = state.clock.elapsedTime;
    screen.current.emissiveIntensity = isTarget
      ? 1.4 + Math.sin(t * 6) * 0.8
      : ok || still
        ? 1.2
        : 0.8 + Math.sin(t * 8) * 0.6;
  });
  return (
    <group
      position={BOARD}
      onClick={(e) => {
        e.stopPropagation();
        onAct("board");
      }}
    >
      <Block p={[-1, 0.8, 0]} s={[0.1, 1.6, 0.1]} c="#2a2f3a" />
      <Block p={[1, 0.8, 0]} s={[0.1, 1.6, 0.1]} c="#2a2f3a" />
      <Block p={[0, 1.6, 0]} s={[2.3, 1.1, 0.12]} c="#1a2030" />
      <mesh position={[0, 1.6, 0.07]}>
        <planeGeometry args={[2.1, 0.9]} />
        <meshStandardMaterial
          ref={screen}
          color="#000000"
          emissive={isTarget ? "#ffc23d" : ok ? "#1fae74" : "#d23a4a"}
          emissiveIntensity={1.2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function Lever({
  pulled,
  isTarget,
  onAct,
  still,
}: {
  pulled: boolean;
  isTarget: boolean;
  onAct: (id: string) => void;
  still: boolean;
}) {
  const stick = useRef<THREE.Group>(null);
  const knob = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state, d) => {
    if (stick.current) {
      const goal = pulled ? 0.7 : -0.7;
      stick.current.rotation.x +=
        (goal - stick.current.rotation.x) * (still ? 1 : Math.min(1, d * 8));
    }
    if (knob.current)
      knob.current.emissiveIntensity = isTarget ? 1 + Math.sin(state.clock.elapsedTime * 6) : 0.3;
  });
  return (
    <group
      position={LEVER}
      onClick={(e) => {
        e.stopPropagation();
        onAct("lever");
      }}
    >
      <Block p={[0, 0.15, 0]} s={[0.6, 0.3, 0.5]} c="#2a2f3a" />
      <group ref={stick} position-y={0.3}>
        <Block p={[0, 0.4, 0]} s={[0.07, 0.8, 0.07]} c="#cfd6e4" />
        <mesh position-y={0.85}>
          <sphereGeometry args={[0.12, 14, 12]} />
          <meshStandardMaterial
            ref={knob}
            color="#e84a5f"
            emissive="#ff3b3b"
            emissiveIntensity={0.3}
            toneMapped={false}
          />
        </mesh>
      </group>
      {/* bigger invisible hit area */}
      <mesh position-y={0.6} visible={false}>
        <boxGeometry args={[1.2, 1.4, 1.2]} />
      </mesh>
    </group>
  );
}

function Boats({ crowd, still }: { crowd: number; still: boolean }) {
  const n = Math.round(crowd * 8);
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame((state, d) => {
    const t = state.clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const show = i < n;
      const s = g.scale.x + ((show ? 1 : 0) - g.scale.x) * Math.min(1, d * 3);
      g.scale.setScalar(Math.max(0.001, s));
      g.position.y = still ? 0 : Math.sin(t * 1.4 + i) * 0.06;
    });
  });
  return (
    <group>
      {Array.from({ length: 8 }, (_, i) => (
        <group
          key={i}
          ref={(g) => {
            refs.current[i] = g;
          }}
          position={[6.5 + (i % 4) * 1.5, 0, -3 - Math.floor(i / 4) * 1.6]}
          scale={0.001}
        >
          <Block p={[0, 0.15, 0]} s={[1.1, 0.3, 0.5]} c="#f5f5f2" />
          {[-0.3, 0, 0.3].map((x) => (
            <mesh key={x} position={[x, 0.45, 0]}>
              <capsuleGeometry args={[0.07, 0.14, 4, 8]} />
              <meshStandardMaterial
                color={["#e84a5f", "#f2c94c", "#2f80ed"][(i + Math.round(x * 10)) % 3]}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

const SPOTS: Record<Exclude<Spot, "deck">, [number, number, number]> = {
  dock: [-2.6, DOCK, 2.1],
  board: [3.2, DOCK, 3.1],
  lever: [2.95, DOCK, 3.55],
  crane: [-5.3, DOCK, 2.5],
};

function Walker({
  spot,
  pose,
  ships,
  aim,
  still,
}: {
  spot: Spot;
  pose: "idle" | "point" | "wave";
  ships: number;
  aim: [number, number, number];
  still: boolean;
}) {
  const root = useRef<THREE.Group>(null);
  const ctl = useRef<CaptainCtl>({ walking: false, pose: "idle" });
  const path = useRef<THREE.Vector3[]>([]);
  const pos = useRef(new THREE.Vector3(...SPOTS.dock));
  const gx = shipX(0, ships) + 1.15;
  const deck = useMemo(() => new THREE.Vector3(gx, DECK, -0.35), [gx]);

  useEffect(() => {
    if (spot === "deck") {
      path.current = [
        new THREE.Vector3(gx, DOCK, 1.7),
        new THREE.Vector3(gx, DECK, -0.05),
        deck.clone(),
      ];
    } else {
      path.current = [new THREE.Vector3(...SPOTS[spot])];
    }
    RIDE.onDeck = false;
  }, [spot, gx, deck]);

  useFrame((_, d) => {
    const g = root.current;
    if (!g) return;
    const next = path.current[0];
    let walking = false;
    if (next) {
      if (still) {
        pos.current.copy(path.current[path.current.length - 1]);
        path.current = [];
      } else {
        const to = next.clone().sub(pos.current);
        const dist = to.length();
        const step = d * 2.2;
        if (dist <= step) {
          pos.current.copy(next);
          path.current.shift();
        } else {
          pos.current.add(to.multiplyScalar(step / dist));
          walking = true;
          const yaw = Math.atan2(next.x - g.position.x, next.z - g.position.z);
          let dy = yaw - g.rotation.y;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          g.rotation.y += dy * Math.min(1, d * 10);
        }
      }
    }
    if (!next && spot === "deck") RIDE.onDeck = true;
    const off = spot === "deck" && RIDE.onDeck ? RIDE.sail : 0;
    g.position.set(pos.current.x - off, pos.current.y, pos.current.z);
    if (!walking && !next) {
      // Face what he is pointing at, or face the camera.
      const look =
        pose === "point" ? Math.atan2(aim[0] - pos.current.x, aim[2] - pos.current.z) : 0.25;
      let dy = look - g.rotation.y;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      g.rotation.y += dy * (still ? 1 : Math.min(1, d * 6));
    }
    ctl.current.walking = walking;
    ctl.current.pose = pose;
  });

  return (
    <group ref={root} scale={1.05}>
      <Captain3D ctl={ctl} still={still} />
    </group>
  );
}

const CAMS: Record<Cam, { pos: [number, number, number]; look: [number, number, number] }> = {
  wide: { pos: [2, 7.5, 15], look: [0, 0.8, 0] },
  ship: { pos: [0.2, 4.4, 8], look: [-0.6, 1.1, -1.2] },
  board: { pos: [4.2, 2.8, 9], look: [3.9, 1.4, 3.2] },
  lever: { pos: [3.2, 2.6, 8.4], look: [2.4, 0.9, 3.4] },
  crane: { pos: [-2.2, 5.2, 11], look: [-3.6, 1.8, 0.4] },
  sea: { pos: [7, 4.5, 12], look: [-3, 1, -1] },
};

function Director({ cam, ships, still }: { cam: Cam; ships: number; still: boolean }) {
  const aspect = useThree((s) => s.size.width / s.size.height);
  const look = useRef(new THREE.Vector3(...CAMS.wide.look));
  const get = useThree((s) => s.get);
  useEffect(() => {
    const c = get().camera as THREE.PerspectiveCamera;
    c.fov = aspect < 0.9 ? 62 : aspect < 1.3 ? 50 : 42;
    c.updateProjectionMatrix();
  }, [aspect, get]);
  useFrame((state, d) => {
    const camera = state.camera;
    const preset = cam === "ship" && ships === 2 ? CAMS.wide : CAMS[cam];
    // On tall phone screens step back a little so the whole scene fits.
    const back = aspect < 0.9 ? 1.45 : 1;
    const goalPos = new THREE.Vector3(...preset.pos)
      .sub(new THREE.Vector3(...preset.look))
      .multiplyScalar(back)
      .add(new THREE.Vector3(...preset.look));
    const k = still ? 1 : 1 - Math.exp(-d * 1.8);
    camera.position.lerp(goalPos, k);
    look.current.lerp(new THREE.Vector3(...preset.look), k);
    camera.lookAt(look.current);
  });
  return null;
}

function SailDriver({ sailing, still }: { sailing: boolean; still: boolean }) {
  useFrame((_, d) => {
    if (!sailing) {
      RIDE.sail = 0;
      return;
    }
    if (RIDE.onDeck && !still) RIDE.sail = Math.min(40, RIDE.sail + d * 1.3);
  });
  return null;
}

export default function StoryScene({
  lever,
  scene,
  target,
  onAct,
  still,
  labels,
}: {
  lever: boolean;
  scene: Scene;
  target?: string;
  onAct: (id: string) => void;
  still: boolean;
  labels: RefObject<HTMLDivElement | null>;
}) {
  useEffect(() => {
    RIDE.sail = 0;
    RIDE.onDeck = false;
  }, []);
  const running = scene.pods.filter(
    (p) => p.s === undefined || p.s === "ok" || p.s === "hot",
  ).length;
  const spawning = scene.pods.find((p) => p.spawn);
  const aimPod = spawning ? slotPos(spawning, scene.ships) : null;
  const pointAt: [number, number, number] =
    scene.cap === "board"
      ? [BOARD[0], 1.5, BOARD[2]]
      : scene.cap === "lever"
        ? [LEVER[0], 1, LEVER[2]]
        : scene.cap === "crane"
          ? (aimPod ?? [shipX(0, scene.ships), 1, SHIP_Z])
          : [scene.ships === 2 ? 0 : shipX(0, 1) - 0.5, 1.2, SHIP_Z];

  return (
    <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ position: CAMS.wide.pos, fov: 42 }}>
      <Sky
        distance={4500}
        sunPosition={[70, 7, -90]}
        turbidity={5}
        rayleigh={3.2}
        mieCoefficient={0.006}
        mieDirectionalG={0.85}
      />
      <fog attach="fog" args={["#f0a77c", 30, 110]} />
      <hemisphereLight args={["#ffd9b0", "#20425a", 0.9]} />
      <directionalLight
        position={[16, 12, 10]}
        intensity={2.8}
        color="#ffcf9e"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
      />
      <Sea still={still} />
      <Dock />
      {!scene.sail && (
        <Block
          p={[shipX(0, scene.ships) + 1.15, 0.68, 0.6]}
          s={[0.6, 0.06, 1.4]}
          c="#a07a52"
          r={[-0.25, 0, 0]}
        />
      )}
      {Array.from({ length: scene.ships }, (_, i) => (
        <Ship
          key={`${scene.ships}-${i}`}
          i={i}
          ships={scene.ships}
          dead={scene.dead?.includes(i) ?? false}
          cordoned={scene.cordon?.includes(i) ?? false}
          showLabel={scene.cam === "wide" || scene.cam === "ship" || scene.cam === "sea"}
          target={target}
          onAct={onAct}
          labels={labels}
          still={still}
        />
      ))}
      {scene.pods.map((p) => (
        <Container
          key={p.id}
          pod={p}
          ships={scene.ships}
          isTarget={target === p.id}
          onAct={onAct}
          still={still}
        />
      ))}
      <Crane aim={aimPod} still={still} />
      <Board
        ok={running >= scene.wanted}
        still={still}
        isTarget={target === "board"}
        onAct={onAct}
      />
      {lever && (
        <Lever pulled={!!scene.lever} isTarget={target === "lever"} onAct={onAct} still={still} />
      )}
      <Boats crowd={scene.crowd ?? 0} still={still} />
      <Walker
        spot={scene.cap}
        pose={scene.pose ?? "idle"}
        ships={scene.ships}
        aim={pointAt}
        still={still}
      />
      <Director cam={scene.cam} ships={scene.ships} still={still} />
      <SailDriver sailing={!!scene.sail} still={still} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.95} luminanceSmoothing={0.2} />
        <Vignette offset={0.25} darkness={0.55} />
      </EffectComposer>
    </Canvas>
  );
}
