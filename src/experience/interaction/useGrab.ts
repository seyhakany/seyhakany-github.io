import { useEffect, useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { TAP, followDrag, isOverPage, setCursor } from "./drag";

type Grab = {
  /** Whether the object is on screen and may react. */
  isReady: () => boolean;
  onDrag?: (dx: number, dy: number, start: boolean) => void;
  onDrop?: () => void;
  onTap?: (event: ThreeEvent<MouseEvent>) => void;
  onHover?: (event: ThreeEvent<PointerEvent> | null) => void;
};

/** Pointer handlers for an object in the scene that can be dragged, tapped or both. */
export function useGrab({ isReady, onDrag, onDrop, onTap, onHover }: Grab) {
  const release = useRef<(() => void) | null>(null);
  useEffect(() => () => release.current?.(), []);
  const usable = (event: ThreeEvent<MouseEvent | PointerEvent>) => isReady() && !isOverPage(event);
  const leave = () => {
    onHover?.(null);
    if (!release.current) setCursor("");
  };
  return {
    onPointerMove(event: ThreeEvent<PointerEvent>) {
      if (!usable(event)) {
        // Several objects share a place at different stages; only the current one sets the cursor.
        if (isReady()) leave();
        return;
      }
      onHover?.(event);
      if (!release.current) setCursor(onDrag ? "grab" : "pointer");
    },
    onPointerOut: () => isReady() && leave(),
    onPointerDown(event: ThreeEvent<PointerEvent>) {
      if (!onDrag || event.button !== 0 || !usable(event)) return;
      event.stopPropagation();
      release.current?.();
      onDrag(0, 0, true);
      release.current = followDrag(
        event.nativeEvent,
        (dx, dy) => onDrag(dx, dy, false),
        () => {
          release.current = null;
          onDrop?.();
        },
      );
    },
    onClick(event: ThreeEvent<MouseEvent>) {
      if (!onTap || event.delta > TAP || !usable(event)) return;
      event.stopPropagation();
      onTap(event);
    },
  };
}
