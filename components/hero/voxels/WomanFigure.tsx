"use client";

import { useMemo } from "react";
import VoxelModel from "./VoxelModel";
import {
  buildForearm,
  buildHand,
  buildHead,
  buildHijabBib,
  buildHijabShell,
  buildShin,
  buildShoe,
  buildThigh,
  buildTorso,
  buildUpperArm,
} from "./woman";
import { VOXEL_SIZE } from "./engine";

const ARM_FORWARD = (-38 * Math.PI) / 180;
const TORSO_LEAN = (12 * Math.PI) / 180;

function v(n: number) {
  return n * VOXEL_SIZE;
}

function Arm({
  side,
  upperArm,
  forearm,
  hand,
}: {
  side: -1 | 1;
  upperArm: ReturnType<typeof buildUpperArm>;
  forearm: ReturnType<typeof buildForearm>;
  hand: ReturnType<typeof buildHand>;
}) {
  return (
    <group position={[v(16 * side), v(27), v(3)]}>
      <group rotation={[ARM_FORWARD, 0, 0]}>
        <VoxelModel voxels={upperArm} />
      </group>
      <group position={[0, v(-17), v(12)]}>
        <VoxelModel voxels={forearm} />
        <group position={[0, v(-1), v(18)]}>
          <VoxelModel voxels={hand} />
        </group>
      </group>
    </group>
  );
}

export default function WomanFigure({
  position = [0, 0, 0],
}: {
  position?: [number, number, number];
}) {
  const head = useMemo(() => buildHead(), []);
  const hijab = useMemo(() => buildHijabShell(), []);
  const bib = useMemo(() => buildHijabBib(), []);
  const torso = useMemo(() => buildTorso(), []);
  const upperArm = useMemo(() => buildUpperArm(), []);
  const forearm = useMemo(() => buildForearm(), []);
  const hand = useMemo(() => buildHand(), []);
  const thigh = useMemo(() => buildThigh(), []);
  const shin = useMemo(() => buildShin(), []);
  const shoe = useMemo(() => buildShoe(), []);

  return (
    <group position={position}>
      <group position={[v(-7), 0, v(14)]}>
        <VoxelModel voxels={shoe} />
        <group position={[0, v(6), v(-2)]}>
          <VoxelModel voxels={shin} />
        </group>
        <group position={[0, v(30), v(-12)]}>
          <VoxelModel voxels={thigh} />
        </group>
      </group>

      <group position={[v(7), 0, v(14)]}>
        <VoxelModel voxels={shoe} />
        <group position={[0, v(6), v(-2)]}>
          <VoxelModel voxels={shin} />
        </group>
        <group position={[0, v(30), v(-12)]}>
          <VoxelModel voxels={thigh} />
        </group>
      </group>

      <group position={[0, v(36), v(-6)]} rotation={[TORSO_LEAN, 0, 0]}>
        <VoxelModel voxels={torso} />
        <group position={[0, v(14), v(1)]}>
          <VoxelModel voxels={bib} />
        </group>

        <Arm side={-1} upperArm={upperArm} forearm={forearm} hand={hand} />
        <Arm side={1} upperArm={upperArm} forearm={forearm} hand={hand} />

        <group position={[0, v(28), v(1)]}>
          <VoxelModel voxels={head} />
          <VoxelModel voxels={hijab} />
        </group>
      </group>
    </group>
  );
}

export function countWomanInstances() {
  return (
    buildHead().length +
    buildHijabShell().length +
    buildHijabBib().length +
    buildTorso().length +
    buildUpperArm().length * 2 +
    buildForearm().length * 2 +
    buildHand().length * 2 +
    buildThigh().length * 2 +
    buildShin().length * 2 +
    buildShoe().length * 2
  );
}
