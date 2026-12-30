"use client";

import { ContactShadows, Environment } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from "react";
import {
  ACESFilmicToneMapping,
  Box3,
  PerspectiveCamera,
  SRGBColorSpace,
  Vector3,
  type Group,
} from "three";
import Avatar from "./toy/Avatar";
import {
  Books,
  Cup,
  LAMP_SHADE_Y,
  Lamp,
  Laptop,
  Plant,
  Rug,
  Sofa,
  TABLE_TOP,
  Table,
} from "./toy/Furniture";

const BACKDROP = "#F3E3CC";
const PAD_PX = 48;
const LEFT_SHIFT = 0.08;

function textSafeRatio(width: number) {
  return width < 1280 ? 0.48 : 0.42;
}

function DemandInvalidate() {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    invalidate();
    const id = window.setTimeout(() => invalidate(), 220);
    return () => window.clearTimeout(id);
  }, [invalidate]);

  return null;
}

function EnvReady() {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const first = window.setTimeout(() => invalidate(), 400);
    const second = window.setTimeout(() => invalidate(), 1200);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(second);
    };
  }, [invalidate]);

  return null;
}

function FitRightCamera({ target }: { target: RefObject<Group | null> }) {
  const { camera, size, invalidate } = useThree();

  useLayoutEffect(() => {
    const group = target.current;
    if (!group || !(camera instanceof PerspectiveCamera)) return;
    if (size.width < 8 || size.height < 8) return;

    group.updateWorldMatrix(true, true);
    const box = new Box3().setFromObject(group);
    if (box.isEmpty()) return;

    const center = box.getCenter(new Vector3());
    const corners = [
      new Vector3(box.min.x, box.min.y, box.min.z),
      new Vector3(box.min.x, box.min.y, box.max.z),
      new Vector3(box.min.x, box.max.y, box.min.z),
      new Vector3(box.min.x, box.max.y, box.max.z),
      new Vector3(box.max.x, box.min.y, box.min.z),
      new Vector3(box.max.x, box.min.y, box.max.z),
      new Vector3(box.max.x, box.max.y, box.min.z),
      new Vector3(box.max.x, box.max.y, box.max.z),
    ];

    const left = Math.max(PAD_PX, size.width * textSafeRatio(size.width));
    const right = size.width - PAD_PX;
    const top = PAD_PX;
    const bottom = size.height - PAD_PX;
    const pitch = (13.5 * Math.PI) / 180;
    const yaw = (10 * Math.PI) / 180;
    const dir = new Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    );

    const projected = new Vector3();
    const fits = (distance: number, look: Vector3) => {
      camera.position.copy(look).addScaledVector(dir, distance);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      for (const corner of corners) {
        projected.copy(corner).project(camera);
        const sx = (projected.x * 0.5 + 0.5) * size.width;
        const sy = (-projected.y * 0.5 + 0.5) * size.height;
        minX = Math.min(minX, sx);
        maxX = Math.max(maxX, sx);
        minY = Math.min(minY, sy);
        maxY = Math.max(maxY, sy);
      }

      return { minX, maxX, minY, maxY };
    };

    let distance = 8;
    const look = center.clone();
    for (let i = 0; i < 18; i += 1) {
      const bounds = fits(distance, look);
      const width = bounds.maxX - bounds.minX;
      const height = bounds.maxY - bounds.minY;
      const scale = Math.max(
        width / Math.max(1, right - left),
        height / Math.max(1, bottom - top),
      );
      distance *= Math.max(0.72, Math.min(1.38, scale * 1.02));
    }

    for (let i = 0; i < 8; i += 1) {
      const bounds = fits(distance, look);
      const midX = (bounds.minX + bounds.maxX) / 2;
      const midY = (bounds.minY + bounds.maxY) / 2;
      const targetX = (left + right) / 2 - size.width * LEFT_SHIFT;
      const targetY = (top + bottom) / 2 + 46;
      const dx = ((midX - targetX) / size.width) * 2;
      const dy = ((targetY - midY) / size.height) * 2;
      const viewH = 2 * distance * Math.tan((camera.fov * Math.PI) / 360);
      const viewW = viewH * camera.aspect;
      const rightVec = new Vector3()
        .crossVectors(camera.up, dir)
        .normalize();
      const upVec = new Vector3().crossVectors(dir, rightVec).normalize();
      look.addScaledVector(rightVec, dx * viewW * 0.5);
      look.addScaledVector(upVec, dy * viewH * 0.5);
    }

    for (let i = 0; i < 6; i += 1) {
      const bounds = fits(distance, look);
      if (bounds.minX < left) {
        const viewH = 2 * distance * Math.tan((camera.fov * Math.PI) / 360);
        const viewW = viewH * camera.aspect;
        const rightVec = new Vector3().crossVectors(camera.up, dir).normalize();
        look.addScaledVector(
          rightVec,
          ((bounds.minX - left) / size.width) * viewW,
        );
      } else {
        break;
      }
    }

    for (let i = 0; i < 6; i += 1) {
      const bounds = fits(distance, look);
      const overflow =
        bounds.minX < left ||
        bounds.maxX > right ||
        bounds.minY < top ||
        bounds.maxY > bottom;
      if (!overflow) break;
      distance *= 1.06;
    }
    fits(distance, look);

    camera.updateProjectionMatrix();
    invalidate();

    const id = window.requestAnimationFrame(() => {
      fits(distance, look);
      camera.updateProjectionMatrix();
      invalidate();
    });
    return () => window.cancelAnimationFrame(id);
  }, [camera, size, target, invalidate]);

  return null;
}

