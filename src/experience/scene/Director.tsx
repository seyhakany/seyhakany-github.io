"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import type { PerspectiveCamera } from "three";
import { CameraDirector } from "../animation/CameraDirector";
import { diveTarget, setCanDive, subscribe } from "@/components/project/projectStore";
import { currentWord, onWord } from "@/components/writing/wordStore";
import { trackPointer } from "../interaction/pointer";
import type { Runtime, SceneInputs } from "../runtime";

/** Runs first in every frame, so the other systems all read the same state. */
export function Director({ runtime, stage, reducedMotion }: { runtime: Runtime } & Omit<SceneInputs, "theme">) {
  const invalidate = useThree((state) => state.invalidate);
  const [director] = useState(() => new CameraDirector());

  useEffect(() => {
    if (!reducedMotion) {
      return trackPointer(director.pointer, {
        onPress: (x, y) => director.press(runtime, x, y),
      });
    }
    // Only redraw when the visitor reaches another stage.
    let last = Math.round(stage.get());
    return stage.on("change", (value) => {
      const next = Math.round(value);
      if (next !== last) invalidate();
      last = next;
    });
  }, [director, invalidate, reducedMotion, runtime, stage]);

  useEffect(() => {
    const follow = () => director.flyTo(diveTarget());
    follow();
    setCanDive(!reducedMotion);
    const stop = subscribe(follow);
    return () => {
      stop();
      setCanDive(false);
    };
  }, [director, reducedMotion]);

  useEffect(() => {
    const follow = () => {
      director.write(currentWord());
      invalidate();
    };
    follow();
    return onWord(follow);
  }, [director, invalidate]);

  useFrame(({ camera, size }, delta) => {
    if (reducedMotion) director.advanceStill(runtime, stage.get());
    else director.advance(runtime, stage.get(), delta);
    director.frame(runtime, camera as PerspectiveCamera, size.width, size.height);
  });
  return null;
}
