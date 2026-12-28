"use client";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";

/** Movement in pixels that turns a press into a drag. */
const DRAG_START = 4;
/** How long the lens stays lifted after a release, so it is seen sliding. */
const SETTLE = 280;

type Slot = { index: number; x: number; centre: number };
type Drag = { pointer: number; startX: number; from: number; half: number; slots: Slot[]; moved: boolean };

type Options = {
  drop: RefObject<HTMLElement | null>;
  /** The elements the drop can rest on, from left to right. Hidden ones are skipped. */
  items: () => HTMLElement[];
  /** Index of the item the drop rests on. */
  chosen: number;
  /** Called while the drop is over another item. */
  onHover: (index: number) => void;
  /** Called when a dragged drop is let go. */
  onDrop: (index: number) => void;
  onCancel: () => void;
};

/** The slot whose centre is nearest to the given one. */
export function nearestSlot<T extends { centre: number }>(slots: T[], centre: number) {
  return slots.reduce((best, slot) =>
    Math.abs(slot.centre - centre) < Math.abs(best.centre - centre) ? slot : best,
  );
}

/** Lets the highlight of a row be lifted, dragged and let go, like the glass controls on iOS. */
export function useGlassDrag({ drop, items, chosen, onHover, onDrop, onCancel }: Options) {
  const [lifted, setLifted] = useState(false);
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const track = (event: PointerEvent, { startX, from, half, slots }: Drag) => {
    const x = Math.min(slots[slots.length - 1].x, Math.max(slots[0].x, from + event.clientX - startX));
    return { x, index: nearestSlot(slots, x + half).index };
  };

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
      const slots = items().flatMap((item, index) => {
        const x = item.offsetLeft - element.offsetLeft;
        return item.offsetWidth > 0 ? [{ index, x, centre: x + item.offsetWidth / 2 }] : [];
      });
      const start = slots.find(({ index }) => index === chosen);
      // A row that shows a single item has nowhere to drag to.
      if (!start || slots.length < 2) return;
      drag.current = {
        pointer: event.pointerId,
        startX: event.clientX,
        from: start.x,
        half: start.centre - start.x,
        slots,
        moved: false,
      };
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
      const { x, index } = track(event, state);
      drop.current?.style.setProperty("translate", `${x}px 0`);
      onHover(index);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const state = drag.current;
      if (!state || state.pointer !== event.pointerId) return;
      release();
      if (!state.moved) return;
      dragged.current = true;
      onDrop(track(event, state).index);
    },
    onPointerCancel() {
      if (!drag.current) return;
      release();
      onCancel();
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
