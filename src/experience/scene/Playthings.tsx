"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { Vector3, type Mesh } from "three";
import { useContent } from "@/components/language/languageStore";
import { experience, skills } from "@/content/portfolio";
import { holdSpin, sendMarker, startBurst } from "../animation/play";
import { STEP_LIFT, stepSpots } from "../formations/careerSteps";
import { useGrab } from "../interaction/useGrab";
import type { Runtime } from "../runtime";
import { ABOUT, CONTACT, FIRST_SKILL, STUDIO_Z } from "../stages";

type Props = { runtime: Runtime; still: boolean };

const isAt = (runtime: Runtime, stage: number) => Math.abs(runtime.stage - stage) < 0.4;

/** Turned by a drag. The box is never drawn; it only gives the tiles an area to hold. */
function LogoHandle({ index, runtime }: { index: number; runtime: Runtime }) {
  const invalidate = useThree((state) => state.invalidate);
  const start = useRef(0);
  const handlers = useGrab({
    isReady: () => isAt(runtime, FIRST_SKILL + index),
    onDrag: (dx, _dy, first) => {
      if (first) start.current = runtime.play.spins[index].angle;
      holdSpin(runtime.play, index, start.current + dx * 0.012);
      invalidate();
    },
    onDrop: () => {
      holdSpin(runtime.play, index, null);
      invalidate();
    },
  });
  return (
    <mesh visible={false} position={[0, 0, STUDIO_Z]} {...handlers}>
      <boxGeometry args={[8, 7, 1]} />
    </mesh>
  );
}

function StepTarget({ index, runtime }: { index: number; runtime: Runtime }) {
  const invalidate = useThree((state) => state.invalidate);
  const { x, top, width, depth, height } = stepSpots[index];
  const handlers = useGrab({
    isReady: () => isAt(runtime, ABOUT),
    onTap: () => {
      sendMarker(runtime.play, index);
      invalidate();
    },
  });
  return (
    <mesh visible={false} position={[x, top - height / 2, STUDIO_Z]} {...handlers}>
      <boxGeometry args={[width, height, depth]} />
    </mesh>
  );
}

function MarkTarget({ runtime, still }: Props) {
  const handlers = useGrab({
    isReady: () => !still && isAt(runtime, CONTACT),
    onTap: ({ point }) => startBurst(runtime.play, point.x, point.y, runtime.time),
  });
  return (
    <mesh visible={false} position={[0, 0, STUDIO_Z]} {...handlers}>
      <boxGeometry args={[8, 5.6, 0.9]} />
    </mesh>
  );
}

/** Hops along the steps with the name of the role above it. */
function Marker({ runtime, still, labelRef }: Props & { labelRef: RefObject<HTMLDivElement | null> }) {
  const { jobs } = useContent();
  const roles = jobs.flatMap((job) => job.roles);
  const ref = useRef<Mesh>(null);
  const point = useRef(new Vector3());
  useFrame(({ camera, size }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const away = Math.abs(runtime.stage - ABOUT);
    const { marker, steps } = runtime.play;
    const shown = 1 - Math.min(1, Math.max(0, (away - 0.12) / 0.25));
    mesh.visible = shown > 0;
    const element = labelRef.current;
    if (element) element.style.opacity = String(shown);
    if (!shown) return;
    const from = stepSpots[marker.from];
    const to = stepSpots[marker.to];
    const t = marker.progress;
    const ground = (from.top + steps[marker.from] * STEP_LIFT) * (1 - t) + (to.top + steps[marker.to] * STEP_LIFT) * t;
    const hop = Math.sin(Math.PI * t) * 0.9;
    // Squashes a little on landing.
    const squash = still ? 0 : Math.max(0, 1 - Math.abs(t - 0.95) / 0.12) * 0.22 * (from === to ? 0 : 1);
    mesh.position.set(from.x + (to.x - from.x) * t, ground + hop + 0.34 * (1 - squash), STUDIO_Z);
    mesh.scale.set(shown * (1 + squash), shown * (1 - squash), shown * (1 + squash));
    mesh.rotation.y = runtime.time * 0.9;
    if (!element) return;
    const text = roles[t > 0.5 ? marker.to : marker.from];
    if (element.textContent !== text) element.textContent = text;
    camera.updateMatrixWorld();
    point.current.set(mesh.position.x, mesh.position.y + 0.62, STUDIO_Z).project(camera);
    const x = (point.current.x * 0.5 + 0.5) * size.width;
    const y = (0.5 - point.current.y * 0.5) * size.height;
    // Kept inside narrow screens.
    const half = element.offsetWidth / 2 + 8;
    const inside = Math.min(size.width - half, Math.max(half, x));
    element.style.transform = `translate(${inside}px, ${y}px) translate(-50%, -100%)`;
  });
  return (
    <mesh ref={ref} castShadow raycast={() => null}>
      <octahedronGeometry args={[0.34, 0]} />
      <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.55} metalness={0.5} roughness={0.15} flatShading />
    </mesh>
  );
}

/** The parts of the scene that answer a visitor's hand, besides the project screens. */
export function Playthings({ runtime, still, labelRef }: Props & { labelRef: RefObject<HTMLDivElement | null> }) {
  return (
    <>
      {skills.map(({ id }, index) => (
        <LogoHandle key={id} index={index} runtime={runtime} />
      ))}
      {experience.flatMap((job) => job.roles).map((role, index) => (
        <StepTarget key={role} index={index} runtime={runtime} />
      ))}
      <Marker runtime={runtime} still={still} labelRef={labelRef} />
      <MarkTarget runtime={runtime} still={still} />
    </>
  );
}
