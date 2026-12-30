import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pictureName, sizeFor, type PictureKind } from "@/components/switch/pictures";

describe("pictures of the version switch", () => {
  it("has one for every version, theme, language and size", () => {
    for (const version of ["classic", "new"] as const)
      for (const theme of ["dark", "light"] as const)
        for (const khmer of [false, true])
          for (const size of ["phone", "tablet", "desktop"] as const) {
            const kind: PictureKind = { version, theme, khmer, size };
            expect(existsSync(`public/switch/${pictureName(kind)}`), pictureName(kind)).toBe(true);
          }
  });

  it("matches the picture to the screen", () => {
    expect(sizeFor(390, 760)).toBe("phone");
    expect(sizeFor(820, 1180)).toBe("tablet");
    expect(sizeFor(1440, 900)).toBe("desktop");
  });
});
