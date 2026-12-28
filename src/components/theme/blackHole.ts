import { HOLE_MS, SWALLOW_MS, EMPTY_MS, RETURN_MS, TURN_MS, holeAt, spiral } from "@/experience/animation/hole";

type Point = { x: number; y: number };
/** `spin` is 1 for clockwise, on the way to light, and -1 on the way back to dark. */
export type Hole = { startedAt: number; centre: Point; spin: number };

let hole: Hole | null = null;
/** Set by the 3D scene while it can draw the hole: tells where on the screen it opens. */
let findCentre: (() => Point) | null = null;

export const setHoleScene = (find: (() => Point) | null) => void (findCentre = find);
/** The black hole that is open now, if any. */
export const currentHole = () => hole;

/** What the hole takes from the page. The menus stay, so the visitor keeps hold of the page. */
const LOOSE = "main [data-text] > *, main footer, main nav, [data-role-label]";
const STEPS = 14;

/** One half of the journey, as key frames along a spiral around the hole. */
function path(element: Element, { centre, spin }: Hole, inward: boolean): Keyframe[] {
  const box = element.getBoundingClientRect();
  const x = box.left + box.width / 2 - centre.x;
  const y = box.top + box.height / 2 - centre.y;
  return Array.from({ length: STEPS + 1 }, (_, step) => {
    const share = step / STEPS;
    const { swallowed } = holeAt(inward ? share * SWALLOW_MS : SWALLOW_MS + EMPTY_MS + share * RETURN_MS);
    // On its way back everything keeps turning the same way, until it stands still in its place.
    const at = spiral(x, y, swallowed, inward ? spin : -spin);
    return {
      translate: `${at.x}px ${at.y}px`,
      rotate: `${at.angle}rad`,
      scale: Math.max(at.scale, 0.001),
      opacity: Math.min(1, at.scale * 3),
    };
  });
}

const onScreen = (element: Element) => {
  const { top, bottom, width } = element.getBoundingClientRect();
  return width > 0 && bottom > 0 && top < window.innerHeight;
};

/**
 * Lets a black hole swallow the page, calls `change` while the page is gone, and gives the page
 * back. Returns false if there is no moving scene to draw it, so the caller changes at once.
 */
export function throughBlackHole(spin: number, change: () => void) {
  if (hole) return true;
  if (!findCentre) return false;
  const opened: Hole = { startedAt: performance.now(), centre: findCentre(), spin };
  hole = opened;
  const root = document.documentElement;
  root.dataset.hole = "";
  const taken = Array.from(document.querySelectorAll(LOOSE)).filter(onScreen);
  // Every path is measured before the first one starts.
  const inward = taken.map((element) => path(element, opened, true));
  const falling = taken.map((element, i) => element.animate(inward[i], { duration: SWALLOW_MS, fill: "forwards" }));
  window.setTimeout(() => {
    change();
    for (const animation of falling) animation.cancel();
    // The visitor may have scrolled, so what returns is whatever belongs on the screen now.
    const returning = Array.from(document.querySelectorAll(LOOSE)).filter(onScreen);
    const outward = returning.map((element) => path(element, opened, false));
    returning.forEach((element, i) =>
      element.animate(outward[i], { duration: RETURN_MS, delay: SWALLOW_MS + EMPTY_MS - TURN_MS, fill: "backwards" }),
    );
  }, TURN_MS);
  window.setTimeout(() => {
    hole = null;
    delete root.dataset.hole;
  }, HOLE_MS);
  return true;
}
