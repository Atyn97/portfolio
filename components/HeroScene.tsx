"use client";

import { ContactShadows, Environment, RoundedBox } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Component,
  type ReactNode,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";
import { Group, MathUtils } from "three";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return reduced;
}

function Clay({
  color,
  roughness = 0.88,
  metalness = 0.02,
}: {
  color: string;
  roughness?: number;
  metalness?: number;
}) {
  return (
    <meshStandardMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
    />
  );
}

function Cat({
  color = "#d4a574",
  pose = "sleep",
  reducedMotion,
}: {
  color?: string;
  pose?: "sleep" | "sniff";
  reducedMotion: boolean;
}) {
  const group = useRef<Group>(null);
  const head = useRef<Group>(null);

  useFrame((state) => {
    if (reducedMotion || !group.current) return;
    const t = state.clock.elapsedTime;
    if (pose === "sleep") {
      group.current.position.y += Math.sin(t * 1.4) * 0.00035;
    } else if (head.current) {
      head.current.rotation.x = -0.35 + Math.sin(t * 1.8) * 0.08;
      head.current.rotation.y = Math.sin(t * 1.1) * 0.12;
    }
  });

  const belly = pose === "sleep" ? [0.28, 0.16, 0.2] : [0.22, 0.18, 0.26];

  return (
    <group ref={group}>
      {/* body */}
      <mesh
        castShadow
        receiveShadow
        position={pose === "sleep" ? [0.02, 0.1, 0] : [0, 0.12, 0]}
        rotation={pose === "sleep" ? [0, 0, 0.15] : [0, 0.2, 0]}
        scale={belly as [number, number, number]}
      >
        <sphereGeometry args={[1, 24, 24]} />
        <Clay color={color} />
      </mesh>

      {/* head */}
      <group
        ref={head}
        position={
          pose === "sleep" ? [0.22, 0.14, 0.06] : [0, 0.28, 0.18]
        }
        rotation={pose === "sleep" ? [0.2, 0.4, 0.1] : [-0.35, 0, 0]}
      >
        <mesh castShadow scale={[0.14, 0.13, 0.13]}>
          <sphereGeometry args={[1, 20, 20]} />
          <Clay color={color} />
        </mesh>
        {/* ears */}
        <mesh castShadow position={[-0.07, 0.1, 0]} rotation={[0, 0, -0.3]} scale={[0.05, 0.08, 0.03]}>
          <coneGeometry args={[1, 1, 4]} />
          <Clay color={color} />
        </mesh>
        <mesh castShadow position={[0.07, 0.1, 0]} rotation={[0, 0, 0.3]} scale={[0.05, 0.08, 0.03]}>
          <coneGeometry args={[1, 1, 4]} />
          <Clay color={color} />
        </mesh>
        {/* closed / open eyes */}
        {pose === "sleep" ? (
          <>
            <mesh position={[-0.04, 0.02, 0.11]} scale={[0.035, 0.008, 0.01]}>
              <boxGeometry />
              <Clay color="#3b2a20" roughness={0.6} />
            </mesh>
            <mesh position={[0.04, 0.02, 0.11]} scale={[0.035, 0.008, 0.01]}>
              <boxGeometry />
              <Clay color="#3b2a20" roughness={0.6} />
            </mesh>
          </>
        ) : (
          <>
            <mesh position={[-0.04, 0.02, 0.115]} scale={[0.022, 0.022, 0.01]}>
              <sphereGeometry args={[1, 12, 12]} />
              <Clay color="#2a1c14" roughness={0.4} />
            </mesh>
            <mesh position={[0.04, 0.02, 0.115]} scale={[0.022, 0.022, 0.01]}>
              <sphereGeometry args={[1, 12, 12]} />
              <Clay color="#2a1c14" roughness={0.4} />
            </mesh>
          </>
        )}
        {/* nose */}
        <mesh position={[0, -0.01, 0.125]} scale={[0.015, 0.012, 0.012]}>
          <sphereGeometry args={[1, 10, 10]} />
          <Clay color="#c47a6a" />
        </mesh>
      </group>

      {/* tail */}
      <mesh
        castShadow
        position={pose === "sleep" ? [-0.22, 0.08, -0.05] : [-0.18, 0.14, -0.12]}
        rotation={pose === "sleep" ? [0.2, 0, 1.1] : [0.4, 0.3, 0.8]}
        scale={[0.035, 0.16, 0.035]}
      >
        <capsuleGeometry args={[1, 1, 4, 8]} />
        <Clay color={color} />
      </mesh>

      {/* paws for sleep curl */}
      {pose === "sleep" ? (
        <>
          <mesh position={[0.1, 0.02, 0.12]} scale={[0.05, 0.04, 0.06]}>
            <sphereGeometry args={[1, 12, 12]} />
            <Clay color={color} />
          </mesh>
          <mesh position={[0.16, 0.02, 0.04]} scale={[0.05, 0.04, 0.06]}>
            <sphereGeometry args={[1, 12, 12]} />
            <Clay color={color} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[-0.08, 0.03, 0.12]} scale={[0.045, 0.05, 0.055]}>
            <sphereGeometry args={[1, 12, 12]} />
            <Clay color={color} />
          </mesh>
          <mesh position={[0.08, 0.03, 0.12]} scale={[0.045, 0.05, 0.055]}>
            <sphereGeometry args={[1, 12, 12]} />
            <Clay color={color} />
          </mesh>
        </>
      )}
    </group>
  );
}

