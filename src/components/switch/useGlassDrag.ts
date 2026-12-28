"use client";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";

/** Movement in pixels that turns a tap into a drag. */
const DRAG_START = 4;
/** How long the lens stays lifted after a release, so it is seen sliding. */
const SETTLE = 280;

type Drag = { pointer: number; startX: number; from: number; step: number; moved: boolean };

type Options = {
  drop: RefObject<HTMLElement | null>;
  /** 0 for the left option, 1 for the right one. */
  chosen: number;
  /** Called while the drop is over another option. */
  onHover: (index: number) => void;
  /** Called when the drop is let go. */
  onDrop: (index: number) => void;
};

/** Lets the drop of a two-part switch be lifted, dragged and let go, like the controls on iOS. */
export function useGlassDrag({ drop, chosen, onHover, onDrop }: Options) {
  const [lifted, setLifted] = useState(false);
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const positionOf = (event: PointerEvent, { startX, from, step }: Drag) =>
    Math.min(step, Math.max(0, from + event.clientX - startX));

  const release = () => {
    drag.current = null;
    drop.current?.style.removeProperty("translate");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLifted(false), SETTLE);
  };

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      dragged.current = false;
      const element = drop.current;
      if (!element || event.button !== 0 || !event.isPrimary) return;
      // The options touch the bar's inner edges, so the free space is what the drop can travel.
      const step = event.currentTarget.clientWidth - element.offsetWidth - element.offsetLeft * 2;
      // The shrunken switch shows a single option, so there is nowhere to drag to.
      if (step < element.offsetWidth / 2) return;
      drag.current = { pointer: event.pointerId, startX: event.clientX, from: chosen * step, step, moved: false };
      window.clearTimeout(timer.current);
      setLifted(true);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const state = drag.current;
      if (!state || state.pointer !== event.pointerId) return;
      if (!state.moved && Math.abs(event.clientX - state.startX) < DRAG_START) return;
      if (!state.moved) {
        state.moved = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      const x = positionOf(event, state);
      drop.current?.style.setProperty("translate", `${x}px 0`);
      onHover(x > state.step / 2 ? 1 : 0);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const state = drag.current;
      if (!state || state.pointer !== event.pointerId) return;
      release();
      if (!state.moved) return;
      dragged.current = true;
      onDrop(positionOf(event, state) > state.step / 2 ? 1 : 0);
    },
    onPointerCancel() {
      if (!drag.current) return;
      const { from } = drag.current;
      release();
      onHover(from > 0 ? 1 : 0);
    },
    /** The browser may add a click to the end of a drag; clicks from code or keys have no detail. */
    onClickCapture(event: MouseEvent) {
      if (!dragged.current || event.detail === 0) return;
      dragged.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
  return { lifted, handlers };
}
