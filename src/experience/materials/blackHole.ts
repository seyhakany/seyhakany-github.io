import { Color, FramebufferTexture, ShaderMaterial, Vector2 } from "three";

/** Bends the finished picture around a black hole. What falls in leaves the new theme's sky behind. */
export function createBlackHoleMaterial() {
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
      uHole: { value: 0 },
      uSpin: { value: 1 },
      uTwist: { value: 1 },
      uTime: { value: 0 },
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
      uniform float uHole;
      uniform float uSpin;
      uniform float uTwist;
      uniform float uTime;
      varying vec2 vUv;

      vec2 turn(vec2 p, float angle) {
        float c = cos(angle);
        float s = sin(angle);
        return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
      }

      // Threads of glowing dust. The angle only appears in whole turns, so there is no seam.
      float dust(float angle, float r) {
        float flow = angle * uSpin + uTime * 5.0;
        float threads = 0.5 + 0.5 * sin(flow * 2.0 + r * 21.0);
        threads *= 0.6 + 0.4 * sin(flow * 5.0 - r * 47.0 + 1.7);
        return 0.35 + 0.4 * threads + 0.25 * sin(r * 83.0) * sin(flow + r * 9.0);
      }

      vec3 heat(float t) {
        vec3 color = mix(vec3(0.90, 0.98, 1.0), vec3(0.13, 0.83, 0.93), smoothstep(0.0, 0.3, t));
        color = mix(color, vec3(0.18, 0.42, 1.0), smoothstep(0.25, 0.6, t));
        return mix(color, vec3(0.44, 0.22, 0.96), smoothstep(0.55, 1.0, t));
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
        float radius = 0.13 * uHole;

        // The picture shrinks and winds up, most of all close to the hole.
        float near = exp(-r * 2.2);
        float left = max(pow(1.0 - uSwallowed, 1.0 + near), 0.0005);
        float bend = 1.0 - 0.75 * uHole * smoothstep(radius * 4.5, radius, r) * step(0.001, radius);
        vec2 from = turn(d * bend / left, uTwist * uSwallowed * (2.6 + 6.0 * near));
        vec2 uv = uCentre + from * unit / uSize;
        vec2 inside = min(uv, 1.0 - uv);
        float soft = 0.45 * smoothstep(0.0, 0.25, uSwallowed) + 0.0001;
        float there = smoothstep(-0.0001, soft, min(inside.x, inside.y));
        there = mix(1.0, there, smoothstep(0.0, 0.12, uSwallowed)) * step(0.0, min(inside.x, inside.y) + 0.0005);
        there *= 1.0 - smoothstep(0.93, 1.0, uSwallowed);
        color = mix(color, texture2D(uPicture, clamp(uv, 0.0, 1.0)).rgb, there);

        if (radius > 0.0005) {
          float s = r / radius;
          // Light that the hole bends around itself.
          float halo = exp(-max(s - 1.0, 0.0) * 1.5) * 0.5 * uHole;
          color = mix(color, vec3(0.26, 0.22, 0.95), halo);
          float arc = smoothstep(1.0, 1.12, s) * (1.0 - smoothstep(1.3, 1.75, s));
          float angle = atan(d.y, d.x);
          color = mix(color, heat((s - 1.0) * 0.9), arc * clamp(dust(angle, s * 0.3) + 0.3, 0.0, 1.0));
          // The hole itself lets nothing out.
          float edge = 1.5 / (unit * radius);
          color = mix(vec3(0.004, 0.004, 0.016), color, smoothstep(1.0 - edge, 1.0 + edge, s));
          color = mix(color, vec3(0.93, 0.98, 1.0), exp(-pow((s - 1.04) / 0.035, 2.0)));
          // The disc of dust, seen almost from its side. Its far half passes behind the hole.
          vec2 tilted = turn(d, 0.32) / radius;
          vec2 flat_ = vec2(tilted.x, tilted.y * 4.6);
          float q = length(flat_);
          float disc = smoothstep(1.35, 1.6, q) * (1.0 - smoothstep(2.4, 4.1, q));
          disc *= clamp(dust(atan(flat_.y, flat_.x), q * 0.3) + 0.25, 0.0, 1.0);
          // The side that turns towards the visitor shines brighter.
          disc *= 0.78 + 0.22 * sign(uSpin) * clamp(tilted.x * 0.6, -1.0, 1.0);
          disc *= tilted.y > 0.0 ? smoothstep(1.0, 1.05, s) : 1.0;
          color = mix(color, heat((q - 1.35) / 2.4), clamp(disc * 1.15, 0.0, 1.0));
        }
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}
