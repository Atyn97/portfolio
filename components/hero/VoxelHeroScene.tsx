"use client";

import { ContactShadows } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from "react";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  CanvasTexture,
  InstancedMesh,
  PerspectiveCamera,
  SRGBColorSpace,
  Vector3,
  type Group,
} from "three";
import VoxelModel from "./voxels/VoxelModel";
import WomanFigure, { countWomanInstances } from "./voxels/WomanFigure";
import { VOXEL_SIZE } from "./voxels/engine";
import { buildBooks } from "./voxels/models/books";
import { buildGingerCat } from "./voxels/models/cat-ginger";
import { buildCup } from "./voxels/models/cup";
import { buildLamp } from "./voxels/models/lamp";
import { buildLaptop } from "./voxels/models/laptop";
import { buildPlant } from "./voxels/models/plant";
import { buildRug } from "./voxels/models/rug";
import { buildSofa } from "./voxels/models/sofa";
import { buildTable } from "./voxels/models/table";

const BACKDROP = "#F3E3CC";
const TABLE_TOP = 30 * VOXEL_SIZE;
const PAD_PX = 48;
const LEFT_SHIFT = 0.08;
function textSafeRatio(width: number) {
  return width < 1280 ? 0.48 : 0.42;
}

function DemandInvalidate() {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    invalidate();
    const id = window.setTimeout(() => invalidate(), 180);
    return () => window.clearTimeout(id);
  }, [invalidate]);

  return null;
}

function refreshInstanceBounds(group: Group) {
  group.traverse((object) => {
    const mesh = object as InstancedMesh;
    if (mesh.isInstancedMesh) {
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
    }
  });
}

function FitRightCamera({ target }: { target: RefObject<Group | null> }) {
  const { camera, size, invalidate } = useThree();

  useLayoutEffect(() => {
    const group = target.current;
    if (!group || !(camera instanceof PerspectiveCamera)) return;
    if (size.width < 8 || size.height < 8) return;

    refreshInstanceBounds(group);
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

function LampGlow({ position }: { position: [number, number, number] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const gradient = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    gradient.addColorStop(0, "rgba(255, 227, 176, 1)");
    gradient.addColorStop(0.4, "rgba(255, 217, 160, 0.5)");
    gradient.addColorStop(1, "rgba(255, 217, 160, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);

    const map = new CanvasTexture(canvas);
    map.needsUpdate = true;
    return map;
  }, []);

  if (!texture) return null;

  return (
    <sprite position={position} scale={[1.2, 1.05, 1]}>
      <spriteMaterial
        map={texture}
        transparent
        opacity={0.35}
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </sprite>
  );
}

function Room({ groupRef }: { groupRef: RefObject<Group | null> }) {
  const sofa = useMemo(() => buildSofa(), []);
  const table = useMemo(() => buildTable(), []);
  const laptop = useMemo(() => buildLaptop(), []);
  const cup = useMemo(() => buildCup(), []);
  const rug = useMemo(() => buildRug(), []);
  const lamp = useMemo(() => buildLamp(), []);
  const plant = useMemo(() => buildPlant(), []);
  const books = useMemo(() => buildBooks(), []);
  const cat = useMemo(() => buildGingerCat(), []);

  useMemo(() => {
    if (process.env.NODE_ENV !== "development") return 0;
    const total =
      sofa.length +
      table.length +
      laptop.length +
      cup.length +
      rug.length +
      lamp.length +
      plant.length +
      books.length +
      cat.length +
      countWomanInstances();
    console.info(`[voxel] instances: ${total}`);
    return total;
  }, [sofa, table, laptop, cup, rug, lamp, plant, books, cat]);

  return (
    <group
      ref={groupRef}
      position={[1.72, 0.02, 0.06]}
      rotation={[0, -0.26, 0]}
      scale={1.06}
    >
      <VoxelModel voxels={rug} position={[0.04, 0, 0.62]} />
      <VoxelModel voxels={sofa} position={[0, 0, -0.18]} />
      <WomanFigure position={[-0.16, 0.12, -0.14]} />
      <VoxelModel voxels={cat} position={[-0.16, 0.66, 0.26]} scale={1.28} />
      <VoxelModel voxels={table} position={[-0.16, 0, 0.84]} />
      <VoxelModel
        voxels={laptop}
        position={[-0.16, TABLE_TOP, 0.8]}
        rotation={[0, 0, 0]}
        scale={0.72}
      />
      <VoxelModel voxels={cup} position={[-0.56, TABLE_TOP, 0.9]} />
      <VoxelModel voxels={lamp} position={[1.08, 0, -0.86]} />
      <VoxelModel voxels={plant} position={[1.5, 0.14, 0.08]} />
      <VoxelModel voxels={books} position={[1.38, 0.13, 1.16]} />

      <pointLight
        position={[-0.16, TABLE_TOP + 0.18, 0.6]}
        color="#d7ecff"
        intensity={0.7}
        distance={1.6}
        decay={2}
      />

      <LampGlow position={[1.08, 2.06, -0.86]} />
      <pointLight
        position={[1.08, 1.62, -0.86]}
        color="#FFD9A0"
        intensity={3}
        distance={2.5}
        decay={2}
      />
    </group>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.88} color="#f8ecdc" />
      <hemisphereLight args={["#fff6ea", "#e6d0b4", 0.55]} />
      <directionalLight
        position={[-4.2, 4.4, 4.2]}
        intensity={1.05}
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
        position={[3.4, 2.2, -1.6]}
        intensity={0.38}
        color="#f6e6d2"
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

export default function VoxelHeroScene() {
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
        gl.toneMappingExposure = 1.1;
        invalidate();
      }}
    >
      <color attach="background" args={[BACKDROP]} />
      <fog attach="fog" args={[BACKDROP, 22, 40]} />
      <DemandInvalidate />
      <Lights />
      <Backdrop />
      <Room groupRef={roomRef} />
      <FitRightCamera target={roomRef} />
      <ContactShadows
        position={[1.72, 0.006, 0.35]}
        opacity={0.46}
        scale={12}
        blur={2.2}
        far={4.4}
        color="#6e4729"
      />
    </Canvas>
  );
}
