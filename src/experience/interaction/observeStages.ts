/** Marks which stages have a section within one screen of the viewport. */
export function observeStages(near: boolean[], onChange: () => void) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        near[Number((entry.target as HTMLElement).dataset.stage)] = entry.isIntersecting;
      }
      onChange();
    },
    { rootMargin: "100% 0px" },
  );
  for (const section of document.querySelectorAll("[data-stage]")) observer.observe(section);
  return () => observer.disconnect();
}
