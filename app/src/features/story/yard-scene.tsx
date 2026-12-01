"use client";

import { Html, Sky } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import type {
  YardCam,
  YardContainer,
  YardImage,
  YardScene,
  YardSpot,
  YardVolume,
} from "@/content/yard";
import { Captain3D } from "@/features/world/captain-3d";
import { type CaptainCtl } from "@/features/world/captain-model";

/*
  The container yard: one Docker server drawn as a port yard at sunset.
  Left: image racks (an image is a stack of layers). Centre: running containers with a status lamp
  and their port on the door, standing on their network's platform. Right: storage sheds (volumes)
  piped into the containers that mount them. Back: the signal tower (networks and name lookup).
*/

type Labels = RefObject<HTMLDivElement | null>;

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
}: {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  e?: string;
  ei?: number;
}) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial
        color={c}
        roughness={0.75}
        metalness={0.1}
        emissive={e ?? "#000000"}
        emissiveIntensity={e ? ei : 0}
      />
    </mesh>
  );
}

function Ground() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#3a3f47" roughness={0.95} />
      </mesh>
      {/* painted lanes */}
      {[-3, 3].map((z) => (
        <Box key={z} p={[0, 0.01, z]} s={[18, 0.01, 0.12]} c="#e8c24a" />
      ))}
      {/* the server's fence with gates (host ports) along the front */}
      {Array.from({ length: 12 }, (_, i) => (
        <Box key={i} p={[-8.25 + i * 1.5, 0.5, 3.6]} s={[0.08, 1, 0.08]} c="#8a94a8" />
      ))}
      <Box p={[0, 0.95, 3.6]} s={[16.6, 0.05, 0.05]} c="#8a94a8" />
    </group>
  );
}

/* ---------- Images: stacks of layers ---------- */

function ImageRack({
  img,
  x,
  target,
  onAct,
  labels,
  detail,
}: {
  img: YardImage;
  x: number;
  target?: string;
  onAct: (id: string) => void;
  labels: Labels;
  /** show a label on every layer (only when one image is on screen) */
  detail: boolean;
}) {
  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  useFrame((state) => {
    const pulse = 0.5 + Math.sin(state.clock.elapsedTime * 6) * 0.5;
    mats.current.forEach((m) => {
      if (m) m.emissiveIntensity = target === img.id ? 0.2 + pulse * 0.5 : (m.userData.base ?? 0);
    });
  });
  const total = img.layers.reduce((a, l) => a + l.mb, 0);
  const slabs = img.layers.reduce<
    { l: YardImage["layers"][number]; y: number; h: number; end: number }[]
  >((acc, l) => {
    const h = Math.min(2.6, 0.18 + l.mb / 420);
    const start = acc.length ? acc[acc.length - 1].end : 0.1;
    return [...acc, { l, y: start + h / 2, h, end: start + h + 0.04 }];
  }, []);
  const top = slabs.length ? slabs[slabs.length - 1].end : 0.1;
  return (
    <group
      position={[x, 0, -1.4]}
      onClick={(e) => {
        e.stopPropagation();
        onAct(img.id);
      }}
    >
      <Box p={[0, 0.05, 0]} s={[1.6, 0.1, 1.6]} c="#2a2f38" />
      {slabs.map(({ l, y: sy, h }, i) => (
        <mesh key={l.label + i} position={[0, sy, 0]} castShadow>
          <boxGeometry args={[1.3 - i * 0.08, h, 1.3 - i * 0.08]} />
          <meshStandardMaterial
            ref={(m) => {
              mats.current[i] = m;
              if (m) m.userData.base = l.cached ? 0.35 : 0;
            }}
            color={l.cached ? "#2c7a5a" : ["#3b6ea8", "#c27b2c", "#7a4dff", "#d9a441"][i % 4]}
            emissive={l.cached ? "#3cf0a0" : "#ffc23d"}
            emissiveIntensity={l.cached ? 0.35 : 0}
            roughness={0.6}
          />
        </mesh>
      ))}
      {detail &&
        slabs.map(({ l, y: sy }, i) => (
          <Tag key={`t${i}`} labels={labels} at={[1.25, sy, 0]} tone={l.cached ? "good" : "plain"}>
            <b>{l.cached ? "✓" : i + 1}</b>
            <span>
              {l.label} {l.mb >= 1000 ? `${(l.mb / 1000).toFixed(2)} GB` : `${l.mb} MB`}
            </span>
          </Tag>
        ))}
      <Tag labels={labels} at={[0, top + 0.45, 0]} tone={total > 500 ? "bad" : "good"}>
        <b>▤</b>
        <span>
          {img.name} · {total >= 1000 ? `${(total / 1000).toFixed(2)} GB` : `${total} MB`}
        </span>
      </Tag>
    </group>
  );
}

