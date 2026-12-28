import type { ThreeEvent } from "@react-three/fiber";

/** Movement in pixels that makes a press a drag instead of a tap. */
export const TAP = 6;

export const setCursor = (cursor: string) => {
  document.documentElement.style.cursor = cursor;
};

/** Text, controls and dialogs sit in front of the scene, so it ignores the pointer there. */
export const isOverPage = (event: ThreeEvent<MouseEvent | PointerEvent>) =>
  event.nativeEvent.target instanceof Element &&
  event.nativeEvent.target.closest("a, button, dialog, [data-text]") !== null;

/** Follows a pointer anywhere on the page until it is let go. Returns a way to end it early. */
export function followDrag(
  { pointerId, clientX, clientY }: PointerEvent,
  onMove: (dx: number, dy: number) => void,
  onEnd: () => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  const { style } = document.documentElement;
  const end = () => {
    if (signal.aborted) return;
    controller.abort();
    style.userSelect = "";
    setCursor("");
    onEnd();
  };
  // Without this, dragging would select the text beside the object.
  style.userSelect = "none";
  setCursor("grabbing");
  window.addEventListener(
    "pointermove",
    (event) => event.pointerId === pointerId && onMove(event.clientX - clientX, event.clientY - clientY),
    { signal },
  );
  for (const type of ["pointerup", "pointercancel"] as const) {
    window.addEventListener(type, (event) => event.pointerId === pointerId && end(), { signal });
  }
  return end;
}
