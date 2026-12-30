/**
 * The shaders of the switch between the two versions. Their colours are written as they appear on
 * the screen, so nothing converts them. The page is one unit tall and `uAspect` wide.
 */

/** Cyan, blue and purple. */
const sweep = /* glsl */ `
  vec3 sweep(float x) {
    return mix(mix(vec3(0.13, 0.83, 0.94), vec3(0.18, 0.42, 1.0), smoothstep(0.0, 0.5, x)), vec3(0.52, 0.24, 1.0), smoothstep(0.5, 1.0, x));
  }
`;

const noise = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
`;

/** How late each part of the block turns solid. */
const raw = /* glsl */ `
  float raw(vec2 uv) {
    return noise(uv * vec2(44.0 * uAspect, 44.0)) * 0.8 + uv.y * 0.2;
  }
`;

/** What stands out on the page: bright things on the dark theme, dark things on the light one. */
const relief = /* glsl */ `
  float lum(vec2 u) {
    vec3 c = vec3(0.0);
    for (int i = 0; i < 4; i++) c += texture2D(uPage, u + vec2(float(i / 2) - 0.5, mod(float(i), 2.0) - 0.5) * 0.012).rgb / 4.0;
    float bright = max(c.r, max(c.g, c.b));
    float dark = 1.0 - min(c.r, min(c.g, c.b));
    return mix(bright, dark, uLight);
  }

  float high(vec2 u) {
    return lum(u) * 0.17 * uLift * smoothstep(0.0, 0.16, uUp - u.y);
  }
`;

export const screenVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const surfaceVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vP;
  void main() {
    vUv = uv;
    vN = normalize(normalMatrix * normal);
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    vP = p.xyz;
    gl_Position = projectionMatrix * p;
  }
`;