/* ---------- Containers ---------- */

function Container({
  c,
  x,
  target,
  onAct,
  labels,
  still,
}: {
  c: YardContainer;
  x: number;
  target?: string;
  onAct: (id: string) => void;
  labels: Labels;
  still: boolean;
}) {
  const g = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.MeshStandardMaterial>(null);
  const body = useRef<THREE.MeshStandardMaterial>(null);
  const sunk = useRef(0);
  useFrame((state, d) => {
    const t = state.clock.elapsedTime;
    if (g.current) {
      if (c.s === "gone") sunk.current = still ? 1 : Math.min(1, sunk.current + d * 0.9);
      g.current.position.y = -sunk.current * 1.4;
      g.current.visible = sunk.current < 1;
    }
    if (lamp.current) {
      lamp.current.emissiveIntensity = c.s === "restarting" && !still ? 1 + Math.sin(t * 10) : 1.8;
    }
    if (body.current)
      body.current.emissiveIntensity =
        target === c.id && !still ? 0.25 + (0.5 + Math.sin(t * 6) * 0.5) * 0.5 : 0;
  });
  const up = c.s === "up";
  const color = up ? (c.image.includes("postgres") ? "#2f6fb0" : "#d9542b") : "#5d636e";
  return (
    <group
      ref={g}
      position={[x, 0, -0.9]}
      onClick={(e) => {
        e.stopPropagation();
        onAct(c.id);
      }}
    >
      <mesh position-y={0.62} castShadow receiveShadow>
        <boxGeometry args={[2.2, 1.1, 1.1]} />
        <meshStandardMaterial
          ref={body}
          color={color}
          roughness={0.55}
          emissive="#ffc23d"
          emissiveIntensity={0}
        />
      </mesh>
      {/* ribs */}
      {[-0.8, -0.4, 0, 0.4, 0.8].map((rx) => (
        <Box key={rx} p={[rx, 0.62, 0]} s={[0.05, 1.04, 1.13]} c={color} />
      ))}
      {/* door with the port sign */}
      <Box p={[0, 0.62, 0.56]} s={[1.2, 0.95, 0.03]} c={up ? "#1d2433" : "#3a3f49"} />
      <mesh position={[0.95, 1.08, 0.57]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshStandardMaterial
          ref={lamp}
          color="#000"
          emissive={up ? "#3cf0a0" : c.s === "restarting" ? "#ffb020" : "#ff3b4a"}
          emissiveIntensity={1.8}
          toneMapped={false}
        />
      </mesh>
      <Tag labels={labels} at={[0, 1.75, 0]} tone={up ? "good" : "bad"}>
        <b>{up ? "▶" : "■"}</b>
        <span>
          {c.name} · {up ? "Up" : c.s === "exited" ? "Exited" : c.s}
          {c.port ? ` · ${c.port}` : ""}
        </span>
      </Tag>
    </group>
  );
}

function NetPlatform({
  x0,
  x1,
  name,
  dns,
  labels,
}: {
  x0: number;
  x1: number;
  name: string;
  dns: boolean;
  labels: Labels;
}) {
  const w = x1 - x0 + 2.8;
  return (
    <group position={[(x0 + x1) / 2, 0, -0.9]}>
      <mesh position-y={0.02} receiveShadow>
        <boxGeometry args={[w, 0.04, 1.8]} />
        <meshStandardMaterial
          color={dns ? "#1f6b5a" : "#4a505b"}
          emissive={dns ? "#3cf0a0" : "#000"}
          emissiveIntensity={dns ? 0.15 : 0}
        />
      </mesh>
      <Tag labels={labels} at={[-w / 2 + 0.9, 0.25, 1.1]} tone={dns ? "good" : "plain"}>
        <b>⌁</b>
        <span>
          {name}
          {dns ? " · names work" : " · no names"}
        </span>
      </Tag>
    </group>
  );
}

/* ---------- Volumes ---------- */

function Shed({
  v,
  x,
  target,
  onAct,
  labels,
}: {
  v: YardVolume;
  x: number;
  target?: string;
  onAct: (id: string) => void;
  labels: Labels;
}) {
  const bind = v.type === "bind";
  return (
    <group
      position={[x, 0, -1.2]}
      onClick={(e) => {
        e.stopPropagation();
        onAct(v.id);
      }}
    >
      {bind ? (
        <>
          <Box p={[0, 0.55, 0]} s={[1.2, 1.1, 1]} c="#c9a35a" />
          <Box p={[-0.3, 1.18, 0]} s={[0.6, 0.16, 1]} c="#c9a35a" />
        </>
      ) : (
        <mesh position-y={0.75} castShadow>
          <cylinderGeometry args={[0.6, 0.6, 1.5, 20]} />
          <meshStandardMaterial
            color={target === v.id ? "#ffc23d" : "#8fa3b8"}
            metalness={0.4}
            roughness={0.4}
          />
        </mesh>
      )}
      {Array.from({ length: Math.min(v.files, 4) }, (_, i) => (
        <Box
          key={i}
          p={[-0.3 + (i % 2) * 0.6, 0.15, 0.65 + Math.floor(i / 2) * 0.25]}
          s={[0.22, 0.22, 0.2]}
          c="#e8e2d4"
        />
      ))}
      <Tag labels={labels} at={[0, 1.95, 0]} tone={v.files > 0 ? "good" : "warn"}>
        <b>{bind ? "▣" : "◉"}</b>
        <span>
          {v.name} · {v.files} {v.files === 1 ? "file" : "files"}
        </span>
      </Tag>
    </group>
  );
}

/** A pipe from a container to the volume it mounts. */
function Pipe({ from, to }: { from: [number, number, number]; to: [number, number, number] }) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const len = a.distanceTo(b);
  const angle = Math.atan2(b.z - a.z, b.x - a.x);
  return (
    <mesh position={mid} rotation={[0, -angle, Math.PI / 2]}>
      <cylinderGeometry args={[0.07, 0.07, len, 10]} />
      <meshStandardMaterial
        color="#c08a3e"
        metalness={0.6}
        roughness={0.35}
        emissive="#ff9a3c"
        emissiveIntensity={0.4}
      />
    </mesh>
  );
}

