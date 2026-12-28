import type { Vortex } from "@/components/theme/vortex";
import { clamp, hash, smoothstep } from "@/experience/math";

/** Width of one column of settled snow, in pixels. */
const COLUMN = 4;
/** Seconds until snow lies as deep as it gets. */
const FILL_SECONDS = 26;
const DEEPEST = 11;

type Flake = { x: number; y: number; r: number; speed: number; sway: number; phase: number };
type Clump = { x: number; y: number; vx: number; vy: number; r: number };
type Pile = { element: HTMLElement; heights: Float32Array; seed: number; box: DOMRect; radius: number };

/** Falling snow that settles on top of elements and can be shaken off them. */
export class SnowField {
  private readonly piles = new Map<HTMLElement, Pile>();
  private flakes: Flake[] = [];
  private clumps: Clump[] = [];
  private width = 0;
  private height = 0;
  private time = 0;
  /** Speed the falling snow still has from a shake, in pixels per second. */
  private wind = 0;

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
    const count = Math.round(clamp(this.width / 11, 36, 110));
    this.flakes = Array.from({ length: count }, () => this.flake(Math.random() * this.height));
  }

  private flake(y: number): Flake {
    const near = Math.random() ** 2;
    return {
      x: Math.random() * this.width,
      y,
      r: 1 + near * 2.2,
      speed: 26 + near * 42,
      sway: 8 + Math.random() * 16,
      phase: Math.random() * 7,
    };
  }

  /** Finds the elements that carry snow, wherever the page has scrolled to. */
  private measure() {
    const elements = new Set(document.querySelectorAll<HTMLElement>("[data-snow]"));
    for (const element of this.piles.keys()) if (!elements.has(element)) this.piles.delete(element);
    for (const element of elements) {
      const box = element.getBoundingClientRect();
      const columns = Math.max(0, Math.ceil(box.width / COLUMN));
      const pile = this.piles.get(element);
      if (!pile) {
        const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
        this.piles.set(element, { element, heights: new Float32Array(columns), seed: this.piles.size * 97, box, radius });
        continue;
      }
      pile.box = box;
      if (pile.heights.length !== columns) {
        // Keep the snow when a bar changes width.
        const old = pile.heights;
        pile.heights = Float32Array.from({ length: columns }, (_, i) => old[Math.floor((i / columns) * old.length)] ?? 0);
      }
    }
  }

  /** How far the rounded top edge lies below the element's top at a distance from its left. */
  private edge({ box, radius }: Pile, x: number) {
    const r = Math.min(radius, box.height / 2, box.width / 2);
    const inset = Math.min(x, box.width - x);
    if (inset >= r) return 0;
    return r - Math.sqrt(Math.max(0, r * r - (r - inset) ** 2));
  }

  /** The most snow a place holds: drifts of uneven depth that thin out where the edge curves away. */
  private limit(pile: Pile, x: number) {
    const drifts = Math.sin(x * 0.045 + pile.seed) * 0.22 + Math.sin(x * 0.013 + pile.seed * 2) * 0.24;
    const inset = Math.min(x, pile.box.width - x);
    return DEEPEST * (0.6 + drifts) * smoothstep(3, 22, inset);
  }

  private visible = ({ box }: Pile) => box.width > 0 && box.bottom > 0 && box.top < this.height;

  /** The element whose snow lies under a point, if any. */
  at(x: number, y: number) {
    for (const pile of this.piles.values()) {
      const { box, heights } = pile;
      if (x < box.left || x > box.right || !this.visible(pile)) continue;
      const depth = heights[Math.floor((x - box.left) / COLUMN)] ?? 0;
      const top = box.top + this.edge(pile, x - box.left);
      if (depth > 2 && y > top - depth - 8 && y < top + 5) return pile.element;
    }
    return null;
  }

  /** Throws the snow off one element, or off all of them. Returns the elements that had any. */
  shake(only?: HTMLElement) {
    const shaken: HTMLElement[] = [];
    for (const pile of this.piles.values()) {
      if ((only && pile.element !== only) || !this.visible(pile)) continue;
      const { box, heights } = pile;
      let snowy = false;
      for (let i = 0; i < heights.length; i += 1) {
        const depth = heights[i];
        heights[i] = 0;
        if (depth < 1.2) continue;
        snowy = true;
        const x = (i + 0.5) * COLUMN;
        const pieces = Math.random() < 0.55 ? 1 : 2;
        for (let piece = 0; piece < pieces; piece += 1) {
          this.clumps.push({
            x: box.left + x,
            y: box.top + this.edge(pile, x) - depth * Math.random(),
            vx: (Math.random() - 0.5) * 190,
            vy: -60 - Math.random() * 150,
            r: 1 + Math.random() * 2.6,
          });
        }
      }
      if (snowy) shaken.push(pile.element);
    }
    return shaken;
  }

  /** Blows the falling snow about, so a shake shows even before any has settled. */
  gust() {
    this.wind = 900;
  }

  /** Draws the snow in the air around the vortex and into it. */
  private fallIn({ centre, spin }: Vortex, delta: number) {
    this.shake();
    for (const flake of this.flakes) {
      const dx = centre.x - flake.x;
      const dy = centre.y - flake.y;
      const far = Math.hypot(dx, dy);
      if (far < 26) {
        Object.assign(flake, this.flake(-5));
        continue;
      }
      const speed = (90000 / (far + 90) + 160) * delta;
      flake.x += ((dx + dy * spin * 1.1) / far) * speed;
      flake.y += ((dy - dx * spin * 1.1) / far) * speed;
    }
  }

  update(delta: number, light: boolean, vortex: Vortex | null) {
    this.time += delta;
    this.measure();
    if (vortex) this.fallIn(vortex, delta);
    this.wind *= Math.exp(-delta * 3.2);
    const piles = Array.from(this.piles.values()).filter(this.visible);

    for (const pile of piles) {
      for (let i = 0; i < pile.heights.length; i += 1) {
        const most = this.limit(pile, (i + 0.5) * COLUMN);
        const pace = (0.5 + hash(i + pile.seed)) * delta * (DEEPEST / FILL_SECONDS);
        pile.heights[i] = Math.min(most, pile.heights[i] + pace);
      }
    }
    for (const flake of this.flakes) {
      const before = flake.y;
      flake.y += flake.speed * delta;
      flake.x += Math.sin(this.time * 0.9 + flake.phase) * flake.sway * delta;
      if (this.wind > 5) {
        flake.x += Math.sin(this.time * 17 + flake.phase * 3) * this.wind * delta;
        flake.y += Math.cos(this.time * 14 + flake.phase * 5) * this.wind * 0.7 * delta;
      }
      // Whirling snow does not settle, or it would cover again what was just shaken clean.
      const landed = this.wind < 40 && piles.find(({ box }) => flake.x > box.left && flake.x < box.right && before <= box.top && flake.y > box.top);
      if (landed) {
        const column = Math.floor((flake.x - landed.box.left) / COLUMN);
        for (const [offset, share] of [[-1, 0.5], [0, 1], [1, 0.5]]) {
          const i = column + offset;
          if (i < 0 || i >= landed.heights.length) continue;
          landed.heights[i] = Math.min(this.limit(landed, (i + 0.5) * COLUMN) * 1.15, landed.heights[i] + flake.r * share);
        }
      }
      if (landed || flake.y > this.height + 5) Object.assign(flake, this.flake(-5));
    }
    for (const clump of this.clumps) {
      clump.vy += 620 * delta;
      clump.x += clump.vx * delta;
      clump.y += clump.vy * delta;
    }
    this.clumps = this.clumps.filter(({ y }) => y < this.height + 8);
    this.draw(piles, light);
  }

  private draw(piles: Pile[], light: boolean) {
    const { context } = this;
    context.clearRect(0, 0, this.width, this.height);
    // White snow needs a shade of blue to show on a pale page.
    context.fillStyle = light ? "rgb(132 150 205 / 0.75)" : "rgb(236 241 255 / 0.85)";
    context.beginPath();
    for (const { x, y, r } of this.flakes) {
      context.moveTo(x + r, y);
      context.arc(x, y, r, 0, Math.PI * 2);
    }
    context.fill();

    for (const pile of piles) this.drawPile(pile, light);

    context.fillStyle = light ? "#f7f9ff" : "#eef2ff";
    context.strokeStyle = "rgb(110 128 190 / 0.6)";
    context.lineWidth = 0.75;
    context.beginPath();
    for (const { x, y, r } of this.clumps) {
      context.moveTo(x + r, y);
      context.arc(x, y, r, 0, Math.PI * 2);
    }
    context.fill();
    if (light) context.stroke();
  }

  private drawPile(pile: Pile, light: boolean) {
    const { context } = this;
    const { box, heights } = pile;
    const last = heights.length - 1;
    if (last < 4) return;
    const surface = (i: number) => {
      // Neighbours are averaged, which gives the drift its soft outline.
      const depth = (heights[Math.max(0, i - 1)] + heights[i] * 2 + heights[Math.min(last, i + 1)]) / 4;
      return box.top + this.edge(pile, (i + 0.5) * COLUMN) - depth;
    };
    context.beginPath();
    let started = false;
    for (let i = 0; i <= last; i += 1) {
      const x = box.left + (i + 0.5) * COLUMN;
      if (started) context.lineTo(x, surface(i));
      else context.moveTo(x, surface(i));
      started = true;
    }
    for (let i = last; i >= 0; i -= 1) {
      const x = (i + 0.5) * COLUMN;
      // Laps over the edge a little, as snow does.
      const lap = Math.min(3.5, heights[i] * 0.4) * (0.7 + 0.3 * Math.sin(x * 0.11 + pile.seed));
      context.lineTo(box.left + x, box.top + this.edge(pile, x) + lap);
    }
    context.closePath();
    const shade = context.createLinearGradient(0, box.top - DEEPEST, 0, box.top + 5);
    shade.addColorStop(0, "#ffffff");
    shade.addColorStop(1, light ? "#c9d4f3" : "#cfd9fa");
    context.fillStyle = shade;
    context.fill();
    if (!light) return;
    context.strokeStyle = "rgb(110 128 190 / 0.45)";
    context.lineWidth = 0.75;
    context.stroke();
  }
}
