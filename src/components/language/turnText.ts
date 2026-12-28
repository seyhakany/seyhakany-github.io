/** The lines and labels whose words change. */
const LINES = "main :is(h1, h2, h3, p, li, label), header li a > span:last-child, main :is(a, button):not(p *, li *)";
const OUT_MS = 230;
const IN_MS = 460;
/** Longest wait of the lines furthest from the button. */
const SPREAD_MS = 260;

type Line = { element: Element; delay: number };

/** The lines on the screen, each with a delay that grows with its distance from the button. */
function lines(from: DOMRect): Line[] {
  const reach = Math.hypot(window.innerWidth, window.innerHeight);
  return Array.from(document.querySelectorAll(LINES)).flatMap((element) => {
    const { left, top, bottom, width } = element.getBoundingClientRect();
    if (!width || bottom < 0 || top > window.innerHeight) return [];
    return [{ element, delay: (Math.hypot(left - from.left, top - from.top) / reach) * SPREAD_MS }];
  });
}

/**
 * Turns the text over in a wave that starts at the button, with the other language on the back.
 * `change` runs while every line stands on its edge.
 */
export function turnText(from: DOMRect, change: () => void, done: () => void) {
  const leaving = lines(from).map(({ element, delay }) =>
    element.animate(
      { rotate: ["x 0deg", "x 90deg"], translate: ["0 0", "0 -0.6em"], filter: ["blur(0)", "blur(5px)"] },
      { duration: OUT_MS, delay, easing: "ease-in", fill: "forwards" },
    ),
  );
  window.setTimeout(() => {
    change();
    // The new words are in the page before the next picture is painted.
    requestAnimationFrame(() => {
      for (const animation of leaving) animation.cancel();
      for (const { element, delay } of lines(from)) {
        element.animate(
          { rotate: ["x -90deg", "x 14deg", "x 0deg"], translate: ["0 0.9em", "0 -0.12em", "0 0"], filter: ["blur(5px)", "blur(0)", "blur(0)"] },
          { duration: IN_MS, delay, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" },
        );
      }
    });
    window.setTimeout(done, SPREAD_MS + IN_MS);
  }, OUT_MS + SPREAD_MS);
}
