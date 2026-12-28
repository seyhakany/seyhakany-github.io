import { Color, FramebufferTexture, ShaderMaterial, Vector2 } from "three";

/**
 * Winds the finished picture up into a vortex that starts from an eye with three commas. What is
 * swallowed leaves the new theme's sky behind.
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
      uEye: { value: 0 },
      uTurned: { value: 0 },
      uSpin: { value: 1 },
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
      uniform float uEye;
      uniform float uTurned;
      uniform float uSpin;
      uniform float uTwist;
      varying vec2 vUv;

      vec2 turn(vec2 p, float angle) {
        float c = cos(angle);
        float s = sin(angle);
        return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
      }

      // One comma: a round head on a circle, with a tail that thins out as it bends outwards.
      float comma(vec2 p, float soft) {
        float head = length(p - vec2(0.6, 0.0)) - 0.135;
        float along = clamp(atan(p.y, p.x) / 1.05, 0.0, 1.0);
        float tail = abs(length(p) - (0.655 + 0.12 * along * along)) - 0.085 * (1.0 - along);
        tail = p.y > 0.0 && p.x > -0.2 && along < 1.0 ? tail : 1.0;
        return 1.0 - smoothstep(-soft, soft, min(head, tail));
      }

      // The eye, one unit wide from its middle to its rim. Alpha says how much it covers.
      vec4 eye(vec2 p, float soft) {
        float r = length(p);
        vec3 color = mix(vec3(0.93, 0.10, 0.13), vec3(0.50, 0.01, 0.05), smoothstep(0.15, 0.95, r));
        float dark = 1.0 - smoothstep(0.17 - soft, 0.17 + soft, r);
        dark = max(dark, 0.55 * (1.0 - smoothstep(0.012, 0.012 + soft * 2.0, abs(r - 0.6))));
        dark = max(dark, smoothstep(0.92 - soft, 0.92 + soft, r));
        vec2 q = turn(p, uTurned * uSpin);
        q.y *= -uSpin;
        for (int i = 0; i < 3; i++) dark = max(dark, comma(turn(q, float(i) * 2.0943951), soft));
        color = mix(color, vec3(0.03, 0.0, 0.02), dark);
        float glow = exp(-max(r - 1.0, 0.0) * 5.0) * 0.45;
        float cover = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, r);
        return vec4(mix(vec3(0.80, 0.03, 0.10), color, cover), max(cover * 0.72, glow));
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
        float near = exp(-r * 2.2);
        float left = max(pow(1.0 - uSwallowed, 1.0 + near), 0.0005);
        vec2 from = turn(d / left, uTwist * uSwallowed * (2.6 + 9.0 * near));
        vec2 uv = uCentre + from * unit / uSize;
        vec2 inside = min(uv, 1.0 - uv);
        float soft = 0.45 * smoothstep(0.0, 0.12, uSwallowed) + 0.0001;
        float there = smoothstep(-0.0001, soft, min(inside.x, inside.y));
        there = mix(1.0, there, smoothstep(0.0, 0.03, uSwallowed)) * step(0.0, min(inside.x, inside.y) + 0.0005);
        there *= 1.0 - smoothstep(0.93, 1.0, uSwallowed);
        color = mix(color, texture2D(uPicture, clamp(uv, 0.0, 1.0)).rgb, there);

        // Faint arms show the current even where the picture is empty.
        float arms = sin(3.0 * atan(d.y, d.x) + uTwist * (log(r + 0.02) * 5.0 + uTurned * 3.0));
        float current = smoothstep(0.02, 0.35, uSwallowed) * exp(-r * 2.6);
        color = mix(color, arms > 0.0 ? vec3(0.55, 0.45, 1.0) : vec3(0.05, 0.03, 0.2), abs(arms) * current * 0.32);

        // The eye lies on the picture, so the swirl winds it up and takes it along.
        if (uEye > 0.001) {
          float radius = 0.27 * (0.8 + 0.2 * uEye);
          vec4 iris = eye(from / radius, 0.004 + 1.6 / (unit * radius * left));
          color = mix(color, iris.rgb, iris.a * uEye);
        }
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}
