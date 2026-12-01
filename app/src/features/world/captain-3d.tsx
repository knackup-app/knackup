"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { createPortal, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { CaptainRig, type CaptainCtl } from "./captain-model";

/*
  The captain as a real rigged 3D character (CC0 Knight model by Kay Lousberg, re-dressed as a captain, see public/models/CREDITS.txt)
  with real walk, idle, cheer and interact animations, plus a captain's cap drawn in code.
  While the model loads, the simple drawn captain stands in.
*/

const URL = "/models/captain.glb";
const HEIGHT = 1.9; // world units, same as the drawn captain

const CLIP = {
  walk: "Walking_A",
  idle: "Idle",
  point: "Interact",
  wave: "Cheer",
} as const;

function CaptainCap() {
  return (
    <group>
      <mesh position-y={0.12} castShadow>
        <cylinderGeometry args={[0.36, 0.3, 0.2, 24]} />
        <meshStandardMaterial color="#f5f5f2" roughness={0.5} />
      </mesh>
      <mesh position-y={0.03}>
        <cylinderGeometry args={[0.31, 0.31, 0.08, 24]} />
        <meshStandardMaterial color="#0b0f19" />
      </mesh>
      <mesh position={[0, 0.0, 0.28]} rotation-x={0.3}>
        <boxGeometry args={[0.42, 0.03, 0.2]} />
        <meshStandardMaterial color="#0b0f19" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.12, 0.35]}>
        <sphereGeometry args={[0.05, 10, 10]} />
        <meshStandardMaterial color="#e8b84a" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function Model({ ctl, still }: { ctl: RefObject<CaptainCtl>; still: boolean }) {
  const { scene, animations } = useGLTF(URL);
  // One clone per captain, so the home map and the story can both use the model.
  const { model, scale, head, cap } = useMemo(() => {
    const m = cloneSkinned(scene) as THREE.Group;
    m.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.frustumCulled = false;
      }
    });
    m.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m);
    const h = box.max.y - box.min.y || 1;
    const headBone = m.getObjectByName("head") ?? null;
    const headMesh = m.getObjectByName("Knight_Head") ?? m.getObjectByName("Rogue_Head");
    // Seat the cap on top of the head: measured from the head mesh, placed in the head bone's space.
    const hb = headMesh ? new THREE.Box3().setFromObject(headMesh) : box;
    const boneY = headBone ? headBone.getWorldPosition(new THREE.Vector3()).y : hb.min.y;
    const width = hb.max.x - hb.min.x || 1;
    return {
      model: m,
      scale: HEIGHT / h,
      head: headBone,
      cap: { y: hb.max.y - boneY - width * 0.12, size: width / 0.72 },
    };
  }, [scene]);
  const group = useRef<THREE.Group>(null);
  const { actions } = useAnimations(animations, group);
  const current = useRef<string | null>(null);

  useEffect(() => {
    actions[CLIP.idle]?.reset().play();
    current.current = CLIP.idle;
  }, [actions]);

  useFrame(() => {
    const { walking, pose } = ctl.current ?? { walking: false, pose: "idle" };
    const want = walking ? CLIP.walk : CLIP[pose];
    if (want === current.current) return;
    const next = actions[want];
    const prev = current.current ? actions[current.current] : null;
    if (!next) return;
    next
      .reset()
      .setEffectiveWeight(1)
      .fadeIn(still ? 0 : 0.25)
      .play();
    prev?.fadeOut(still ? 0 : 0.25);
    current.current = want;
  });

  return (
    <group ref={group} scale={scale}>
      <primitive object={model} />
      {head
        ? createPortal(
            <group position={[0, cap.y, 0]} scale={cap.size}>
              <CaptainCap />
            </group>,
            head,
          )
        : null}
    </group>
  );
}

export function Captain3D({ ctl, still }: { ctl: RefObject<CaptainCtl>; still: boolean }) {
  return (
    <Suspense fallback={<CaptainRig ctl={ctl} still={still} />}>
      <Model ctl={ctl} still={still} />
    </Suspense>
  );
}

useGLTF.preload(URL);
