import type { Vortex } from "@/components/theme/vortex";
import { clamp } from "@/experience/math";

/** Jasmine is white and slim. Romduol, the national flower, is pale yellow and thick. */
const KINDS = [
  { fill: "#ffffff", shade: "#d9def2", width: 0.42 },
  { fill: "#fbe9a0", shade: "#e3b94f", width: 0.68 },
] as const;

type Petal = {
  x: number;
  y: number;
  size: number;
  speed: number;
  sway: number;
  phase: number;
  turn: number;
  kind: (typeof KINDS)[number];
};

/** Petals that rock from side to side and tumble as they fall. */
export class PetalField {
  private petals: Petal[] = [];
  private width = 0;
  private height = 0;
  private time = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly context: CanvasRenderingContext2D,
  ) {
    this.resize();
  }

  resize() {
    const scale = Math.min(window.devicePixelRatio, 2);
    const widened = this.width !== window.innerWidth;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * scale;
    this.canvas.height = this.height * scale;
    this.context.setTransform(scale, 0, 0, scale, 0, 0);
    // Phones report a new height whenever their address bar moves.
    if (!widened) return;
    const count = Math.round(clamp(this.width / 32, 14, 40));
    this.petals = Array.from({ length: count }, () => this.petal(Math.random() * this.height));
  }

  private petal(y: number): Petal {
    const near = Math.random();
    return {
      x: Math.random() * this.width,
      y,
      size: 7 + near * 7,
      speed: 24 + near * 26,
      sway: 18 + Math.random() * 26,
      phase: Math.random() * 7,
      turn: (Math.random() - 0.5) * 1.6,
      kind: KINDS[Math.random() < 0.55 ? 0 : 1],
    };
  }

  update(delta: number, light: boolean, vortex: Vortex | null) {
    this.time += delta;
    for (const petal of this.petals) {
      if (vortex) {
        const dx = vortex.centre.x - petal.x;
        const dy = vortex.centre.y - petal.y;
        const far = Math.hypot(dx, dy);
        const step = (90000 / (far + 90) + 160) * delta;
        petal.x += ((dx + dy * vortex.spin * 1.1) / Math.max(far, 1)) * step;
        petal.y += ((dy - dx * vortex.spin * 1.1) / Math.max(far, 1)) * step;
        if (far < 26) Object.assign(petal, this.petal(-20));
        continue;
      }
      petal.y += petal.speed * delta;
      petal.x += Math.sin(this.time * 1.1 + petal.phase) * petal.sway * delta;
      if (petal.y > this.height + 20) Object.assign(petal, this.petal(-20));
    }
    this.draw(light);
  }

  private draw(light: boolean) {
    const { context } = this;
    context.clearRect(0, 0, this.width, this.height);
    context.lineWidth = 0.75;
    for (const { x, y, size, phase, turn, kind } of this.petals) {
      context.save();
      context.translate(x, y);
      context.rotate(phase + this.time * turn + Math.sin(this.time * 1.1 + phase) * 0.5);
      // Seen from the side and from the front in turn, as if tumbling.
      context.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(this.time * 0.8 + phase)));
      const half = size * kind.width;
      context.beginPath();
      context.moveTo(-size, 0);
      context.quadraticCurveTo(-size * 0.1, -half * 1.5, size, 0);
      context.quadraticCurveTo(-size * 0.1, half * 1.5, -size, 0);
      context.globalAlpha = 0.9;
      context.fillStyle = kind.fill;
      context.fill();
      // Pale petals need an outline to show on a pale page.
      context.globalAlpha = light ? 0.9 : 0.4;
      context.strokeStyle = light ? "#8f9ac4" : kind.shade;
      context.stroke();
      context.restore();
    }
  }
}
