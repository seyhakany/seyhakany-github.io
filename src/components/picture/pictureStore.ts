import { useSyncExternalStore } from "react";

type Picture = { project: string; kind: "screen" | "phone" };

let open: Picture | null = null;
const listeners = new Set<() => void>();
const set = (picture: Picture | null) => {
  open = picture;
  for (const listener of listeners) listener();
};

/** Shows one project's picture large. Called from the page and from the 3D scene. */
export const openPicture = (project: string, kind: Picture["kind"] = "screen") => set({ project, kind });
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