/* ---------- Signal tower: networks ---------- */

function Tower({
  target,
  onAct,
  still,
}: {
  target?: string;
  onAct: (id: string) => void;
  still: boolean;
}) {
  const light = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state) => {
    if (light.current)
      light.current.emissiveIntensity = still
        ? 2
        : 1 + Math.abs(Math.sin(state.clock.elapsedTime * (target === "tower" ? 6 : 2))) * 2;
  });
  return (
    <group
      position={[5.6, 0, -3.6]}
      onClick={(e) => {
        e.stopPropagation();
        onAct("tower");
      }}
    >
      {[
        [-0.3, -0.3],
        [0.3, -0.3],
        [-0.3, 0.3],
        [0.3, 0.3],
      ].map(([x, z]) => (
        <Box
          key={`${x}${z}`}
          p={[x, 2.2, z]}
          s={[0.07, 4.4, 0.07]}
          c={target === "tower" ? "#ffc23d" : "#cfd6e4"}
        />
      ))}
      {[1, 2.2, 3.4].map((y) => (
        <Box key={y} p={[0, y, 0]} s={[0.66, 0.05, 0.66]} c="#cfd6e4" />
      ))}
      <mesh position-y={4.55}>
        <sphereGeometry args={[0.14, 12, 10]} />
        <meshStandardMaterial
          ref={light}
          color="#000"
          emissive="#ff3b4a"
          emissiveIntensity={2}
          toneMapped={false}
        />
      </mesh>
      {/* a bigger invisible hit area */}
      <mesh position-y={2} visible={false}>
        <boxGeometry args={[1.4, 4.4, 1.4]} />
      </mesh>
    </group>
  );
}

/* ---------- Captain and camera ---------- */

const SPOTS: Record<YardSpot, [number, number, number]> = {
  gate: [0, 0, 2.6],
  images: [-2.6, 0, 1.6],
  containers: [-2.9, 0, 0.9],
  sheds: [1.6, 0, 0.9],
  tower: [3.8, 0, -1.6],
};
const LOOK: Record<YardSpot, [number, number, number]> = {
  gate: [0, 1, 8],
  images: [-6, 1, -1.4],
  containers: [0.5, 1, -0.9],
  sheds: [5, 1, -1.2],
  tower: [5.6, 2, -3.6],
};

function Walker({
  spot,
  pose,
  still,
}: {
  spot: YardSpot;
  pose: "idle" | "point" | "wave";
  still: boolean;
}) {
  const root = useRef<THREE.Group>(null);
  const ctl = useRef<CaptainCtl>({ walking: false, pose: "idle" });
  const pos = useRef(new THREE.Vector3(...SPOTS.gate));
  useFrame((_, d) => {
    const g = root.current;
    if (!g) return;
    const goal = new THREE.Vector3(...SPOTS[spot]);
    const to = goal.clone().sub(pos.current);
    const dist = to.length();
    const step = d * 2.6;
    let walking = false;
    if (still || dist <= step) pos.current.copy(goal);
    else {
      pos.current.add(to.multiplyScalar(step / dist));
      walking = true;
    }
    g.position.copy(pos.current);
    const aim = walking ? goal : new THREE.Vector3(...LOOK[spot]);
    let dy = Math.atan2(aim.x - pos.current.x, aim.z - pos.current.z) - g.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    g.rotation.y += dy * (still ? 1 : Math.min(1, d * 8));
    ctl.current.walking = walking;
    ctl.current.pose = pose;
  });
  return (
    <group ref={root} position={SPOTS.gate}>
      <Captain3D ctl={ctl} still={still} />
    </group>
  );
}

