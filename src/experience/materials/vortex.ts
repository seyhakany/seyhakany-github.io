import { Color, FramebufferTexture, ShaderMaterial, Vector2 } from "three";

/**
 * Winds the finished picture up into a vortex. What is swallowed leaves the new theme's sky behind.
 */
export function createVortexMaterial() {
  return new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uPicture: { value: null as FramebufferTexture | null },
      uCentre: { value: new Vector2() },
      uSize: { value: new Vector2(1, 1) },
      uTop: { value: new Color() },
      uHorizon: { value: new Color() },
      uSwallowed: { value: 0 },
      uTime: { value: 0 },
      uTwist: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPicture;
      uniform vec2 uCentre;
      uniform vec2 uSize;
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform float uSwallowed;
      uniform float uTime;
      uniform float uTwist;
      varying vec2 vUv;

      vec2 turn(vec2 p, float angle) {
        float c = cos(angle);
        float s = sin(angle);
        return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
      }

      void main() {
        gl_FragColor = vec4(mix(uHorizon, uTop, smoothstep(0.35, 1.0, vUv.y)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 color = gl_FragColor.rgb;

        // Lengths are shares of the shorter side of the screen.
        float unit = min(uSize.x, uSize.y);
        vec2 d = (vUv - uCentre) * uSize / unit;
        float r = length(d);

        // The picture shrinks and winds up, most of all close to the vortex.
        float near = exp(-r * 2.8);
        float left = max(pow(1.0 - uSwallowed, 1.0 + 0.4 * near), 0.0005);
        vec2 from = turn(d / left, uTwist * uSwallowed * (0.5 + 7.0 * near));
        vec2 uv = uCentre + from * unit / uSize;
        vec2 inside = min(uv, 1.0 - uv);
        float soft = 0.22 * smoothstep(0.0, 0.12, uSwallowed) + 0.0001;
        float there = smoothstep(-0.0001, soft, min(inside.x, inside.y));
        there = mix(1.0, there, smoothstep(0.0, 0.03, uSwallowed)) * step(0.0, min(inside.x, inside.y) + 0.0005);
        there *= 1.0 - smoothstep(0.93, 1.0, uSwallowed);
        color = mix(color, texture2D(uPicture, clamp(uv, 0.0, 1.0)).rgb, there);

        // Faint arms show the current even where the picture is empty.
        float arms = sin(3.0 * atan(d.y, d.x) + uTwist * (log(r + 0.02) * 5.0 + uTime * 9.0));
        float current = smoothstep(0.02, 0.35, uSwallowed) * exp(-r * 1.9);
        color = mix(color, arms > 0.0 ? vec3(0.55, 0.45, 1.0) : vec3(0.05, 0.03, 0.2), abs(arms) * current * 0.24);

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}
