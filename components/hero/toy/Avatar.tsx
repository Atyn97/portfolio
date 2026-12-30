"use client";

import { Capsule, Cylinder, RoundedBox, Sphere, Torus } from "@react-three/drei";
import { useMemo } from "react";
import { DoubleSide, LatheGeometry, Shape, ShapeGeometry, Vector2 } from "three";
import { SEG, ToyMat } from "./Toy";

const SKIN = "#F1C9A5";
const HIJAB = "#B08F7A";
const BLUSH = "#E8939A";
const GOLD = "#C9A24A";
const BLAZER = "#2E2B29";
const LAPEL_EDGE = "#232120";
const HIJAB_EDGE = "#9A7866";
const TROUSER = "#2A2826";
const SHOE = "#6E4729";

function chestPanel(inset: number) {
  const shape = new Shape();
  shape.moveTo(0, 0.16);
  shape.bezierCurveTo(0.06 - inset, 0.04, 0.13 - inset, -0.05, 0.17 - inset, -0.2);
  shape.lineTo(-(0.17 - inset), -0.2);
  shape.bezierCurveTo(-(0.13 - inset), -0.05, -(0.06 - inset), 0.04, 0, 0.16);
  return new ShapeGeometry(shape, 32);
}

function NeckWrap() {
  const geometry = useMemo(() => {
    const points = [
      new Vector2(0.26, -0.2),
      new Vector2(0.2, -0.27),
      new Vector2(0.16, -0.32),
      new Vector2(0.175, -0.38),
      new Vector2(0.19, -0.44),
      new Vector2(0.2, -0.5),
    ];
    return new LatheGeometry(points, SEG);
  }, []);

  return (
    <mesh geometry={geometry} castShadow>
      <meshPhysicalMaterial
        color={HIJAB}
        roughness={0.6}
        metalness={0.02}
        clearcoat={0.1}
        clearcoatRoughness={0.55}
        side={DoubleSide}
      />
    </mesh>
  );
}

function HijabPanel() {
  const edge = useMemo(() => chestPanel(0), []);
  const fill = useMemo(() => chestPanel(0.012), []);

  return (
    <group position={[0, 0.32, 0.168]}>
      <mesh geometry={edge}>
        <meshPhysicalMaterial
          color={HIJAB_EDGE}
          roughness={0.6}
          metalness={0.02}
          clearcoat={0.1}
          clearcoatRoughness={0.55}
          side={DoubleSide}
        />
      </mesh>
      <mesh geometry={fill} position={[0, 0, 0.004]}>
        <meshPhysicalMaterial
          color={HIJAB}
          roughness={0.6}
          metalness={0.02}
          clearcoat={0.1}
          clearcoatRoughness={0.55}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}

function Lapel({ side }: { side: -1 | 1 }) {
  return (
    <group position={[0.075 * side, 0.32, 0.178]} rotation={[0.04, 0, -0.46 * side]}>
      <RoundedBox args={[0.11, 0.34, 0.022]} radius={0.008} smoothness={6} castShadow>
        <ToyMat color={BLAZER} />
      </RoundedBox>
      <RoundedBox
        args={[0.02, 0.34, 0.014]}
        radius={0.004}
        smoothness={4}
        position={[-0.05 * side, 0, 0.012]}
        castShadow
      >
        <ToyMat color={LAPEL_EDGE} />
      </RoundedBox>
    </group>
  );
}

function Glasses() {
  return (
    <group position={[0, 0.03, 0.368]}>
      <Torus args={[0.07, 0.008, 24, 48]} position={[-0.09, 0, 0]} castShadow>
        <ToyMat color={GOLD} roughness={0.35} metalness={0.35} />
      </Torus>
      <Torus args={[0.07, 0.008, 24, 48]} position={[0.09, 0, 0]} castShadow>
        <ToyMat color={GOLD} roughness={0.35} metalness={0.35} />
      </Torus>
      <Cylinder
        args={[0.006, 0.006, 0.05, 16]}
        position={[0, 0.01, 0]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <ToyMat color={GOLD} roughness={0.35} metalness={0.35} />
      </Cylinder>
    </group>
  );
}

function Arm({ side }: { side: -1 | 1 }) {
  return (
    <group
      position={[0.26 * side, 0.18, 0.06]}
      rotation={[-1.28, 0.06 * side, 0.1 * side]}
    >
      <Capsule args={[0.07, 0.24, 16, 48]} position={[0, -0.15, 0]} castShadow>
        <ToyMat color={BLAZER} />
      </Capsule>
      <group position={[0, -0.3, 0]} rotation={[-0.28, 0, -0.08 * side]}>
        <Capsule args={[0.058, 0.32, 16, 48]} position={[0, -0.18, 0]} castShadow>
          <ToyMat color={BLAZER} />
        </Capsule>
        <Sphere args={[0.065, 32, 32]} position={[0, -0.38, 0]} castShadow>
          <ToyMat color={SKIN} />
        </Sphere>
      </group>
    </group>
  );
}

function Leg({ side }: { side: -1 | 1 }) {
  return (
    <group position={[0.13 * side, 0, 0]}>
      <Capsule
        args={[0.085, 0.28, 16, 48]}
        position={[0, 0.0, 0.16]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <ToyMat color={TROUSER} />
      </Capsule>
      <Capsule args={[0.075, 0.38, 16, 48]} position={[0, -0.26, 0.32]} castShadow>
        <ToyMat color={TROUSER} />
      </Capsule>
      <RoundedBox
        args={[0.15, 0.07, 0.24]}
        radius={0.03}
        smoothness={8}
        position={[0, -0.5, 0.38]}
        castShadow
      >
        <ToyMat color={SHOE} />
      </RoundedBox>
    </group>
  );
}

export default function Avatar({
  position = [0, 0, 0],
}: {
  position?: [number, number, number];
}) {
  return (
    <group position={position}>
      <Leg side={-1} />
      <Leg side={1} />

      <group position={[0, 0.08, -0.02]} rotation={[0.08, 0, 0]}>
        <RoundedBox
          args={[0.58, 0.52, 0.32]}
          radius={0.08}
          smoothness={8}
          position={[0, 0.28, 0]}
          castShadow
          receiveShadow
        >
          <ToyMat color={BLAZER} />
        </RoundedBox>
        <HijabPanel />
        <Lapel side={-1} />
        <Lapel side={1} />

        <Arm side={-1} />
        <Arm side={1} />

        <group position={[0, 0.64, 0.02]}>
          <Sphere args={[0.32, SEG, SEG]} position={[0, 0, 0.055]} castShadow>
            <ToyMat color={SKIN} />
          </Sphere>
          <Sphere args={[0.35, SEG, SEG]} castShadow>
            <ToyMat color={HIJAB} />
          </Sphere>
          <mesh position={[-0.13, -0.05, 0.34]}>
            <circleGeometry args={[0.05, 48]} />
            <meshStandardMaterial color={BLUSH} roughness={0.6} />
          </mesh>
          <mesh position={[0.13, -0.05, 0.34]}>
            <circleGeometry args={[0.05, 48]} />
            <meshStandardMaterial color={BLUSH} roughness={0.6} />
          </mesh>
          <group position={[0, 0, 0.02]}>
            <Glasses />
          </group>
          <NeckWrap />
        </group>
      </group>
    </group>
  );
}
