import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { applyPolicy, buildPolicy } from "../../scripts/apply-csp.mjs";

const page = (body: string) => `<html><head><meta charSet="utf-8"/></head><body>${body}</body></html>`;

describe("content security policy", () => {
  it("allows inline scripts by hash only", () => {
    const code = "self.__next_f.push([1,\"a\"])";
    const hash = createHash("sha256").update(code).digest("base64");
    const policy = buildPolicy(page(`<script>${code}</script><script src="/a.js"></script>`));
    const scripts = policy.split("; ").find((rule) => rule.startsWith("script-src"));
    expect(scripts).toBe(`script-src 'self' 'sha256-${hash}'`);
  });
  it("ignores structured data, which is never executed", () => {
    expect(buildPolicy(page('<script type="application/ld+json">{}</script>'))).not.toContain("sha256");
  });
  it("places the policy before anything else can load", () => {
    expect(applyPolicy(page(""))).toMatch(/charSet="utf-8"\/><meta http-equiv="Content-Security-Policy"/);
  });
  it("fails loudly when a page cannot be protected", () => {
    expect(() => applyPolicy("<html></html>")).toThrow();
  });
});
