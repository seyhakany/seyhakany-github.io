"use client";
import { useReducedMotion, useSpring } from "motion/react";
import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import { keepInPlace } from "@/components/keepInPlace";
import { SWITCH_END } from "@/components/switch/arrivalScript";
import { useStage } from "@/components/StageProvider";
import { useThemeName } from "@/components/theme/themeStore";
import { WindowIllustration } from "./WindowIllustration";
import { supportsWebGL } from "./quality/tiers";
import styles from "./Experience.module.css";

const SceneCanvas = dynamic(() => import("./SceneCanvas"), { ssr: false });

type Status = "static" | "loading" | "ready" | "unavailable";

/** Falls back to the static page if the scene throws, for example on a driver error. */
class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The 3D layer behind the page. The page is complete without it: the scene loads once
 * the browser is idle, and the illustration stays if WebGL is missing or fails.
 */
export function Experience() {
  const [status, setStatus] = useState<Status>("static");
  const theme = useThemeName();
  const reducedMotion = useReducedMotion() ?? false;
  const stage = useStage();
  const smoothStage = useSpring(stage, { stiffness: 130, damping: 26, mass: 1, restDelta: 0.0005 });

  useEffect(() => {
    const start = () => setStatus(supportsWebGL() ? "loading" : "unavailable");
    // Two scenes at once would stutter, so this one waits for the version switch to finish.
    if (document.documentElement.dataset.switch) {
      window.addEventListener(SWITCH_END, start, { once: true });
      return () => window.removeEventListener(SWITCH_END, start);
    }
    if (typeof window.requestIdleCallback !== "function") {
      const timer = window.setTimeout(start, 200);
      return () => window.clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(start, { timeout: 1500 });
    return () => window.cancelIdleCallback(idle);
  }, []);

  useEffect(() => {
    // The flat pictures leave the page when the scene takes over, which makes it shorter.
    const restore = keepInPlace();
    document.documentElement.dataset.scene = status;
    restore();
  }, [status]);

  const ready = useCallback(() => setStatus("ready"), []);
  const unavailable = useCallback(() => setStatus("unavailable"), []);
  const mounted = status === "loading" || status === "ready";

  return (
    <>
      <div className={styles.illustration} aria-hidden>
        <WindowIllustration />
      </div>
      <div className={styles.canvas} aria-hidden data-scene-layer>
        {mounted && (
          <SceneBoundary onError={unavailable}>
            <SceneCanvas
              stage={reducedMotion ? stage : smoothStage}
              theme={theme}
              reducedMotion={reducedMotion}
              onReady={ready}
              onLost={unavailable}
            />
          </SceneBoundary>
        )}
      </div>
    </>
  );
}
