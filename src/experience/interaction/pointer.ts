/** Latest pointer position in normalised device coordinates, before smoothing. */
export type PointerTarget = { x: number; y: number; active: boolean };

type Handlers = { onPress: (x: number, y: number) => void };

const isControl = (target: EventTarget | null) =>
  target instanceof Element && target.closest("a, button") !== null;

/** Follows a mouse or pen anywhere on the page. Touch only triggers presses. */
export function trackPointer(target: PointerTarget, { onPress }: Handlers) {
  const toDevice = (event: PointerEvent) => ({
    x: (event.clientX / window.innerWidth) * 2 - 1,
    y: 1 - (event.clientY / window.innerHeight) * 2,
  });
  const move = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    Object.assign(target, toDevice(event), { active: true });
  };
  const leave = () => {
    target.active = false;
  };
  const press = (event: MouseEvent) => {
    if (isControl(event.target)) return;
    onPress(
      (event.clientX / window.innerWidth) * 2 - 1,
      1 - (event.clientY / window.innerHeight) * 2,
    );
  };
  window.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  window.addEventListener("click", press);
  return () => {
    window.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    window.removeEventListener("click", press);
  };
}