function Plant() {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.16, 0.13, 0.24, 24]} />
        <Clay color="#6e4729" />
      </mesh>
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.03, 24]} />
        <Clay color="#5a3a24" />
      </mesh>
      {[
        [0, 0.42, 0, 0.12, 0.32],
        [0.08, 0.4, 0.05, 0.1, 0.28],
        [-0.07, 0.38, 0.04, 0.09, 0.26],
        [0.04, 0.45, -0.06, 0.08, 0.3],
        [-0.05, 0.44, -0.05, 0.085, 0.29],
        [0.01, 0.5, 0.02, 0.07, 0.22],
      ].map(([x, y, z, r, h], i) => (
        <mesh
          key={i}
          castShadow
          position={[x, y, z]}
          rotation={[
            (i % 2 === 0 ? 0.15 : -0.12) + i * 0.05,
            i * 0.7,
            (i % 3) * 0.1,
          ]}
        >
          <coneGeometry args={[r, h, 7]} />
          <Clay color={i % 2 === 0 ? "#5f8f4a" : "#7aa85a"} />
        </mesh>
      ))}
    </group>
  );
}

function Laptop() {
  return (
    <group rotation={[-0.06, 0.08, 0]}>
      {/* base */}
      <RoundedBox
        args={[0.52, 0.02, 0.34]}
        radius={0.01}
        smoothness={4}
        castShadow
        receiveShadow
        position={[0, 0.02, 0]}
      >
        <Clay color="#2a2a2c" roughness={0.55} metalness={0.25} />
      </RoundedBox>
      {/* red TrackPoint */}
      <mesh position={[0, 0.035, 0.04]} scale={[0.012, 0.008, 0.012]}>
        <sphereGeometry args={[1, 12, 12]} />
        <Clay color="#e11d2e" roughness={0.4} metalness={0.2} />
      </mesh>
      {/* keyboard hint */}
      <mesh position={[0, 0.032, -0.02]} scale={[0.4, 0.004, 0.16]}>
        <boxGeometry />
        <Clay color="#3a3a3c" roughness={0.7} />
      </mesh>
      {/* open lid faces the front camera */}
      <group position={[0, 0.02, -0.16]} rotation={[1.15, 0, 0]}>
        <RoundedBox
          args={[0.52, 0.34, 0.018]}
          radius={0.01}
          smoothness={4}
          castShadow
          position={[0, 0.17, 0]}
        >
          <Clay color="#1f1f21" roughness={0.5} metalness={0.2} />
        </RoundedBox>
        <mesh position={[0, 0.17, 0.012]} scale={[0.46, 0.28, 0.005]}>
          <boxGeometry />
          <meshStandardMaterial
            color="#d8c3a5"
            emissive="#8b5e3c"
            emissiveIntensity={0.18}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, 0.04, 0.012]} scale={[0.08, 0.012, 0.004]}>
          <boxGeometry />
          <Clay color="#e8e8ea" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