const CAMS: Record<YardCam, { pos: [number, number, number]; look: [number, number, number] }> = {
  wide: { pos: [0, 7, 13], look: [0, 1, -1] },
  images: { pos: [-3.2, 3.6, 6.4], look: [-5.4, 1.4, -1.4] },
  containers: { pos: [0.6, 3.4, 6.6], look: [0.4, 1, -0.9] },
  sheds: { pos: [3, 3.4, 6.6], look: [3.6, 1, -1.1] },
  tower: { pos: [2.4, 4, 7.4], look: [3.6, 1.6, -1.8] },
};

function Director({ cam, still }: { cam: YardCam; still: boolean }) {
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

export default function YardSceneView({
  scene,
  target,
  onAct,
  still,
  labels,
}: {
  scene: YardScene;
  target?: string;
  onAct: (id: string) => void;
  still: boolean;
  labels: Labels;
}) {
  const images = scene.images ?? [];
  const containers = scene.containers ?? [];
  const volumes = scene.volumes ?? [];
  const cx = (i: number) => -1 + i * 2.7;
  const vx = (i: number) => 4.4 + i * 1.7;
  // Sheds can be tapped as "shed" (create a volume) when there is no volume yet.
  const shedTarget = target === "shed";
  return (
    <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ position: CAMS.wide.pos, fov: 44 }}>
      <Sky
        distance={4500}
        sunPosition={[70, 7, -90]}
        turbidity={5}
        rayleigh={3.2}
        mieCoefficient={0.006}
        mieDirectionalG={0.85}
      />
      <fog attach="fog" args={["#f0a77c", 25, 80]} />
      <hemisphereLight args={["#ffd9b0", "#20425a", 1]} />
      <directionalLight
        position={[12, 12, 8]}
        intensity={2.6}
        color="#ffcf9e"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <Ground />
      {images.map((img, i) => (
        <ImageRack
          key={img.id}
          detail={images.length === 1}
          img={img}
          x={-6.4 + i * 3.2}
          target={target}
          onAct={onAct}
          labels={labels}
        />
      ))}
      {(scene.networks ?? []).map((n) => {
        const on = containers
          .map((c, i) => ({ c, i }))
          .filter(({ c }) => c.net === n.id && c.s !== "gone");
        if (!on.length) return null;
        return (
          <NetPlatform
            key={n.id}
            x0={cx(on[0].i)}
            x1={cx(on[on.length - 1].i)}
            name={n.name}
            dns={n.dns}
            labels={labels}
          />
        );
      })}
      {containers.map((c, i) => (
        <Container
          key={c.id}
          c={c}
          x={cx(i)}
          target={target}
          onAct={onAct}
          labels={labels}
          still={still}
        />
      ))}
      {volumes.map((v, i) => (
        <Shed key={v.id} v={v} x={vx(i)} target={target} onAct={onAct} labels={labels} />
      ))}
      {volumes.length === 0 && (shedTarget || scene.cam === "sheds") && (
        <group
          position={[vx(0), 0, -1.2]}
          onClick={(e) => {
            e.stopPropagation();
            onAct("shed");
          }}
        >
          <Box
            p={[0, 0.6, 0]}
            s={[1.3, 1.2, 1.1]}
            c={shedTarget ? "#ffc23d" : "#6b7480"}
            e={shedTarget ? "#ffc23d" : undefined}
            ei={0.4}
          />
          <Tag labels={labels} at={[0, 1.7, 0]} tone="warn">
            <b>+</b>
            <span>empty shed: no volume</span>
          </Tag>
        </group>
      )}
      {containers.map((c, i) => {
        const vi = volumes.findIndex((v) => v.id === c.vol);
        if (vi < 0 || c.s === "gone") return null;
        return (
          <Pipe key={`p${c.id}`} from={[cx(i) + 1.1, 0.4, -0.9]} to={[vx(vi) - 0.6, 0.4, -1.2]} />
        );
      })}
      <Tower target={target} onAct={onAct} still={still} />
      <Walker spot={scene.cap} pose={scene.pose ?? "idle"} still={still} />
      <Director cam={scene.cam} still={still} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.92} luminanceSmoothing={0.2} />
        <Vignette offset={0.25} darkness={0.55} />
      </EffectComposer>
    </Canvas>
  );
}