/** A tunnel of light panels, blurred while it rushes past. */
export const tunnelFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uAspect, uGo, uRush;
  ${noise}
  ${sweep}

  vec3 tunnel(vec2 p, float go) {
    p += 0.05 * vec2(sin(go * 0.35), cos(go * 0.27));
    vec2 q = p / vec2(uAspect, 1.0) * 2.0;
    vec2 b = abs(q);
    float r = pow(pow(b.x, 7.0) + pow(b.y, 7.0), 1.0 / 7.0);
    float z = 1.0 / max(r, 0.012);
    float side = b.x > b.y ? q.y / b.x * 1.7 + (q.x > 0.0 ? 20.0 : 30.0) : q.x / b.y + (q.y > 0.0 ? 40.0 : 50.0);
    float d = z * 1.15 + go;
    vec2 u = vec2(side * 3.5, d * 2.2), i = floor(u), f = fract(u);
    float lit = hash(i);
    vec2 e = min(f, 1.0 - f);
    float line = exp(-min(e.x * 1.3, e.y) * 34.0 / (1.0 + z * 0.12));
    vec3 col = sweep(fract(d * 0.05 + side * 0.015));
    vec3 c = vec3(0.015, 0.02, 0.075) * (1.0 + 0.8 * f.y);
    c += col * line * 0.75;
    float on = step(0.8, lit);
    float glow = smoothstep(0.0, 0.25, e.x) * smoothstep(0.0, 0.2, e.y);
    c += sweep(fract(lit * 7.0)) * on * glow * (0.55 + 0.45 * sin(lit * 90.0 + go * 2.0));
    vec2 l = vec2(side * 15.0, d * 0.24);
    float st = step(0.86, hash(vec2(floor(l.x), floor(l.y))));
    float tail = fract(l.y);
    c += vec3(0.75, 0.92, 1.0) * st * exp(-abs(fract(l.x) - 0.5) * 13.0) * tail * tail * 1.6;
    float ring = exp(-abs(fract(d * 0.36) - 0.5) * 46.0);
    c += mix(col, vec3(1.0), 0.4) * ring * 1.3;
    float fog = exp(-z * 0.13);
    c = mix(vec3(0.42, 0.55, 1.0), c, fog);
    c += vec3(0.35, 0.55, 1.0) * exp(-r * 7.0) * 0.6;
    return c;
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec3 c = vec3(0.0);
    for (int i = 0; i < 4; i++) c += tunnel(p * (1.0 + float(i) * 0.016 * uRush), uGo + float(i) * 0.03 * uRush) / 4.0;
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** One side of the block, with a page on it. */
export const faceFragment = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN, vP;
  uniform sampler2D uPage;
  uniform float uAspect, uSolid;
  ${noise}
  ${raw}
  ${sweep}

  void main() {
    if (raw(vUv) > uSolid * 1.02) discard;
    vec2 u = vUv;
    vec3 c = texture2D(uPage, u).rgb;
    vec3 n = normalize(vN), v = normalize(-vP);
    float f = 1.0 - abs(dot(n, v));
    float band = u.x * 0.7 + u.y + n.x * 2.2 - 0.9;
    float sh = exp(-band * band * 13.0) + 0.5 * exp(-(band - 0.42) * (band - 0.42) * 81.0);
    c *= 0.35 + 0.75 * abs(n.z);
    c += vec3(0.75, 0.88, 1.0) * sh * 0.34;
    c += sweep(u.y) * pow(f, 2.5) * 0.8;
    vec2 e = min(u, 1.0 - u) * vec2(uAspect, 1.0);
    c += sweep(u.y) * exp(-min(e.x, e.y) * 95.0) * 1.5;
    c += vec3(0.5, 0.9, 1.0) * (1.0 - smoothstep(0.0, 0.12, uSolid * 1.02 - raw(vUv))) * step(uSolid, 0.999);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** The top and bottom of the block. */
export const capFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uAspect, uSolid;
  ${noise}
  ${raw}
  ${sweep}

  void main() {
    if (raw(vUv) > uSolid * 1.02) discard;
    vec2 e = min(vUv, 1.0 - vUv);
    gl_FragColor = vec4(sweep(vUv.x) * (0.18 + 1.4 * exp(-min(e.x, e.y) * 26.0)), 1.0);
  }
`;

/** The page that the laser has not reached yet. */
export const pageFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uPage;
  uniform float uUp;

  void main() {
    if (vUv.y < uUp) discard;
    gl_FragColor = vec4(texture2D(uPage, vUv).rgb, 1.0);
  }
`;

/** A dark pane behind the hologram. */
export const plateFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uUp, uGone;

  void main() {
    if (vUv.y < uGone || vUv.y > uUp) discard;
    gl_FragColor = vec4(0.012, 0.02, 0.09, 0.72);
  }
`;

/** Lifts the page into a landscape of light. */
export const hologramVertex = /* glsl */ `
  varying vec2 vUv;
  varying float vH, vS;
  uniform sampler2D uPage;
  uniform float uLight, uLift, uUp, uGone;
  ${relief}

  void main() {
    vUv = uv;
    vH = lum(uv);
    vS = min(uUp - uv.y, uv.y - uGone);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, 0.0, high(uv)), 1.0);
  }
`;

/** The lines of the hologram, brightest at the laser. */
export const hologramFragment = /* glsl */ `
  varying vec2 vUv;
  varying float vH, vS;
  ${sweep}

  void main() {
    if (vS < 0.0) discard;
    float f = fract(vUv.y * 85.0);
    float l = smoothstep(0.62, 0.3, abs(f - 0.5) * 1.6);
    vec3 k = mix(sweep(1.0 - vH * 1.1), vec3(0.85, 0.97, 1.0), pow(vH, 3.0) * 0.7);
    k *= l * (0.2 + 1.2 * vH) + 0.05;
    k += vec3(0.5, 0.9, 1.0) * exp(-abs(vS) * 26.0) * 1.2;
    gl_FragColor = vec4(k, 0.35 + l * 0.65);
  }
`;

/** The sheet of light that scans the page. */
export const laserFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uPower;
  ${sweep}

  void main() {
    float x = abs(vUv.x - 0.5) * 2.0;
    float a = pow(1.0 - vUv.y, 2.2) * smoothstep(1.0, 0.86, x);
    float b = exp(-vUv.y * 60.0);
    gl_FragColor = vec4((sweep(vUv.x * 0.6) * a * 0.65 * (0.7 + 0.3 * sin(vUv.x * 170.0)) + vec3(0.8, 0.97, 1.0) * b * 1.6) * uPower, 1.0);
  }
`;

