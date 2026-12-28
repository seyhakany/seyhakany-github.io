import { Color, ShaderMaterial, Vector3 } from "three";

/** Loose pixels that drift around the visitor. Positions wrap, so none are respawned. */
export function createParticleMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uCenter: { value: new Vector3() },
      uColor: { value: new Color() },
      uScale: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCenter;
      uniform float uScale;
      attribute float seed;
      varying float vAlpha;

      const vec3 BOX = vec3(24.0, 12.0, 26.0);

      void main() {
        vec3 drift = vec3(sin(uTime * 0.11 + seed * 40.0), uTime * (0.06 + seed * 0.08), cos(uTime * 0.09 + seed * 60.0));
        vec3 local = mod(position * BOX + drift - uCenter, BOX) - BOX * 0.5;
        vec4 view = viewMatrix * vec4(uCenter + local, 1.0);
        vec3 edge = 1.0 - smoothstep(vec3(0.35), vec3(0.5), abs(local) / BOX);
        vAlpha = edge.x * edge.y * edge.z * (0.25 + 0.55 * seed) * smoothstep(2.0, 5.0, -view.z);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp((0.035 + seed * 0.05) * uScale / -view.z, 1.0, 14.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(uColor, vAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
