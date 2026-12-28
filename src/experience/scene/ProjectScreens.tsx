"use client";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { openPicture } from "@/components/picture/pictureStore";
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

/** Movement in pixels that makes a press a drag instead of a tap. */
const TAP = 6;

const setCursor = (cursor: string) => {
  document.documentElement.style.cursor = cursor;
};

const isOverText = (event: ThreeEvent<MouseEvent | PointerEvent>) =>
  event.nativeEvent.target instanceof Element &&
  event.nativeEvent.target.closest("a, button, dialog, [data-text]") !== null;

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

  const release = useRef<(() => void) | null>(null);
  useEffect(() => () => release.current?.(), []);
  useEffect(() => () => screen.dispose(), [screen]);

  useFrame(() => {
    if (!wanted && runtime.nearStages[screen.stage]) setWanted(true);
    screen.update(runtime, still);
  });

  const isUsable = (event: ThreeEvent<MouseEvent | PointerEvent>) =>
    Math.abs(runtime.stage - screen.stage) < 0.5 && !isOverText(event);
  const leave = () => {
    screen.setHover(false);
    if (!release.current) setCursor("");
  };

  /** Follows the pointer anywhere on the page until it is let go. */
  const grab = (event: PointerEvent) => {
    release.current?.();
    const { pointerId, clientX, clientY } = event;
    const controller = new AbortController();
    const { signal } = controller;
    const end = () => {
      controller.abort();
      release.current = null;
      screen.letGo();
      invalidate();
      document.documentElement.style.userSelect = "";
      setCursor("");
    };
    release.current = end;
    // Without this, dragging would select the text beside the screen.
    document.documentElement.style.userSelect = "none";
    setCursor("grabbing");
    window.addEventListener(
      "pointermove",
      (move) => {
        if (move.pointerId !== pointerId) return;
        screen.hold(move.clientX - clientX, move.clientY - clientY);
        invalidate();
      },
      { signal },
    );
    for (const type of ["pointerup", "pointercancel"] as const) {
      window.addEventListener(type, (up) => up.pointerId === pointerId && end(), { signal });
    }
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
        if (!release.current) setCursor("grab");
      }}
      onPointerOut={leave}
      onPointerDown={(event: ThreeEvent<PointerEvent>) => {
        if (event.button === 0 && isUsable(event)) grab(event.nativeEvent);
      }}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        if (event.delta <= TAP && isUsable(event)) openPicture(project.id);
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
