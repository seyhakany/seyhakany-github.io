import { useSyncExternalStore } from "react";

let open: string | null = null;
const listeners = new Set<() => void>();
const set = (id: string | null) => {
  open = id;
  for (const listener of listeners) listener();
};

/** Shows one project's picture large. Called from the page and from the 3D scene. */
export const openPicture = (projectId: string) => set(projectId);
export const closePicture = () => set(null);

export const useOpenPicture = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => open,
    () => null,
  );
