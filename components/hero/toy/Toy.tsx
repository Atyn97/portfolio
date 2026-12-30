"use client";

import type { ReactNode } from "react";

export const SEG = 48;

type ToyMatProps = {
  color: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
};

export function ToyMat({
  color,
  roughness = 0.6,
  metalness = 0.02,
  emissive,
  emissiveIntensity = 0,
}: ToyMatProps) {
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
      clearcoat={0.1}
      clearcoatRoughness={0.55}
      emissive={emissive ?? "#000000"}
      emissiveIntensity={emissiveIntensity}
    />
  );
}

export function ToyMesh({
  children,
  color,
  ...mat
}: ToyMatProps & { children: ReactNode }) {
  return (
    <mesh castShadow receiveShadow>
      {children}
      <ToyMat color={color} {...mat} />
    </mesh>
  );
}
