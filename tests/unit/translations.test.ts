import { describe, expect, it } from "vitest";
import { content } from "@/content/translations";

const KHMER = /[\u1780-\u17ff]/;

describe("Khmer content", () => {
  it("translates every project and leaves names and links alone", () => {
    content.en.projects.forEach((project, index) => {
      const translated = content.km.projects[index];
      expect(translated.name).toBe(project.name);
      expect(translated.live).toBe(project.live);
      expect(translated.summary).toMatch(KHMER);
      expect(Boolean(translated.details)).toBe(Boolean(project.details));
      if (project.details) expect(translated.details).toMatch(KHMER);
    });
  });

  it("has the same number of roles, facts and skills", () => {
    for (const key of ["jobs", "facts", "skills"] as const) expect(content.km[key]).toHaveLength(content.en[key].length);
    content.en.jobs.forEach((job, index) => expect(content.km.jobs[index].roles).toHaveLength(job.roles.length));
  });
});
