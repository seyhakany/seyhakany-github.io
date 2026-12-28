"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { QualitySettings } from "../quality/tiers";
import type { Runtime, ThemeName } from "../runtime";
import { TileField } from "./TileField";

type Props = { runtime: Runtime; theme: ThemeName; quality: QualitySettings };

export function Tiles({ runtime, theme, quality }: Props) {
  const { clearcoat, tileSegments, shadowMapSize } = quality;
  const field = useMemo(
    () => new TileField({ clearcoat, segments: tileSegments, shadows: shadowMapSize > 0 }),
    [clearcoat, tileSegments, shadowMapSize],
  );
  useEffect(() => () => field.dispose(), [field]);
  useFrame(({ camera }) => field.update(runtime, theme, camera));

  // Tiles answer the pointer through a plane, so per-instance raycasting stays off.
  return <primitive object={field.mesh} raycast={() => null} />;
}
