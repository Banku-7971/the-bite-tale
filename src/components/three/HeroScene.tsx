"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";

// ── Scroll-driven 3D hero: procedural burger that explodes into its layers
// as you scroll, with gold dust particles and mouse parallax. Everything is
// generated from primitives — no model downloads, nothing to fetch.

type V3 = [number, number, number];

type LayerDef = {
  key: string;
  rest: V3;
  boom: V3;
  /** z-tilt at full explode */
  spin: number;
  /** extra y-rotation at full explode */
  yaw: number;
  node: React.ReactNode;
};

const BUN = "#d99a4e";
const PATTY = "#5b3a1e";
const CHEESE = "#f2ad1d";
const LETTUCE = "#5c9415";
const TOMATO = "#d9481f";

// Sesame seeds on the top bun — deterministic golden-angle scatter so the
// arrangement looks natural without Math.random() flicker.
function SesameSeeds() {
  const seeds = useMemo(() => {
    const out: { p: V3; r: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const theta = i * 2.399;
      const polar = 0.22 + (i % 4) * 0.3;
      const r = 1.28;
      out.push({
        p: [
          Math.sin(polar) * Math.cos(theta) * r,
          Math.cos(polar) * r * 0.78,
          Math.sin(polar) * Math.sin(theta) * r,
        ],
        r: theta,
      });
    }
    return out;
  }, []);
  return (
    <>
      {seeds.map((s, i) => (
        <mesh key={i} position={s.p} rotation={[0, s.r, 0.5]} scale={[0.06, 0.028, 0.05]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#fff3dd" roughness={0.5} />
        </mesh>
      ))}
    </>
  );
}

function makeLayers(): LayerDef[] {
  return [
    {
      key: "base",
      rest: [0, -1.23, 0],
      boom: [0, -1.8, 0],
      spin: 0,
      yaw: 0,
      node: (
        <mesh>
          <cylinderGeometry args={[1.34, 1.2, 0.5, 40]} />
          <meshStandardMaterial color={BUN} roughness={0.66} />
        </mesh>
      ),
    },
    {
      key: "patty",
      rest: [0, -0.79, 0],
      boom: [0.12, -0.42, 0.35],
      spin: 0.18,
      yaw: 0.5,
      node: (
        <mesh>
          <cylinderGeometry args={[1.36, 1.36, 0.34, 40]} />
          <meshStandardMaterial color={PATTY} roughness={0.92} />
        </mesh>
      ),
    },
    {
      key: "cheese",
      rest: [0, -0.56, 0],
      boom: [-0.48, 0.46, 0.25],
      spin: -0.35,
      yaw: 0.7,
      node: (
        <mesh rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[2.15, 0.1, 2.15]} />
          <meshStandardMaterial color={CHEESE} roughness={0.42} metalness={0.05} />
        </mesh>
      ),
    },
    {
      key: "lettuce",
      rest: [0, -0.36, 0],
      boom: [0.52, 1.26, -0.3],
      spin: 0.45,
      yaw: -0.6,
      node: (
        <mesh scale={[1, 0.55, 1]}>
          <torusGeometry args={[1.2, 0.26, 10, 36]} />
          <meshStandardMaterial color={LETTUCE} roughness={0.6} />
        </mesh>
      ),
    },
    {
      key: "tomato",
      rest: [0, -0.14, 0],
      boom: [-0.42, 2.1, 0.3],
      spin: -0.4,
      yaw: 0.9,
      node: (
        <mesh>
          <cylinderGeometry args={[1.14, 1.14, 0.18, 36]} />
          <meshStandardMaterial color={TOMATO} roughness={0.5} />
        </mesh>
      ),
    },
    {
      key: "top",
      rest: [0, 0, 0],
      boom: [0.16, 3.0, 0],
      spin: 0.26,
      yaw: 1.2,
      node: (
        <group>
          <mesh scale={[1, 0.78, 1]}>
            <sphereGeometry args={[1.32, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={BUN} roughness={0.6} />
          </mesh>
          <SesameSeeds />
        </group>
      ),
    },
  ];
}

type SceneProps = {
  pointer: React.RefObject<{ x: number; y: number }>;
  startRef: React.RefObject<number | null>;
  reduced: boolean;
};

// Per-frame animation state shared between the burger + camera loops.
// Module scope (client-only, single scene instance) so neither frame loop
// has to mutate a prop ref — the React Compiler forbids that.
const SHARED = { p: 0 };

function Burger({ pointer, startRef, reduced }: SceneProps) {
  const group = useRef<THREE.Group>(null);
  const layers = useMemo(() => makeLayers(), []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const spin = useRef(0);

  useFrame((state, dt) => {
    const delta = Math.min(dt, 0.05);
    // Scroll → explode progress (0 assembled … 1 fully apart).
    const start = startRef.current ?? 0;
    const target = THREE.MathUtils.clamp(
      (window.scrollY - start) / 450,
      0,
      1
    );
    SHARED.p = THREE.MathUtils.damp(SHARED.p, target, 7, delta);

    const p = SHARED.p;
    const g = group.current;
    if (g) {
      if (!reduced) spin.current += delta * 0.3;
      g.rotation.y = spin.current + p * 2.2;
      // mouse parallax tilt (fades out mid-explode)
      const tilt = 1 - p * 0.5;
      g.rotation.x = THREE.MathUtils.damp(
        g.rotation.x,
        -pointer.current.y * 0.22 * tilt,
        5,
        delta
      );
      g.rotation.z = THREE.MathUtils.damp(
        g.rotation.z,
        pointer.current.x * 0.1 * tilt,
        5,
        delta
      );
      g.position.y = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.9) * 0.05;
    }

    // each layer lerps rest → boom
    layers.forEach((def, i) => {
      const o = refs.current[i];
      if (!o) return;
      o.position.set(
        THREE.MathUtils.lerp(def.rest[0], def.boom[0], p),
        THREE.MathUtils.lerp(def.rest[1], def.boom[1], p),
        THREE.MathUtils.lerp(def.rest[2], def.boom[2], p)
      );
      o.rotation.z = def.spin * p;
      o.rotation.y = def.yaw * p;
    });
  });

  return (
    <group ref={group}>
      {layers.map((def, i) => (
        <group
          key={def.key}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={def.rest}
        >
          {def.node}
        </group>
      ))}
    </group>
  );
}

function Scene({ pointer, startRef, reduced }: SceneProps) {
  const dust = useRef<THREE.Group>(null);
  const burger = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05);
    const p = SHARED.p;
    const camera = state.camera;
    // pull the camera back + up as the stack explodes so it all stays framed
    const tz = 7 + p * 2.6;
    const ty = 0.35 + p * 1.15;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, tz, 5, d);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, ty, 5, d);
    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      reduced ? 0 : pointer.current.x * 0.45,
      4,
      d
    );
    camera.lookAt(0, 0.2 + p * 1.2, 0);
    // wide screens: park the burger in the right half so the copy stays clear
    const wide = viewport.width > 8;
    const targetX = wide ? viewport.width * 0.24 : 0;
    if (burger.current) {
      burger.current.position.x = THREE.MathUtils.damp(
        burger.current.position.x,
        targetX,
        4,
        d
      );
    }
    if (dust.current) {
      dust.current.position.x = burger.current?.position.x ?? 0;
      if (!reduced) dust.current.rotation.y += d * 0.04;
      // particles spread outward as the burger explodes
      const s = 1 + p * 0.75;
      dust.current.scale.setScalar(THREE.MathUtils.damp(dust.current.scale.x, s, 6, d));
    }
  });

  return (
    <>
      {/* warm studio lighting — no HDRI downloads, keeps it instant */}
      <ambientLight intensity={1.15} color="#fff1d6" />
      <directionalLight position={[4, 6, 5]} intensity={2.4} color="#fff4e0" />
      <directionalLight position={[-5, 2, -3]} intensity={0.9} color="#ffd9a0" />
      <pointLight position={[0, -3, 2]} intensity={14} distance={14} color={TOMATO} />

      <group ref={burger}>
        <Burger pointer={pointer} startRef={startRef} reduced={reduced} />
        <group ref={dust}>
          <Sparkles
            count={110}
            scale={[6.5, 5, 3.5]}
            size={4}
            speed={reduced ? 0 : 0.4}
            opacity={0.75}
            color="#d99a1f"
          />
        </group>
      </group>
    </>
  );
}

export default function HeroScene({ pointer, startRef, reduced }: SceneProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Pause the render loop entirely once the hero scrolls off-screen.
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "80px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="pointer-events-none absolute inset-0" aria-hidden="true">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ fov: 35, position: [0, 0.35, 7] }}
        onCreated={({ camera }) => camera.lookAt(0, 0.2, 0)}
      >
        <Scene pointer={pointer} startRef={startRef} reduced={reduced} />
      </Canvas>
    </div>
  );
}
