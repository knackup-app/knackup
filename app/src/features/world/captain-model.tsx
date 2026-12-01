"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import * as THREE from "three";

/*
  The captain: a small jointed person (hips, knees, shoulders, elbows) in uniform and cap.
  The rig only animates the body. Whoever owns it moves the root and sets `ctl`:
  walking (stride on/off) and pose (idle, point, wave).
*/

export type CaptainPose = "idle" | "point" | "wave";
export type CaptainCtl = { walking: boolean; pose: CaptainPose };

const SKIN = "#e0ac82";
const JACKET = "#2b4c8f";
const TROUSERS = "#ecebe4";
const GOLD = "#e8b84a";
const BLACK = "#0b0f19";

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

const lerp = THREE.MathUtils.lerp;

export function CaptainRig({ ctl, still }: { ctl: RefObject<CaptainCtl>; still: boolean }) {
  const body = useRef<THREE.Group>(null);
  const hipL = useRef<THREE.Group>(null);
  const hipR = useRef<THREE.Group>(null);
  const kneeL = useRef<THREE.Group>(null);
  const kneeR = useRef<THREE.Group>(null);
  const shL = useRef<THREE.Group>(null);
  const shR = useRef<THREE.Group>(null);
  const elR = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const phase = useRef(0);
  const blend = useRef(0); // 0 standing, 1 walking

  useFrame((state, d) => {
    const now = state.clock.elapsedTime;
    const { walking, pose } = ctl.current ?? { walking: false, pose: "idle" };
    const k = Math.min(1, d * 8);
    blend.current += ((walking && !still ? 1 : 0) - blend.current) * k;
    const w = blend.current;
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
    // Left arm swings with the stride.
    if (shL.current) shL.current.rotation.x = -s * 0.5 * w;
    // Right arm: swing, point forward, or wave.
    if (shR.current && elR.current) {
      if (pose === "wave" && !walking) {
        shR.current.rotation.x = lerp(shR.current.rotation.x, -0.2, k);
        shR.current.rotation.z = lerp(shR.current.rotation.z, 2.6, k);
        elR.current.rotation.z = still ? 0.3 : Math.sin(now * 14) * 0.5;
      } else if (pose === "point" && !walking) {
        shR.current.rotation.x = lerp(shR.current.rotation.x, -1.45, k);
        shR.current.rotation.z = lerp(shR.current.rotation.z, 0.15, k);
        elR.current.rotation.z = lerp(elR.current.rotation.z, 0, k);
      } else {
        shR.current.rotation.x = lerp(shR.current.rotation.x, s * 0.5 * w, k);
        shR.current.rotation.z = lerp(shR.current.rotation.z, 0.08, k);
        elR.current.rotation.z = lerp(elR.current.rotation.z, 0, k);
      }
    }
    if (body.current) {
      const breathe = still ? 0 : Math.sin(now * 2.2) * 0.008 * (1 - w);
      body.current.position.y = Math.abs(c) * 0.035 * w + breathe;
      body.current.rotation.z = s * 0.04 * w;
    }
    if (head.current) {
      const look = still || pose !== "idle" ? 0 : Math.sin(now * 0.7) * 0.35 * (1 - w);
      head.current.rotation.y = lerp(head.current.rotation.y, look, k);
    }
  });

  return (
    <group>
      {/* soft shadow under the feet */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <circleGeometry args={[0.32, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <group ref={body}>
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
        {/* torso: jacket, belt, white collar, gold buttons */}
        <mesh position-y={1.22} castShadow>
          <capsuleGeometry args={[0.2, 0.34, 6, 14]} />
          <meshStandardMaterial color={JACKET} roughness={0.7} />
        </mesh>
        <mesh position-y={0.98}>
          <cylinderGeometry args={[0.205, 0.205, 0.06, 16]} />
          <meshStandardMaterial color={BLACK} />
        </mesh>
        <mesh position={[0, 1.5, 0.05]}>
          <cylinderGeometry args={[0.1, 0.15, 0.08, 14]} />
          <meshStandardMaterial color="#f2f2ee" />
        </mesh>
        {[1.12, 1.24, 1.36].map((y) => (
          <mesh key={y} position={[0, y, 0.2]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        <group ref={shL} position={[-0.27, 1.44, 0]} rotation-z={-0.08}>
          <Limb len={0.32} r={0.06} color={JACKET}>
            <Limb len={0.3} r={0.052} color={JACKET}>
              <Hand />
            </Limb>
          </Limb>
        </group>
        <group ref={shR} position={[0.27, 1.44, 0]}>
          <Limb len={0.32} r={0.06} color={JACKET}>
            <group ref={elR}>
              <Limb len={0.3} r={0.052} color={JACKET}>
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
            <meshStandardMaterial color={BLACK} />
          </mesh>
          <mesh position={[0, 0.06, 0.15]} rotation-x={0.35}>
            <boxGeometry args={[0.22, 0.02, 0.1]} />
            <meshStandardMaterial color={BLACK} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.12, 0.185]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