/** Points that leave the hologram, settle on the SK mark and its ring, and then build the block. */
export const pointsVertex = /* glsl */ `
  attribute vec3 aMark;
  varying vec3 vC;
  uniform sampler2D uPage;
  uniform float uLight, uLift, uUp, uGone;
  uniform float uAspect, uTime, uBall, uBox, uFade, uDone, uRing, uPixel;
  uniform mat4 uPose, uCube, uMark;
  ${sweep}
  ${relief}

  float hash1(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float ease(float x) {
    x = clamp(x, 0.0, 1.0);
    return x * x * (3.0 - 2.0 * x);
  }

  void main() {
    if (uv.y > uGone || uFade <= 0.0) {
      gl_Position = vec4(9.0);
      gl_PointSize = 0.0;
      return;
    }
    float h = hash1(uv * 77.0), h2 = hash1(uv * 51.0 + 3.0), h3 = hash1(uv * 33.0 + 9.0);
    float k = ease((uBall - uv.y * 0.35 - h * 0.15) / 0.5), j = ease((uBox - h3 * 0.4) / 0.6);
    vec3 P = (uPose * vec4((uv - 0.5) * vec2(uAspect, 1.0), high(uv), 1.0)).xyz;
    float th = h * 6.2832, z = h2 * 2.0 - 1.0, r = sqrt(1.0 - z * z);
    vec3 S;
    bool ring = h3 >= 0.76;
    if (!ring) S = (uMark * vec4(aMark, 1.0)).xyz;
    else {
      float R = (0.36 + 0.1 * fract(h3 * 37.0)) * uRing;
      S = vec3(cos(th) * R, (h2 - 0.5) * 0.014, sin(th) * R);
    }
    if (ring) {
      float sp = uTime * -19.0;
      S.xz = mat2(cos(sp), -sin(sp), sin(sp), cos(sp)) * S.xz;
      S.xy = mat2(0.92, 0.39, -0.39, 0.92) * S.xy;
      S.yz = mat2(0.95, 0.3, -0.3, 0.95) * S.yz;
      S.z -= 0.45;
    }
    float w = uAspect, f = floor(h * 4.0);
    vec3 B = vec3((fract(h * 4.0) - 0.5) * w, h2 - 0.5, w * 0.5);
    if (h3 > 0.9) B = vec3((fract(h * 4.0) - 0.5) * w, h3 > 0.95 ? 0.5 : -0.5, (h2 - 0.5) * w);
    else if (h3 > 0.72) {
      B.x = w * 0.5 * (fract(h * 4.0) > 0.5 ? 1.0 : -1.0);
    }
    float a = f * 1.5708;
    B.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * B.xz;
    B = (uCube * vec4(B, 1.0)).xyz;
    vec3 p = mix(mix(P, S, k), B, j);
    float tw = sin(3.1416 * k) * (1.2 + h) + sin(3.1416 * j) * (1.0 + h);
    p.xy = mat2(cos(tw), -sin(tw), sin(tw), cos(tw)) * p.xy;
    p.z += (sin(3.1416 * k) + sin(3.1416 * j) * 0.7) * (0.1 + 0.45 * h * h);
    vec3 en = sweep(clamp(0.5 - S.y * 1.8 + S.z * 0.5 + 0.2, 0.0, 1.0)) * (0.75 + 0.7 * smoothstep(-0.7, -0.2, S.z));
    vC = mix(mix(sweep(1.0 - lum(uv)) * (0.35 + lum(uv)), en, k), sweep(h2) * 1.15, j);
    vec4 v = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * v;
    gl_PointSize = uPixel * (3.6 + 2.4 * h) * 1.5 * uFade * (ring ? 1.0 : mix(1.0, smoothstep(0.0, 0.25, j), uDone)) / -v.z;
  }
`;

/** A round, glowing point. */
export const pointsFragment = /* glsl */ `
  varying vec3 vC;

  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    gl_FragColor = vec4(vC * (1.0 + 0.5 * smoothstep(0.5, 0.0, r)), 1.0);
  }
`;

