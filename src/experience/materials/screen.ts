import { Color, ShaderMaterial, Vector2, type Texture } from "three";

/** A project screen that assembles from square cells and ripples under the pointer. */
export function createScreenMaterial(map: Texture | null, tint: string) {
  return new ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uTint: { value: new Color(tint) },
      uReveal: { value: 0 },
      uHover: { value: 0 },
      uPointer: { value: new Vector2(0.5, 0.5) },
      uTime: { value: 0 },
      /** Share of the picture's height that is on screen, and how far down it is scrolled. */
      uWindow: { value: 1 },
      uScroll: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uTint;
      uniform float uReveal;
      uniform float uHover;
      uniform vec2 uPointer;
      uniform float uTime;
      uniform float uWindow;
      uniform float uScroll;
      varying vec2 vUv;

      const vec2 GRID = vec2(24.0, 15.0);

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec2 cell = floor(vUv * GRID);
        vec2 inCell = fract(vUv * GRID) - 0.5;

        // Cells grow from their centres, sweeping from the lower left.
        float order = 0.7 * (cell.x / GRID.x + cell.y / GRID.y) * 0.5 + 0.3 * hash(cell);
        float grow = smoothstep(order * 0.7, order * 0.7 + 0.3, uReveal);
        float distanceToEdge = max(abs(inCell.x), abs(inCell.y));
        float shown = step(distanceToEdge, grow * 0.5 + 0.001) * step(0.001, grow);

        vec2 offset = (vUv - uPointer) * vec2(1.6, 1.0);
        float d = length(offset);
        float ring = sin(d * 34.0 - uTime * 5.0) * exp(-d * 7.0) * uHover;
        vec2 uv = vUv + normalize(offset + 0.0001) * ring * 0.012;

        float top = (1.0 - uWindow) * (1.0 - uScroll);
        vec3 picture = texture2D(uMap, vec2(uv.x, top + clamp(uv.y, 0.0, 1.0) * uWindow)).rgb;
        picture += ring * 0.05;
        vec3 color = mix(uTint, picture, shown);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
