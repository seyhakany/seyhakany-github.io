"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { openProject } from "@/components/project/projectStore";
import { projects, type Project } from "@/content/portfolio";
import { useGrab } from "../interaction/useGrab";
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

  const handlers = useGrab({
    isReady: () => Math.abs(runtime.stage - screen.stage) < 0.5,
    onHover: (event) => screen.setHover(event !== null, event?.uv),
    onDrag: (dx, dy) => {
      screen.hold(dx, dy);
      invalidate();
    },
    onDrop: () => {
      screen.letGo();
      invalidate();
    },
    onTap: () => openProject(project.id),
  });
  return <primitive object={screen.group} {...handlers} />;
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
