import { MeshPhysicalMaterial, MeshStandardMaterial } from "three";

/**
 * Polished, lacquered metal: a physically based material with three additions compiled into
 * its shader. Each tile can glow, edges catch a cool rim, and the finish varies slightly.
 */
export function createTileMaterial(options: { clearcoat: boolean }) {
  const material = options.clearcoat
    ? new MeshPhysicalMaterial({
        metalness: 0.55,
        roughness: 0.28,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        iridescence: 0.5,
        iridescenceIOR: 1.45,
      })
    : new MeshStandardMaterial({ metalness: 0.35, roughness: 0.38 });
  material.envMapIntensity = 1.25;

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float glow;
        varying float vGlow;
        varying vec3 vFinish;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vGlow = glow;
        vFinish = position * 3.0 + instanceMatrix[3].xyz * 1.7;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying float vGlow;
        varying vec3 vFinish;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor += 0.07 * sin(vFinish.x + sin(vFinish.y * 1.3)) * sin(vFinish.z + vFinish.y);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);
        totalEmissiveRadiance += diffuseColor.rgb * vGlow + vec3(0.16, 0.12, 0.38) * rim;`,
      );
  };
  material.customProgramCacheKey = () => `tile-${options.clearcoat}`;
  return material;
}
