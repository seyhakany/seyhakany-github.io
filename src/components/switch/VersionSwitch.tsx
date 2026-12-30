"use client";
import { useEffect } from "react";
import { supportsWebGL } from "@/experience/quality/tiers";
import { SWITCH_END, SWITCH_KEY } from "./arrivalScript";
import { loadPictures, type VersionId } from "./pictures";
import "./switch.css";

/** How long a click may wait for the 3D code before the browser simply follows the link. */
const PATIENCE = 2500;

const load = () => import("./switchScene");
const wait = (time: number) => new Promise<null>((resolve) => setTimeout(resolve, time, null));

async function mountScene(current: VersionId) {
  const [{ createSwitchScene }, pictures] = await Promise.all([load(), loadPictures(current)]);
  const canvas = document.createElement("canvas");
  canvas.className = "version-switch-canvas";
  canvas.setAttribute("aria-hidden", "true");
  try {
    const scene = await createSwitchScene(canvas, pictures);
    return {
      scene,
      show: () => document.body.append(canvas),
      remove() {
        scene.dispose();
        canvas.remove();
      },
    };
  } catch (error) {
    canvas.remove();
    throw error;
  }
}

type Mounted = Awaited<ReturnType<typeof mountScene>>;

/**
 * Plays the 3D switch for every link marked with data-switch-version. Those are ordinary links,
 * so they also work without JavaScript or WebGL, in a new tab, and with reduced motion.
 */
export function VersionSwitch({ current }: { current: VersionId }) {
  useEffect(() => {
    const root = document.documentElement;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const listeners = new AbortController();
    const { signal } = listeners;
    let mounted: Mounted | null = null;
    let busy = false;

    const clear = () => {
      mounted?.remove();
      mounted = null;
      busy = false;
    };

    /** Shows the page and lets its own 3D scene start. */
    const finish = () => {
      clear();
      if (!root.dataset.switch) return;
      delete root.dataset.switch;
      root.style.removeProperty("--switch-picture");
      window.dispatchEvent(new Event(SWITCH_END));
    };

    const arrive = async () => {
      busy = true;
      try {
        // The pictures start with the version that the visitor is leaving.
        const next = await mountScene(current === "new" ? "classic" : "new");
        // The time limit may have uncovered the page already.
        if (signal.aborted || !root.dataset.switch) {
          next.remove();
          return;
        }
        mounted = next;
        mounted.scene.showClosed();
        mounted.show();
        root.dataset.switch = "opening";
        await mounted.scene.open();
      } catch {
        // Without the scene the page is simply uncovered.
      } finally {
        if (!signal.aborted) finish();
      }
    };

    const leave = async (href: string) => {
      busy = true;
      // Warms the cache, so the next page is ready when the wall has closed.
      fetch(href).catch(() => undefined);
      try {
        const mounting = mountScene(current);
        const next = await Promise.race([mounting, wait(PATIENCE)]);
        if (!next) void mounting.then((late) => late.remove()).catch(() => undefined);
        else if (signal.aborted) next.remove();
        else {
          mounted = next;
          mounted.show();
          const picture = await mounted.scene.close();
          sessionStorage.setItem(SWITCH_KEY, picture);
          // The switch takes the place of the brand intro.
          sessionStorage.setItem("sk-intro", "1");
        }
      } catch {
        // The link still works without the animation.
      }
      window.location.assign(href);
    };

    document.addEventListener(
      "click",
      (event) => {
        const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[data-switch-version]");
        if (!link || event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (busy) {
          event.preventDefault();
          return;
        }
        if (calm.matches || !supportsWebGL()) return;
        event.preventDefault();
        void leave(link.href);
      },
      { signal },
    );
    // Coming back with the browser's Back button must not show the closed wall.
    window.addEventListener("pageshow", (event) => event.persisted && clear(), { signal });

    if (root.dataset.switch) void arrive();
    const preload = window.setTimeout(() => {
      if (!calm.matches) void Promise.all([load(), loadPictures(current)]).catch(() => undefined);
    }, 2500);

    return () => {
      window.clearTimeout(preload);
      listeners.abort();
      clear();
    };
  }, [current]);
  return null;
}