function Couch() {
  return (
    <group>
      {/* seat */}
      <RoundedBox
        args={[2.2, 0.28, 0.95]}
        radius={0.08}
        smoothness={4}
        castShadow
        receiveShadow
        position={[0, 0.28, 0]}
      >
        <Clay color="#8a6a4a" roughness={0.92} />
      </RoundedBox>
      <RoundedBox
        args={[2.05, 0.16, 0.82]}
        radius={0.06}
        smoothness={4}
        castShadow
        receiveShadow
        position={[0, 0.48, 0.02]}
      >
        <Clay color="#a4845c" roughness={0.9} />
      </RoundedBox>
      {/* back */}
      <RoundedBox
        args={[2.2, 0.95, 0.22]}
        radius={0.08}
        smoothness={4}
        castShadow
        receiveShadow
        position={[0, 0.85, -0.4]}
      >
        <Clay color="#735638" roughness={0.92} />
      </RoundedBox>
      {/* arms */}
      <RoundedBox
        args={[0.22, 0.55, 0.95]}
        radius={0.07}
        smoothness={4}
        castShadow
        receiveShadow
        position={[-1.1, 0.55, 0]}
      >
        <Clay color="#8a6a4a" roughness={0.92} />
      </RoundedBox>
      <RoundedBox
        args={[0.22, 0.55, 0.95]}
        radius={0.07}
        smoothness={4}
        castShadow
        receiveShadow
        position={[1.1, 0.55, 0]}
      >
        <Clay color="#8a6a4a" roughness={0.92} />
      </RoundedBox>
      {/* legs */}
      {[
        [-0.95, 0.08, 0.35],
        [0.95, 0.08, 0.35],
        [-0.95, 0.08, -0.35],
        [0.95, 0.08, -0.35],
      ].map((p, i) => (
        <mesh key={i} castShadow position={p as [number, number, number]}>
          <cylinderGeometry args={[0.04, 0.05, 0.16, 12]} />
          <Clay color="#3b2a20" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function SideTable() {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.32, 0.34, 0.05, 32]} />
        <Clay color="#c4783a" roughness={0.75} />
      </mesh>
      <mesh castShadow position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 0.4, 16]} />
        <Clay color="#f2ebe3" roughness={0.55} metalness={0.15} />
      </mesh>
      <mesh receiveShadow position={[0, 0.02, 0]}>
        <torusGeometry args={[0.18, 0.025, 12, 32]} />
        <Clay color="#f2ebe3" roughness={0.55} metalness={0.15} />
      </mesh>
    </group>
  );
}

