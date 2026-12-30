import { flushSync } from "react-dom";
import { changedPath, createGrid, SPLASH_MS } from "@/experience/animation/splash";
import type { SplashScene } from "./splashScene";

/** How long the page's own scene has the graphics card to itself, in milliseconds. */
const HEAD_START = 1200;

/** Set by the 3D layer once its cubes are ready to fly. */
let scene: SplashScene | null = null;
let splashing = false;

const listeners = new Set<() => void>();
export const subscribeSplash = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
/** True while the wave crosses the page. */
export const isSplashing = () => splashing;
const setSplashing = (value: boolean) => {
  splashing = value;
  document.documentElement.toggleAttribute("data-splash", value);
  for (const listener of listeners) listener();
};

const setScene = (value: SplashScene | null) => {
  scene = value;
  document.documentElement.toggleAttribute("data-splash-ready", value !== null);
};

/** Makes the wave ready for the first press. Returns a function that takes it away again. */
export function prepareSplash(shadows: boolean) {
  let gone = false;
  let mine: SplashScene | null = null;
  const load = async () => {
    try {
      const { SplashScene } = await import("./splashScene");
      if (gone) return;
      mine = new SplashScene(shadows);
      await mine.prepare(createGrid(100, 100, { x: 0, y: 0 }));
      if (!gone) setScene(mine);
    } catch {
      // Without the wave the theme changes at once.
    }
  };
  // The page's own scene goes first.
  const timer = window.setTimeout(() => void load(), HEAD_START);
  return () => {
    gone = true;
    window.clearTimeout(timer);
    if (scene === mine) setScene(null);
    mine?.dispose();
  };
}

/** Where the page starts in the browser's picture of it, which can include the address bar. */
function pageOffset() {
  const { transform } = getComputedStyle(document.documentElement, "::view-transition-group(theme-splash)");
  const { e, f } = new DOMMatrixReadOnly(transform === "none" ? "" : transform);
  return { x: e, y: f };
}

/**
 * Throws a wave of cubes across the page, starting at the button. The browser holds a picture of the
 * old theme, and the new one appears behind each cube. Returns false if that is not possible here.
 */
export function throughSplash(button: Element, change: () => void) {
  if (splashing) return true;
  const wave = scene;
  if (!wave || wave.lost || !document.startViewTransition) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const { left, top, width, height } = button.getBoundingClientRect();
  const from = { x: left + width / 2, y: top + height / 2 };
  const { canvas } = wave;
  let over = false;
  setSplashing(true);

  const transition = document.startViewTransition(() => {
    document.body.append(canvas);
    flushSync(change);
  });
  const play = () => {
    const page = canvas.getBoundingClientRect();
    const grid = createGrid(page.width, page.height, from);
    wave.setUp(grid, page.width, page.height);
    const offset = pageOffset();
    const frame = (t: number) => {
      const clipPath = `path("${changedPath(grid, t, offset)}")`;
      return [{ clipPath }, { clipPath }];
    };
    // Renewed in every frame together with the cubes. It also keeps the transition from ending.
    const reveal = document.documentElement.animate(frame(0), {
      // Longer than even a very slow device needs. The last frame ends it.
      duration: 60_000,
      pseudoElement: "::view-transition-new(root)",
    });
    let time = 0;
    let previous = 0;
    const step = (stamp: number) => {
      if (over) return;
      // A slow frame must not swallow the movement.
      time += previous ? Math.min(stamp - previous, 100) : 0;
      previous = stamp;
      const t = time / SPLASH_MS;
      if (t >= 1) {
        transition.skipTransition();
        return;
      }
      (reveal.effect as KeyframeEffect).setKeyframes(frame(t));
      wave.draw(grid, t);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  // The browser refuses the transition when the tab is hidden. The theme changes all the same.
  transition.ready.then(play).catch(() => transition.skipTransition());
  void transition.finished
    .catch(() => undefined)
    .finally(() => {
      over = true;
      canvas.remove();
      if (scene === wave) wave.rest();
      setSplashing(false);
    });
  return true;
}
