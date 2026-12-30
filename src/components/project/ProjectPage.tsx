"use client";
import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { useContent } from "@/components/language/languageStore";
import { ActionLink } from "@/components/ui/ActionLink";
import type { Project } from "@/content/portfolio";
import styles from "./ProjectPage.module.css";
import { changeProject, closeProject, followAddress, useProject } from "./projectStore";

/** A project's own page. The camera flies into the project's 3D screen, which then becomes this. */
export function ProjectPage() {
  const { id, phase } = useProject();
  const { projects, text } = useContent();
  const dialog = useRef<HTMLDialogElement>(null);
  const index = projects.findIndex((project) => project.id === id);
  const project = phase === "diving" ? undefined : projects[index];

  useEffect(followAddress, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (project && !element.open) element.showModal();
    if (!project && element.open) element.close();
  }, [project]);

  // The page behind moves along, so closing returns to the project that was read last.
  useEffect(() => {
    if (phase !== "open" || !id) return;
    if (dialog.current) dialog.current.scrollTop = 0;
    document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }, [id, phase]);

  const neighbours = project && [
    { turn: "previous" as const, label: text.previous, project: projects[(index + projects.length - 1) % projects.length] },
    { turn: "next" as const, label: text.next, project: projects[(index + 1) % projects.length] },
  ];

  return (
    <dialog
      ref={dialog}
      className={styles.page}
      data-project-page
      data-leaving={phase === "closing" || undefined}
      aria-labelledby="project-page-title"
      onCancel={(event) => {
        event.preventDefault();
        closeProject();
      }}
    >
      {project && neighbours && (
        <>
          <button type="button" className={styles.close} data-project-close onClick={closeProject} aria-label={text.close}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <Cover project={project} />
          <div className={styles.body} key={project.id}>
            <div className={styles.introduction}>
              <h2 id="project-page-title" className={styles.title} lang="en">
                {project.name}
              </h2>
              <p className={styles.year}>{project.year}</p>
              <div className={styles.story}>
                <p className={styles.summary}>{project.summary}</p>
                {project.details && <p>{project.details}</p>}
                <Facts project={project} />
                {project.live && (
                  <p>
                    <ActionLink href={project.live} primary describes={project.name}>
                      {text.visit}
                    </ActionLink>
                  </p>
                )}
              </div>
            </div>
            {project.page && project.phonePage && (
              <div className={styles.pictures}>
                <figure className={styles.computer}>
                  <div className={styles.window} tabIndex={0} role="region" aria-label={text.homePage(project.name)}>
                    <Image src={project.page} alt={text.homePage(project.name)} />
                  </div>
                  <figcaption>{text.onComputer}</figcaption>
                </figure>
                <figure className={styles.phone}>
                  <div className={styles.window} tabIndex={0} role="region" aria-label={text.homePageOnPhone(project.name)}>
                    <Image src={project.phonePage} alt={text.homePageOnPhone(project.name)} />
                  </div>
                  <figcaption>{text.onPhone}</figcaption>
                </figure>
              </div>
            )}
            <nav className={styles.neighbours} aria-label={text.otherProjects}>
              {neighbours.map(({ turn, label, project: neighbour }) => (
                <button key={label} type="button" onClick={() => changeProject(neighbour.id, turn)}>
                  <span>{label}</span>
                  {neighbour.name}
                </button>
              ))}
            </nav>
          </div>
        </>
      )}
    </dialog>
  );
}

/** Looks like the 3D screen the visitor came through: the site itself, or the logo in its own colours. */
function Cover({ project }: { project: Project }) {
  const { text } = useContent();
  const [from, to] = project.colors;
  return (
    <div
      className={styles.cover}
      data-logo={project.screenshot ? undefined : ""}
      style={{ "--from": from, "--to": to } as CSSProperties}
    >
      <Image
        src={project.screenshot ?? project.image}
        alt={project.screenshot ? "" : text.logo(project.name)}
        sizes="100vw"
      />
    </div>
  );
}

function Facts({ project: { role, tools, result } }: { project: Project }) {
  const { text } = useContent();
  if (!role && !tools && !result) return null;
  return (
    <dl className={styles.facts}>
      {[
        [text.role, role],
        [text.tools, tools?.join(", ")],
        [text.result, result],
      ].map(
        ([term, value]) =>
          value && (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}
