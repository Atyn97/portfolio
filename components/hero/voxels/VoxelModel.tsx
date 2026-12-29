"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, InstancedMesh, Object3D } from "three";
import { VOXEL_SIZE, type Voxel } from "./engine";

type VoxelModelProps = {
  voxels: Voxel[];
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
};

function fillInstances(
  instanced: InstancedMesh,
  voxels: Voxel[],
  dummy: Object3D,
  color: Color,
) {
  voxels.forEach((voxel, index) => {
    dummy.position.set(
      voxel.x * VOXEL_SIZE,
      voxel.y * VOXEL_SIZE,
      voxel.z * VOXEL_SIZE,
    );
    dummy.updateMatrix();
    instanced.setMatrixAt(index, dummy.matrix);
    color.set(voxel.color);
    instanced.setColorAt(index, color);
  });

  instanced.instanceMatrix.needsUpdate = true;
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  instanced.computeBoundingSphere();
}

export default function VoxelModel({
  voxels,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: VoxelModelProps) {
  const solidMesh = useRef<InstancedMesh>(null);
  const glowMesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const color = useMemo(() => new Color(), []);

  const solid = useMemo(
    () => voxels.filter((voxel) => !voxel.emissive),
    [voxels],
  );
  const glow = useMemo(
    () => voxels.filter((voxel) => voxel.emissive),
    [voxels],
  );

  useLayoutEffect(() => {
    if (solidMesh.current) fillInstances(solidMesh.current, solid, dummy, color);
    if (glowMesh.current) fillInstances(glowMesh.current, glow, dummy, color);
  }, [solid, glow, dummy, color]);

  if (voxels.length === 0) return null;

  const glowColor = glow[0]?.emissive ?? "#FFE3B0";
  const glowIntensity = glow[0]?.emissiveIntensity ?? 1.5;

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {solid.length > 0 ? (
        <instancedMesh
          ref={solidMesh}
          args={[undefined, undefined, solid.length]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE]} />
          <meshStandardMaterial roughness={0.85} metalness={0.02} />
        </instancedMesh>
      ) : null}
      {glow.length > 0 ? (
        <instancedMesh
          ref={glowMesh}
          args={[undefined, undefined, glow.length]}
        >
          <boxGeometry args={[VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE]} />
          <meshStandardMaterial
            roughness={0.55}
            metalness={0}
            emissive={glowColor}
            emissiveIntensity={glowIntensity}
            toneMapped={false}
          />
        </instancedMesh>
      ) : null}
    </group>
  );
}