/** A drop of liquid glass that bends the finished picture around it and holds the other version. */
export const glassFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uA, uB;
  uniform float uAspect, uReach, uO;
  ${sweep}

  float part(float t, float a, float b) {
    return clamp((t - a) / (b - a), 0.0, 1.0);
  }

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float field(vec2 p) {
    float t = uO, big = pow(part(t, 0.4, 0.97), 2.2);
    vec2 c = vec2(uAspect * 0.5, 0.5);
    float r = mix(0.0, 0.2, smoothstep(0.0, 0.4, t)) + big * uReach;
    float a = atan(p.y - c.y, p.x - c.x);
    float d = length(p - c) - r - (0.012 * sin(a * 3.0 + t * 22.0) + 0.008 * sin(a * 5.0 - t * 31.0)) * (0.4 + big * 2.0) * smoothstep(0.0, 0.25, t);
    for (int i = 0; i < 6; i++) {
      float f = float(i), o = f * 1.047 + t * (7.0 + f * 0.6), q = smoothstep(0.06 + f * 0.03, 0.5, t);
      vec2 e = c + vec2(cos(o), sin(o) * 1.05) * (r + 0.085 * sin(q * 3.1416) + 0.02 * sin(f * 4.0 + t * 18.0));
      d = smin(d, length(p - e) - (0.018 + 0.024 * fract(f * 0.37)) * smoothstep(0.0, 0.2, q), 0.07);
    }
    return d;
  }

  vec3 page(sampler2D s, vec2 p, float k, vec2 n) {
    return vec3(texture2D(s, p / vec2(uAspect, 1.0) + n * k * 0.92).r, texture2D(s, p / vec2(uAspect, 1.0) + n * k).g, texture2D(s, p / vec2(uAspect, 1.0) + n * k * 1.1).b);
  }

  void main() {
    vec2 p = vUv * vec2(uAspect, 1.0), e = vec2(0.002, 0.0);
    if (uO <= 0.0) {
      gl_FragColor = vec4(texture2D(uA, vUv).rgb, 1.0);
      return;
    }
    float d = field(p);
    vec2 g = vec2(field(p + e.xy) - field(p - e.xy), field(p + e.yx) - field(p - e.yx)) / 0.004;
    g = g / max(length(g), 0.001);
    float rim = mix(0.09, 0.2, smoothstep(0.4, 0.9, uO));
    vec3 c;
    if (d > 0.0) {
      c = page(uA, p, -0.05 * exp(-d * 22.0), g);
      float sh = exp(-max(0.0, field(p + vec2(-0.02, 0.045))) * 16.0);
      c *= 1.0 - 0.62 * sh * smoothstep(0.0, 0.1, uO);
      c += sweep(0.5 + 0.5 * g.y) * exp(-d * 38.0) * 0.55 * smoothstep(0.0, 0.1, uO);
    } else {
      float x = 1.0 - clamp(-d / rim, 0.0, 1.0);
      float h = sqrt(1.0 - x * x * 0.985);
      vec3 n = normalize(vec3(g * x, h));
      c = page(uB, p, -0.34 * x * x * x - 0.03 * x, g);
      float fr = pow(x, 3.2);
      vec3 film = 0.55 + 0.45 * cos(6.283 * (vec3(0.0, 0.33, 0.62) + x * 1.15 + n.x * 0.35 - n.y * 0.25 + uO * 1.3));
      film = mix(film, sweep(0.5 + 0.5 * n.y), 0.45);
      c = mix(c, film, fr * 0.72);
      c += film * pow(x, 1.5) * 0.13;
      float l1 = pow(max(dot(n, normalize(vec3(-0.55, 0.72, 0.45))), 0.0), 34.0), l2 = pow(max(dot(n, normalize(vec3(0.6, -0.62, 0.5))), 0.0), 22.0);
      c += vec3(1.0) * l1 * 1.15 + sweep(0.1) * l2 * 0.7;
      c += vec3(0.9, 0.97, 1.0) * smoothstep(-0.006, 0.0, d) * 0.5;
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;
