"use client";

import { Cylinder, RoundedBox, Sphere, Torus } from "@react-three/drei";
import { useMemo } from "react";
import { DoubleSide, LatheGeometry, Vector2 } from "three";
import { SEG, ToyMat } from "./Toy";

const CARAMEL = "#B9835A";
const CREAM = "#EAD7BC";
const WOOD = "#9A6B47";
const RUG = "#7E4A3C";
const RUG_RING = "#5C332A";
const BLACK = "#1E1E1E";
const RED = "#D32F2F";
const CUP = "#EFE3D0";
const LAMP_WOOD = "#7A4E2E";
const SHADE = "#F4E3C3";
const POT = "#B8653F";
const LEAF = "#6F8F4E";
const LEAF_DARK = "#5C7A3F";

export function Sofa() {
  return (
    <group>
      <RoundedBox
        args={[2.05, 0.28, 1.05]}
        radius={0.08}
        smoothness={8}
        position={[0, 0.28, 0]}
        castShadow
        receiveShadow
      >
        <ToyMat color={CARAMEL} />
      </RoundedBox>
      <RoundedBox
        args={[1.85, 0.16, 0.9]}
        radius={0.07}
        smoothness={8}
        position={[0, 0.48, 0.02]}
        castShadow
        receiveShadow
      >
        <ToyMat color="#C08A60" />
      </RoundedBox>
      <RoundedBox
        args={[2.05, 0.72, 0.22]}
        radius={0.09}
        smoothness={8}
        position={[0, 0.78, -0.46]}
        castShadow
      >
        <ToyMat color={CARAMEL} />
      </RoundedBox>
      <RoundedBox
        args={[0.22, 0.26, 1.05]}
        radius={0.07}
        smoothness={8}
        position={[-0.915, 0.53, 0]}
        castShadow
        receiveShadow
      >
        <ToyMat color={CARAMEL} />
      </RoundedBox>
      <RoundedBox
        args={[0.22, 0.26, 1.05]}
        radius={0.07}
        smoothness={8}
        position={[0.915, 0.53, 0]}
        castShadow
        receiveShadow
      >
        <ToyMat color={CARAMEL} />
      </RoundedBox>
      <RoundedBox
        args={[0.52, 0.46, 0.16]}
        radius={0.1}
        smoothness={8}
        position={[-0.38, 0.78, -0.28]}
        rotation={[-0.18, 0, 0]}
        castShadow
      >
        <ToyMat color={CREAM} />
      </RoundedBox>
      <RoundedBox
        args={[0.52, 0.46, 0.16]}
        radius={0.1}
        smoothness={8}
        position={[0.38, 0.78, -0.28]}
        rotation={[-0.18, 0, 0]}
        castShadow
      >
        <ToyMat color={CREAM} />
      </RoundedBox>
    </group>
  );
}

export const SEAT_HEIGHT = 0.56;
export const TABLE_TOP = SEAT_HEIGHT + 0.04;

export function Table() {
  const topThickness = 0.05;
  const topY = TABLE_TOP - topThickness / 2;
  const legHeight = topY - topThickness / 2;

  return (
    <group>
      <Cylinder
        args={[0.58, 0.58, topThickness, SEG]}
        position={[0, topY, 0]}
        castShadow
        receiveShadow
      >
        <ToyMat color={WOOD} />
      </Cylinder>
      {(
        [
          [-0.28, 0.22],
          [0.3, 0.18],
          [0.0, -0.3],
        ] as const
      ).map(([x, z]) => (
        <Cylinder
          key={`${x}-${z}`}
          args={[0.028, 0.046, legHeight, 32]}
          position={[x, legHeight / 2, z]}
          castShadow
        >
          <ToyMat color={WOOD} />
        </Cylinder>
      ))}
    </group>
  );
}

export function Laptop() {
  return (
    <group>
      <RoundedBox
        args={[0.52, 0.03, 0.36]}
        radius={0.012}
        smoothness={6}
        position={[0, 0.015, -0.02]}
        castShadow
      >
        <ToyMat color={BLACK} />
      </RoundedBox>
      <RoundedBox
        args={[0.44, 0.008, 0.24]}
        radius={0.003}
        smoothness={4}
        position={[0, 0.032, -0.04]}
      >
        <ToyMat color="#2C2C2C" />
      </RoundedBox>
      <group position={[0, 0.03, 0.16]} rotation={[-0.32, 0, 0]}>
        <RoundedBox
          args={[0.52, 0.34, 0.025]}
          radius={0.012}
          smoothness={6}
          position={[0, 0.17, 0]}
          castShadow
        >
          <ToyMat color={BLACK} />
        </RoundedBox>
        <mesh position={[0.16, 0.26, 0.016]}>
          <circleGeometry args={[0.018, 32]} />
          <ToyMat color={RED} />
        </mesh>
      </group>
    </group>
  );
}