function logWorldBounds(label: string, object: Group | null) {
  if (!object) {
    console.info(`[toy] ${label}: missing`);
    return;
  }

  object.updateWorldMatrix(true, true);
  const box = new Box3().setFromObject(object);
  const position = new Vector3();
  object.getWorldPosition(position);
  console.info(
    `[toy] ${label}`,
    JSON.stringify({
      position: position.toArray().map((value) => Number(value.toFixed(3))),
      min: box.min.toArray().map((value) => Number(value.toFixed(3))),
      max: box.max.toArray().map((value) => Number(value.toFixed(3))),
    }),
  );
}

function Room({ groupRef }: { groupRef: RefObject<Group | null> }) {
  const sofaRef = useRef<Group>(null);
  const avatarRef = useRef<Group>(null);

  useLayoutEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    logWorldBounds("sofa", sofaRef.current);
    logWorldBounds("avatar", avatarRef.current);
  }, []);

  return (
    <group
      ref={groupRef}
      position={[1.72, 0.02, 0.06]}
      rotation={[0, -0.26, 0]}
      scale={1.06}
    >
      <group position={[0, 0, -0.05]}>
        <Rug />
      </group>
      <group ref={sofaRef} position={[0, 0, -0.6]}>
        <Sofa />
      </group>
      <group ref={avatarRef}>
        <Avatar position={[-0.08, 0.56, -0.4]} />
      </group>
      <group position={[-0.08, 0, 0.64]}>
        <Table />
      </group>
      <group position={[-0.08, TABLE_TOP, 0.56]}>
        <Laptop />
      </group>
      <group position={[-0.5, TABLE_TOP, 0.72]}>
        <Cup />
      </group>
      <group position={[1.22, 0, -1.08]}>
        <Lamp />
      </group>
      <group position={[1.48, 0.02, -0.28]}>
        <Plant />
      </group>
      <group position={[1.18, 0.02, 0.92]}>
        <Books />
      </group>
      <pointLight
        position={[1.22, LAMP_SHADE_Y - 0.08, -1.08]}
        color="#FFD9A0"
        intensity={2.6}
        distance={2.8}
        decay={2}
      />
    </group>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.42} color="#f8ecdc" />
      <directionalLight
        position={[-4.2, 4.6, 4.4]}
        intensity={1.35}
        color="#ffe6c8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={22}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.00025}
      />
      <directionalLight
        position={[3.6, 2.4, -2.2]}
        intensity={0.55}
        color="#ffd7b0"
      />
    </>
  );
}

function Backdrop() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshBasicMaterial color={BACKDROP} />
      </mesh>
      <mesh position={[0, 8, -14]}>
        <planeGeometry args={[80, 28]} />
        <meshBasicMaterial color={BACKDROP} />
      </mesh>
    </>
  );
}

export default function ToyHeroScene() {
  const roomRef = useRef<Group>(null);

  return (
    <Canvas
      className="h-full w-full"
      dpr={[1, 2]}
      shadows
      frameloop="demand"
      camera={{ fov: 25, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: ACESFilmicToneMapping,
      }}
      onCreated={({ gl, invalidate }) => {
        gl.outputColorSpace = SRGBColorSpace;
        gl.setClearColor(BACKDROP, 1);
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        invalidate();
      }}
    >
      <color attach="background" args={[BACKDROP]} />
      <fog attach="fog" args={[BACKDROP, 22, 40]} />
      <DemandInvalidate />
      <Environment preset="apartment" environmentIntensity={0.28} />
      <EnvReady />
      <Lights />
      <Backdrop />
      <Room groupRef={roomRef} />
      <FitRightCamera target={roomRef} />
      <ContactShadows
        position={[1.72, 0.006, 0.35]}
        opacity={0.42}
        scale={12}
        blur={2.4}
        far={4.4}
        color="#6e4729"
      />
    </Canvas>
  );
}
