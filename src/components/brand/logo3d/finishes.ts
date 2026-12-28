import {
  Color,
  DataTexture,
  LinearFilter,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
} from "three";

export type Finish = "brand" | "chrome" | "glass";

export const palette = {
  purple: "#7038f5",
  blue: "#2f6bff",
  cyan: "#22d3ee",
  silver: "#c6ccda",
  midnight: "#070a20",
} as const;

/** Uniforms shared by the letters and their fragments. */
export interface LogoUniforms {
  /** 0: fragments scattered and invisible. 1: every fragment in place. */
  uAssemble: { value: number };
  /** Position of the 45 degree line that turns raw metal into polish. */
  uSweep: { value: number };
}

export const createUniforms = (): LogoUniforms => ({
  uAssemble: { value: 0 },
  uSweep: { value: -3 },
});

/** Purple to blue to cyan with the same stops as the flat logo. */
export function createGradientTexture() {
  const width = 128;
  const stops: [number, Color][] = [
    [0, new Color(palette.purple)],
    [0.55, new Color(palette.blue)],
    [1, new Color(palette.cyan)],
  ];
  const data = new Uint8Array(width * 4);
  const mixed = new Color();
  for (let i = 0; i < width; i += 1) {
    const t = i / (width - 1);
    const [from, to] = t < stops[1][0] ? [stops[0], stops[1]] : [stops[1], stops[2]];
    mixed.lerpColors(from[1], to[1], (t - from[0]) / (to[0] - from[0])).getRGB(mixed, SRGBColorSpace);
    data.set([mixed.r * 255, mixed.g * 255, mixed.b * 255, 255], i * 4);
  }
  const texture = new DataTexture(data, width, 1);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function applyFinish(
  material: MeshPhysicalMaterial,
  finish: Finish,
  gradient: DataTexture,
) {
  const glass = finish === "glass";
  material.map = finish === "chrome" ? null : gradient;
  material.color.set(finish === "chrome" ? "#eef1f8" : "#ffffff");
  material.metalness = glass ? 0 : 1;
  material.roughness = finish === "brand" ? 0.18 : 0.06;
  material.envMapIntensity = finish === "brand" ? 1.9 : 1.15;
  material.clearcoat = finish === "chrome" ? 0 : 0.7;
  material.clearcoatRoughness = 0.06;
  material.transmission = glass ? 0.82 : 0;
  material.thickness = glass ? 0.45 : 0;
  material.ior = 1.5;
  material.iridescence = glass ? 1 : 0;
  material.iridescenceIOR = 1.6;
  material.needsUpdate = true;
}

/** Shows only the part of the letters that the polish line has passed. */
export function createSolidMaterial(uniforms: LogoUniforms) {
  const material = new MeshPhysicalMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vSweep;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSweep = position.x - position.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vSweep;\nuniform float uSweep;")
      .replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif (vSweep > uSweep) discard;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.75, 0.9, 1.0) * smoothstep(0.16, 0.0, uSweep - vSweep);",
      );
  };
  material.customProgramCacheKey = () => "sk-solid";
  return material;
}

/** Raw silver pieces that fly in, then give way to the polished letters. */
export function createFragmentMaterial(uniforms: LogoUniforms) {
  const material = new MeshStandardMaterial({
    color: palette.silver,
    metalness: 0.9,
    roughness: 0.42,
    envMapIntensity: 0.75,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
attribute vec3 aCenter;
attribute vec4 aFlight;
attribute vec4 aSpin;
uniform float uAssemble;
varying float vSweep;
vec3 turn(vec3 v, vec3 k, float a) {
  return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1.0 - cos(a));
}`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `float local = clamp((uAssemble - aFlight.w * 0.45) / 0.55, 0.0, 1.0);
float away = pow(1.0 - local, 3.0);
vec3 objectNormal = turn(normal, aSpin.xyz, aSpin.w * away);`,
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `vec3 transformed = aCenter
  + turn(position - aCenter, aSpin.xyz, aSpin.w * away) * smoothstep(0.0, 0.3, local)
  + aFlight.xyz * away;
vSweep = position.x - position.y;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vSweep;\nuniform float uSweep;")
      .replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif (vSweep <= uSweep) discard;",
      );
  };
  material.customProgramCacheKey = () => "sk-fragments";
  return material;
}