export function Cup() {
  const geometry = useMemo(() => {
    const points = [
      new Vector2(0.0, 0.0),
      new Vector2(0.07, 0.0),
      new Vector2(0.075, 0.02),
      new Vector2(0.08, 0.16),
      new Vector2(0.07, 0.18),
      new Vector2(0.055, 0.18),
    ];
    return new LatheGeometry(points, 48);
  }, []);

  return (
    <group>
      <mesh geometry={geometry} castShadow>
        <meshPhysicalMaterial
          color={CUP}
          roughness={0.6}
          metalness={0.02}
          clearcoat={0.1}
          clearcoatRoughness={0.55}
          side={DoubleSide}
        />
      </mesh>
      <Torus args={[0.045, 0.012, 16, 32]} position={[0.09, 0.1, 0]} rotation={[0, Math.PI / 2, 0]}>
        <ToyMat color={CUP} />
      </Torus>
    </group>
  );
}

export function Rug() {
  return (
    <group>
      <Cylinder args={[1.6, 1.6, 0.02, 64]} position={[0, 0.01, 0]} receiveShadow>
        <ToyMat color={RUG} />
      </Cylinder>
      <Torus
        args={[1.2, 0.02, 16, 64]}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0.025, 0]}
      >
        <ToyMat color={RUG_RING} />
      </Torus>
      <Torus
        args={[0.8, 0.02, 16, 64]}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0.025, 0]}
      >
        <ToyMat color={RUG_RING} />
      </Torus>
    </group>
  );
}

const SOFA_BACK_HEIGHT = 1.14;
export const LAMP_SHADE_Y = SOFA_BACK_HEIGHT * 1.3;

export function Lamp() {
  const shade = useMemo(() => {
    const points = [
      new Vector2(0.2, 0.0),
      new Vector2(0.185, 0.08),
      new Vector2(0.16, 0.17),
      new Vector2(0.14, 0.25),
    ];
    return new LatheGeometry(points, 48);
  }, []);
  const shadeBottom = LAMP_SHADE_Y - 0.125;
  const poleHeight = shadeBottom - 0.08;

  return (
    <group>
      <Cylinder args={[0.12, 0.14, 0.08, 32]} position={[0, 0.04, 0]} castShadow>
        <ToyMat color={LAMP_WOOD} />
      </Cylinder>
      <Cylinder
        args={[0.025, 0.025, poleHeight, 32]}
        position={[0, 0.08 + poleHeight / 2, 0]}
        castShadow
      >
        <ToyMat color={LAMP_WOOD} />
      </Cylinder>
      <mesh geometry={shade} position={[0, shadeBottom, 0]} castShadow>
        <meshStandardMaterial
          color={SHADE}
          roughness={0.6}
          emissive="#FFE3B0"
          emissiveIntensity={2}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[0, shadeBottom + 0.04, 0]}>
        <cylinderGeometry args={[0.17, 0.13, 0.18, 32]} />
        <meshStandardMaterial
          color="#FFE3B0"
          roughness={0.6}
          emissive="#FFE3B0"
          emissiveIntensity={1.4}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}

function Leaf({
  position,
  rotation,
  color,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
}) {
  return (
    <Sphere
      args={[0.16, 32, 32]}
      position={position}
      rotation={rotation}
      scale={[0.45, 1.35, 0.18]}
      castShadow
    >
      <ToyMat color={color} />
    </Sphere>
  );
}

export function Plant() {
  const pot = useMemo(() => {
    const points = [
      new Vector2(0.0, 0.0),
      new Vector2(0.16, 0.0),
      new Vector2(0.18, 0.04),
      new Vector2(0.2, 0.28),
      new Vector2(0.22, 0.32),
      new Vector2(0.18, 0.34),
    ];
    return new LatheGeometry(points, 48);
  }, []);

  return (
    <group>
      <mesh geometry={pot} castShadow>
        <meshPhysicalMaterial
          color={POT}
          roughness={0.6}
          metalness={0.02}
          clearcoat={0.1}
          clearcoatRoughness={0.55}
          side={DoubleSide}
        />
      </mesh>
      <Cylinder args={[0.16, 0.16, 0.03, 32]} position={[0, 0.33, 0]}>
        <ToyMat color="#4A3424" />
      </Cylinder>
      <Leaf position={[0.02, 0.62, 0.04]} rotation={[0.2, 0.2, 0.1]} color={LEAF} />
      <Leaf position={[-0.12, 0.58, 0.02]} rotation={[0.3, -0.6, -0.4]} color={LEAF_DARK} />
      <Leaf position={[0.14, 0.56, 0.0]} rotation={[0.25, 0.7, 0.45]} color={LEAF} />
      <Leaf position={[-0.06, 0.52, 0.12]} rotation={[0.5, -0.2, -0.2]} color={LEAF} />
      <Leaf position={[0.08, 0.5, 0.12]} rotation={[0.45, 0.3, 0.25]} color={LEAF_DARK} />
    </group>
  );
}

export function Books() {
  return (
    <group>
      <RoundedBox args={[0.42, 0.07, 0.3]} radius={0.03} smoothness={6} position={[0, 0.035, 0]} castShadow>
        <ToyMat color="#6E7F5B" />
      </RoundedBox>
      <RoundedBox
        args={[0.4, 0.07, 0.28]}
        radius={0.03}
        smoothness={6}
        position={[0.02, 0.105, -0.01]}
        castShadow
      >
        <ToyMat color="#E8D8C0" />
      </RoundedBox>
      <RoundedBox
        args={[0.42, 0.07, 0.3]}
        radius={0.03}
        smoothness={6}
        position={[-0.01, 0.175, 0.01]}
        castShadow
      >
        <ToyMat color="#A0523A" />
      </RoundedBox>
    </group>
  );
}
