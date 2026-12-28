import { existsSync, readFileSync } from "node:fs";
import type { BufferGeometry } from "three";
import { describe, expect, it } from "vitest";
import mark from "@/components/brand/geometry.json";
import { introScript } from "@/components/brand/introScript";
import { SCALE, createFragments, createSolid } from "@/components/brand/logo3d/geometry";
import { DURATION, frameAt } from "@/components/brand/logo3d/timeline";

const outlines = [mark.s, mark.k];
const areaOf = (points: number[][]) =>
  Math.abs(
    points.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = points[(i + 1) % points.length];
      return sum + x * nextY - nextX * y;
    }, 0),
  ) / 2;
const markArea = (areaOf(mark.s) + areaOf(mark.k)) * SCALE ** 2;

/** Area of the triangles that face the viewer. */
function frontArea(geometry: BufferGeometry) {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  let total = 0;
  for (let i = 0; i < position.count; i += 3) {
    if (normal.getZ(i) < 0.01) continue;
    const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap((n) => [position.getX(i + n), position.getY(i + n)]);
    total += Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
  }
  return total;
}

describe("SK mark", () => {
  it("is drawn on whole units, with every edge level, upright or at 45 degrees", () => {
    for (const points of outlines) {
      points.forEach(([x, y], i) => {
        const [nextX, nextY] = points[(i + 1) % points.length];
        expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
        const [dx, dy] = [Math.abs(nextX - x), Math.abs(nextY - y)];
        expect(dx === 0 || dy === 0 || dx === dy).toBe(true);
      });
    }
  });

  it("has the same outline in every logo file", () => {
    const path = outlines.map((points) => `M${points.map((p) => p.join(" ")).join("L")}Z`).join("");
    for (const file of ["primary", "orbit", "horizontal", "stacked", "monochrome", "silver", "white", "black"]) {
      expect(readFileSync(`public/brand/logo/sk-${file}.svg`, "utf8")).toContain(path);
    }
  });
});

describe("3D logo", () => {
  it("keeps the flat logo's silhouette", () => {
    const solid = createSolid(outlines);
    solid.computeBoundingBox();
    const { min, max } = solid.boundingBox!;
    expect(max.x - min.x).toBeCloseTo(mark.width * SCALE, 5);
    expect(max.y - min.y).toBeCloseTo(mark.height * SCALE, 5);
    expect(frontArea(solid)).toBeCloseTo(markArea, 1);
  });

  it("is covered exactly by the fragments", () => {
    expect(frontArea(createFragments(outlines))).toBeCloseTo(markArea, 4);
  });

  it("ends the build-up assembled and fully polished", () => {
    const end = frameAt(DURATION);
    expect(end.assemble).toBe(1);
    expect(end.orbit).toBe(1);
    expect(end.camera).toBe(0);
    expect(end.sweep).toBeGreaterThan((mark.width + mark.height) * SCALE * 0.5);
  });
});

it("ships every file the guidelines and manifest link to", () => {
  const sources = ["src/app/(modern)/identity/page.tsx", "src/app/manifest.ts"].map((file) => readFileSync(file, "utf8")).join();
  const files = [...sources.matchAll(/"((?:logo|png|icons|3d)\/[\w./-]+)"/g)].map(([, file]) => file);
  expect(files.length).toBeGreaterThan(15);
  for (const file of [...files, "icons/icon-192.png", "icons/icon-512.png"]) {
    expect(existsSync(`public/brand/${file}`), file).toBe(true);
  }
});

it("cannot break out of the intro script tag", () => {
  expect(introScript("/a/")).not.toContain("</");
});
