"use client";
import Image from "next/image";
import type { MouseEvent } from "react";
import { useContent } from "@/components/language/languageStore";
import { openProject } from "@/components/project/projectStore";
import { ActionLink } from "@/components/ui/ActionLink";
import { Glass } from "@/components/ui/Glass";
import { MaskedText, Reveal } from "@/components/ui/Reveal";
import type { Project } from "@/content/portfolio";
import { FIRST_PROJECT } from "@/experience/stages";
import { ProjectMenu } from "./ProjectMenu";
import styles from "./sections.module.css";

export function Projects() {
  const { navigation, projects } = useContent();
  return (
    <section className={styles.projects} aria-labelledby="projects-title">
      <h2 id="projects-title" className="visually-hidden">
        {navigation.projects}
      </h2>
      <ProjectMenu />
      {projects.map((project, index) => (
        <ProjectPanel key={project.id} project={project} index={index} />
      ))}
    </section>
  );
}

function ProjectPanel({ project, index }: { project: Project; index: number }) {
  const { text } = useContent();
  const open = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openProject(project.id);
  };
  // Text sits opposite the 3D screen, which alternates sides.
  const side = index % 2 === 0 ? "left" : "right";
  return (
    <article className={styles.panel} data-stage={FIRST_PROJECT + index} data-side={side}>
      {index === 0 && <span id="projects" className={styles.projectCentre} />}
      <span id={project.id} className={styles.projectCentre} />
      <div className={styles.card} data-text>
        <Glass snow>
          <div className={styles.cardBody}>
            <h3 className={styles.projectName} lang="en">
              <MaskedText text={project.name} />
            </h3>
            <Reveal>
              <Image
                className={styles.preview}
                src={project.screenshot ?? project.image}
                alt={project.screenshot ? text.homePage(project.name) : text.logo(project.name)}
                data-screenshot={project.screenshot ? "" : undefined}
                sizes="20rem"
              />
              <p className={styles.year}>
                {project.year}
                {index === 0 && <span className={styles.hint}>{text.dragHint}</span>}
              </p>
              <p>{project.summary}</p>
              <div className={styles.actions}>
                {project.live && (
                  <ActionLink href={project.live} primary describes={project.name}>
                    {text.visit}
                  </ActionLink>
                )}
                <a className={styles.plainLink} href={`?project=${project.id}`} onClick={open}>
                  {text.openProject}
                  <span className="visually-hidden"> {project.name}</span>
                </a>
              </div>
            </Reveal>
          </div>
        </Glass>
      </div>
    </article>
  );
}