function Avatar({ reducedMotion }: { reducedMotion: boolean }) {
  const body = useRef<Group>(null);

  useFrame((state) => {
    if (reducedMotion || !body.current) return;
    const t = state.clock.elapsedTime;
    body.current.position.y = Math.sin(t * 1.2) * 0.008;
  });

  return (
    <group ref={body} position={[0, 0.52, 0.1]}>
      {/* pelvis / seat */}
      <mesh castShadow position={[0, 0.18, 0.05]} scale={[0.34, 0.2, 0.28]}>
        <sphereGeometry args={[1, 20, 20]} />
        <Clay color="#1a1a1c" />
      </mesh>

      {/* thighs */}
      <mesh
        castShadow
        position={[-0.12, 0.12, 0.22]}
        rotation={[1.15, 0, 0.15]}
        scale={[0.1, 0.22, 0.1]}
      >
        <capsuleGeometry args={[1, 1, 4, 8]} />
        <Clay color="#1a1a1c" />
      </mesh>
      <mesh
        castShadow
        position={[0.12, 0.12, 0.22]}
        rotation={[1.15, 0, -0.15]}
        scale={[0.1, 0.22, 0.1]}
      >
        <capsuleGeometry args={[1, 1, 4, 8]} />
        <Clay color="#1a1a1c" />
      </mesh>

      {/* shins */}
      <mesh
        castShadow
        position={[-0.14, -0.02, 0.42]}
        rotation={[0.2, 0, 0]}
        scale={[0.085, 0.18, 0.085]}
      >
        <capsuleGeometry args={[1, 1, 4, 8]} />
        <Clay color="#1a1a1c" />
      </mesh>
      <mesh
        castShadow
        position={[0.14, -0.02, 0.42]}
        rotation={[0.2, 0, 0]}
        scale={[0.085, 0.18, 0.085]}
      >
        <capsuleGeometry args={[1, 1, 4, 8]} />
        <Clay color="#1a1a1c" />
      </mesh>

      {/* torso / blazer */}
      <mesh castShadow position={[0, 0.48, 0]} scale={[0.3, 0.36, 0.2]}>
        <sphereGeometry args={[1, 24, 24]} />
        <Clay color="#1f1f21" />
      </mesh>
      <RoundedBox
        args={[0.52, 0.55, 0.32]}
        radius={0.08}
        smoothness={4}
        castShadow
        position={[0, 0.5, 0]}
      >
        <Clay color="#1a1a1c" />
      </RoundedBox>

      {/* arms resting */}
      <mesh
        castShadow
        position={[-0.32, 0.42, 0.12]}
        rotation={[0.9, 0, 0.5]}
        scale={[0.07, 0.2, 0.07]}
      >
        <capsuleGeometry args={[1, 1, 4, 8]} />
        <Clay color="#1a1a1c" />
      </mesh>
      <mesh
        castShadow
        position={[0.32, 0.42, 0.12]}
        rotation={[0.9, 0, -0.5]}
        scale={[0.07, 0.2, 0.07]}
      >
        <capsuleGeometry args={[1, 1, 4, 8]} />
        <Clay color="#1a1a1c" />
      </mesh>
      {/* hands */}
      <mesh castShadow position={[-0.28, 0.28, 0.28]} scale={[0.06, 0.05, 0.07]}>
        <sphereGeometry args={[1, 14, 14]} />
        <Clay color="#c99578" />
      </mesh>
      <mesh castShadow position={[0.28, 0.28, 0.28]} scale={[0.06, 0.05, 0.07]}>
        <sphereGeometry args={[1, 14, 14]} />
        <Clay color="#c99578" />
      </mesh>

      {/* neck */}
      <mesh castShadow position={[0, 0.78, 0.02]} scale={[0.08, 0.08, 0.08]}>
        <cylinderGeometry args={[1, 1.1, 1, 16]} />
        <Clay color="#c99578" />
      </mesh>

      {/* head */}
      <mesh castShadow position={[0, 0.98, 0.04]} scale={[0.17, 0.19, 0.16]}>
        <sphereGeometry args={[1, 28, 28]} />
        <Clay color="#c99578" />
      </mesh>

      {/* hijab — light brown, open at the face */}
      <mesh castShadow position={[0, 1.04, -0.06]} scale={[0.195, 0.21, 0.16]}>
        <sphereGeometry args={[1, 28, 28]} />
        <Clay color="#c4a07a" />
      </mesh>
      <mesh
        castShadow
        position={[-0.12, 0.92, 0.02]}
        scale={[0.08, 0.16, 0.12]}
      >
        <sphereGeometry args={[1, 20, 20]} />
        <Clay color="#b8956e" />
      </mesh>
      <mesh
        castShadow
        position={[0.12, 0.92, 0.02]}
        scale={[0.08, 0.16, 0.12]}
      >
        <sphereGeometry args={[1, 20, 20]} />
        <Clay color="#b8956e" />
      </mesh>
      {/* undercap edge */}
      <mesh position={[0, 1.1, 0.1]} rotation={[0.35, 0, 0]} scale={[0.13, 0.025, 0.06]}>
        <boxGeometry />
        <Clay color="#2a2a2c" />
      </mesh>
      {/* hijab drape over shoulders */}
      <mesh castShadow position={[0, 0.68, -0.02]} scale={[0.28, 0.14, 0.18]}>
        <sphereGeometry args={[1, 20, 20]} />
        <Clay color="#c4a07a" />
      </mesh>

      {/* gold square spectacles (like photo) */}
      <group position={[0, 0.99, 0.215]} scale={1.15}>
        {([-0.055, 0.055] as const).map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh scale={[0.052, 0.046, 0.006]}>
              <boxGeometry />
              <meshStandardMaterial
                color="#dce9f2"
                transparent
                opacity={0.32}
                roughness={0.12}
                metalness={0.35}
              />
            </mesh>
            {/* frame rim */}
            <mesh position={[0, 0.024, 0]} scale={[0.056, 0.007, 0.01]}>
              <boxGeometry />
              <Clay color="#c9a24a" roughness={0.35} metalness={0.55} />
            </mesh>
            <mesh position={[0, -0.024, 0]} scale={[0.056, 0.007, 0.01]}>
              <boxGeometry />
              <Clay color="#c9a24a" roughness={0.35} metalness={0.55} />
            </mesh>
            <mesh position={[-0.028, 0, 0]} scale={[0.007, 0.048, 0.01]}>
              <boxGeometry />
              <Clay color="#c9a24a" roughness={0.35} metalness={0.55} />
            </mesh>
            <mesh position={[0.028, 0, 0]} scale={[0.007, 0.048, 0.01]}>
              <boxGeometry />
              <Clay color="#c9a24a" roughness={0.35} metalness={0.55} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.01, 0]} scale={[0.028, 0.008, 0.008]}>
          <boxGeometry />
          <Clay color="#c9a24a" roughness={0.35} metalness={0.55} />
        </mesh>
        <mesh
          position={[-0.1, 0.01, -0.06]}
          rotation={[0, 0.55, 0]}
          scale={[0.09, 0.008, 0.008]}
        >
          <boxGeometry />
          <Clay color="#c9a24a" roughness={0.35} metalness={0.55} />
        </mesh>
        <mesh
          position={[0.1, 0.01, -0.06]}
          rotation={[0, -0.55, 0]}
          scale={[0.09, 0.008, 0.008]}
        >
          <boxGeometry />
          <Clay color="#c9a24a" roughness={0.35} metalness={0.55} />
        </mesh>
      </group>

      {/* soft features */}
      <mesh position={[-0.05, 0.98, 0.2]} scale={[0.02, 0.022, 0.012]}>
        <sphereGeometry args={[1, 10, 10]} />
        <Clay color="#3b2a20" roughness={0.45} />
      </mesh>
      <mesh position={[0.05, 0.98, 0.2]} scale={[0.02, 0.022, 0.012]}>
        <sphereGeometry args={[1, 10, 10]} />
        <Clay color="#3b2a20" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.925, 0.205]} scale={[0.045, 0.012, 0.01]}>
        <sphereGeometry args={[1, 12, 8]} />
        <Clay color="#b56b5c" />
      </mesh>
    </group>
  );
}

