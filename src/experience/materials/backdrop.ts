import { BackSide, Color, ShaderMaterial, Vector3 } from "three";

export function createBackdropMaterial() {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: {
      uTop: { value: new Color() },
      uHorizon: { value: new Color() },
      uGlow: { value: new Color() },
      uTime: { value: 0 },
      uForward: { value: new Vector3(0, 0, -1) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uGlow;
      uniform float uTime;
      uniform vec3 uForward;
      varying vec3 vDirection;

      float dither(vec2 p) {
        return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
      }

      void main() {
        vec3 direction = normalize(vDirection);
        vec3 color = mix(uHorizon, uTop, smoothstep(0.0, 0.55, direction.y));
        // A wide pool of light behind the subject that drifts slowly.
        vec3 center = normalize(uForward + vec3(0.04 * sin(uTime * 0.12), 0.03, 0.0));
        float pool = exp(-20.0 * (1.0 - dot(direction, center)));
        color = mix(color, uGlow, pool * 0.42);
        color += (dither(gl_FragCoord.xy) - 0.5) / 255.0;
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
