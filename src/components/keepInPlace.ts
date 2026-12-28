const centreOf = (section: Element) => {
  const { top, height } = section.getBoundingClientRect();
  return top + height / 2;
};

/** Notes which section is on screen. The returned function scrolls it back there after the page has changed height. */
export function keepInPlace() {
  const middle = window.innerHeight / 2;
  const distance = (section: Element) => Math.abs(centreOf(section) - middle);
  const section = Array.from(document.querySelectorAll("[data-stage]")).reduce<Element | null>(
    (nearest, candidate) => (nearest && distance(nearest) <= distance(candidate) ? nearest : candidate),
    null,
  );
  if (!section || window.scrollY === 0) return () => undefined;
  const before = centreOf(section);
  return () => window.scrollBy({ top: centreOf(section) - before, behavior: "instant" });
}