function CameraRig({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<Group>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((state, delta) => {
    if (!group.current) return;
    if (reducedMotion) {
      group.current.rotation.set(0, 0, 0);
      return;
    }
    const damp = Math.min(1, delta * 2.2);
    group.current.rotation.y = MathUtils.lerp(
      group.current.rotation.y,
      pointer.current.x * 0.04,
      damp,
    );
    group.current.rotation.x = MathUtils.lerp(
      group.current.rotation.x,
      -pointer.current.y * 0.02,
      damp,
    );
    // gentle idle orbit hint
    const t = state.clock.elapsedTime;
    group.current.position.y = Math.sin(t * 0.35) * 0.02;
  });

  return (
    <group ref={group}>
      <SceneContent reducedMotion={reducedMotion} />
    </group>
  );
}

function SceneContent({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <group position={[0, -0.85, 0]}>
      {/* floor disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[4.2, 64]} />
        <Clay color="#e8dccf" roughness={0.95} />
      </mesh>

      <group position={[0, 0, -0.15]}>
        <Couch />
        <Avatar reducedMotion={reducedMotion} />

        {/* cat sleeping on lap */}
        <group position={[0.08, 0.7, 0.36]} rotation={[0.1, -0.55, 0]} scale={1}>
          <Cat color="#e0b07a" pose="sleep" reducedMotion={reducedMotion} />
        </group>

        {/* cushion */}
        <RoundedBox
          args={[0.35, 0.28, 0.12]}
          radius={0.05}
          smoothness={4}
          castShadow
          position={[-0.72, 0.72, -0.18]}
          rotation={[0.1, 0.4, 0.15]}
        >
          <Clay color="#d8c3a5" />
        </RoundedBox>
      </group>

      {/* cat sleeping on floor, in front-left of the couch */}
      <group position={[-1.35, 0.02, 0.95]} rotation={[0, 0.35, 0]} scale={1.08}>
        <Cat color="#d9d0c4" pose="sleep" reducedMotion={reducedMotion} />
      </group>

      {/* plant on the left, cat sniffing it — front view like the reference */}
      <group position={[-1.55, 0, 0.2]}>
        <Plant />
        <group position={[0.36, 0.02, 0.18]} rotation={[0, -1.15, 0]} scale={0.95}>
          <Cat color="#8f7f6c" pose="sniff" reducedMotion={reducedMotion} />
        </group>
      </group>

      {/* side table + Lenovo T14 on the right */}
      <group position={[1.55, 0, 0.25]} scale={1.05}>
        <SideTable />
        <group position={[0, 0.455, 0.02]} scale={1.05}>
          <Laptop />
        </group>
      </group>
    </group>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.55} color="#f7f3ee" />
      <directionalLight
        position={[4, 7, 3]}
        intensity={1.45}
        color="#fff6eb"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={20}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-4, 3, -2]} intensity={0.4} color="#8b5e3c" />
      <pointLight position={[1.2, 1.2, 1.4]} intensity={0.55} color="#ffd6a8" />
      <spotLight
        position={[0, 5, 2]}
        angle={0.55}
        penumbra={0.7}
        intensity={0.5}
        color="#ffe8d2"
      />
    </>
  );
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export default function HeroScene() {
  const reducedMotion = usePrefersReducedMotion();
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex h-full min-h-[420px] items-center justify-center bg-bg2 text-muted">
        3D scene unavailable
      </div>
    );
  }

  return (
    <div
      className="h-full w-full"
      role="img"
      aria-label="3D scene of Fatin Nooraina on a couch with a Lenovo laptop, a plant, and three cats"
    >
      <SceneErrorBoundary onError={() => setFailed(true)}>
        <Canvas
          className="h-full w-full touch-none"
          dpr={[1, 1.75]}
          shadows
          camera={{ position: [0, 0.68, 6.35], fov: 35, near: 0.1, far: 40 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl, camera }) => {
            gl.setClearColor("#000000", 0);
            camera.lookAt(0, 0.5, 0);
            const canvas = gl.domElement;
            const onLost = (event: Event) => {
              event.preventDefault();
              setFailed(true);
            };
            canvas.addEventListener("webglcontextlost", onLost, false);
          }}
        >
          <Suspense fallback={null}>
            <color attach="background" args={["#efe6db"]} />
            <fog attach="fog" args={["#efe6db", 8, 16]} />
            <Lights />
            <Environment preset="apartment" environmentIntensity={0.35} />
            <CameraRig reducedMotion={reducedMotion} />
            <ContactShadows
              position={[0, -0.84, 0]}
              opacity={0.4}
              scale={12}
              blur={2.8}
              far={5}
              color="#3b2a20"
            />
          </Suspense>
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}
