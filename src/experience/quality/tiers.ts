export type QualityTier = "low" | "medium" | "high";

export type QualitySettings = {
  maxPixelRatio: number;
  /** 0 turns shadows off. */
  shadowMapSize: number;
  bloom: boolean;
  clearcoat: boolean;
  tileSegments: number;
  particles: number;
};

export const qualitySettings: Record<QualityTier, QualitySettings> = {
  high: { maxPixelRatio: 1.75, shadowMapSize: 2048, bloom: true, clearcoat: true, tileSegments: 2, particles: 260 },
  medium: { maxPixelRatio: 1.5, shadowMapSize: 1024, bloom: false, clearcoat: true, tileSegments: 1, particles: 140 },
  low: { maxPixelRatio: 1, shadowMapSize: 0, bloom: false, clearcoat: false, tileSegments: 1, particles: 60 },
};

export type DeviceHints = {
  width: number;
  coarsePointer: boolean;
  cores: number;
  /** Gigabytes, when the browser reports it. */
  memory?: number;
  saveData?: boolean;
};

export function chooseTier({ width, coarsePointer, cores, memory, saveData }: DeviceHints): QualityTier {
  if (saveData || cores <= 2 || (memory !== undefined && memory <= 2)) return "low";
  if (coarsePointer || width < 900 || cores <= 4 || (memory !== undefined && memory <= 4)) return "medium";
  return "high";
}

export const lowerTier = (tier: QualityTier): QualityTier | null =>
  tier === "high" ? "medium" : tier === "medium" ? "low" : null;

type NavigatorHints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

export function detectTier(): QualityTier {
  const hints = navigator as NavigatorHints;
  return chooseTier({
    width: window.innerWidth,
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
    cores: hints.hardwareConcurrency || 4,
    memory: hints.deviceMemory,
    saveData: hints.connection?.saveData,
  });
}

export function supportsWebGL() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
