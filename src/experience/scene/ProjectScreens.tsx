"use client";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { projects, type Project } from "@/content/portfolio";
import type { Runtime } from "../runtime";
import { ScreenModel, ScreenParts } from "./ScreenModel";
import { createScreenTexture } from "./screenTexture";

type ScreenProps = {
  project: Project;
  index: number;
  runtime: Runtime;
  parts: ScreenParts;
  still: boolean;
};

const setCursor = (cursor: string) => {
  document.documentElement.style.cursor = cursor;
};

const isOverText = (event: ThreeEvent<MouseEvent | PointerEvent>) =>
  event.nativeEvent.target instanceof Element &&
  event.nativeEvent.target.closest("a, button, [data-text]") !== null;

function ProjectScreen({ project, index, runtime, parts, still }: ScreenProps) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const [wanted, setWanted] = useState(false);
  const screen = useMemo(() => new ScreenModel(project, index, parts), [project, index, parts]);

  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    let release: (() => void) | undefined;
    createScreenTexture(project, Math.min(8, gl.capabilities.getMaxAnisotropy()))
      .then((texture) => {
        if (cancelled) {
          texture.dispose();
          return;
        }
        release = () => texture.dispose();
        screen.setTexture(texture);
        invalidate();
      })
      // Without its picture the screen keeps the project's colour; the text still names it.
      .catch(() => undefined);
    return () => {
      cancelled = true;
      screen.setTexture(null);
      release?.();
    };
  }, [gl, invalidate, project, screen, wanted]);

  useEffect(() => () => screen.dispose(), [screen]);

  useFrame(() => {
    if (!wanted && runtime.nearStages[screen.stage]) setWanted(true);
    screen.update(runtime, still);
  });

  const isUsable = (event: ThreeEvent<MouseEvent | PointerEvent>) =>
    Math.abs(runtime.stage - screen.stage) < 0.5 && !isOverText(event);
  const leave = () => {
    screen.setHover(false);
    setCursor("");
  };

  return (
    <primitive
      object={screen.group}
      onPointerMove={(event: ThreeEvent<PointerEvent>) => {
        if (!isUsable(event)) {
          leave();
          return;
        }
        screen.setHover(true, event.uv);
        if (project.live) setCursor("pointer");
      }}
      onPointerOut={leave}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        if (project.live && isUsable(event)) {
          window.open(project.live, "_blank", "noopener,noreferrer");
        }
      }}
    />
  );
}

export function ProjectScreens({ runtime, still }: { runtime: Runtime; still: boolean }) {
  const parts = useMemo(() => new ScreenParts(), []);
  useEffect(() => () => parts.dispose(), [parts]);
  return projects.map((project, index) => (
    <ProjectScreen
      key={project.id}
      project={project}
      index={index}
      runtime={runtime}
      parts={parts}
      still={still}
    />
  ));
}
