"use client";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useId, useState } from "react";
import { openPicture } from "@/components/picture/pictureStore";
import { ActionLink } from "@/components/ui/ActionLink";
import { Glass } from "@/components/ui/Glass";
import { MaskedText, Reveal } from "@/components/ui/Reveal";
import { projects, type Project } from "@/content/portfolio";
import { FIRST_PROJECT } from "@/experience/stages";
import { ProjectMenu } from "./ProjectMenu";
import styles from "./sections.module.css";

export function Projects() {
  return (
    <section className={styles.projects} aria-labelledby="projects-title">
      <h2 id="projects-title" className="visually-hidden">
        Projects
      </h2>
      <ProjectMenu />
      {projects.map((project, index) => (
        <ProjectPanel key={project.id} project={project} index={index} />
      ))}
    </section>
  );
}

function ProjectPanel({ project, index }: { project: Project; index: number }) {
  // Text sits opposite the 3D screen, which alternates sides.
  const side = index % 2 === 0 ? "left" : "right";
  return (
    <article className={styles.panel} data-stage={FIRST_PROJECT + index} data-side={side}>
      {index === 0 && <span id="projects" className={styles.projectCentre} />}
      <span id={project.id} className={styles.projectCentre} />
      <div className={styles.card} data-text>
        <Glass>
          <div className={styles.cardBody}>
            <h3 className={styles.projectName}>
              <MaskedText text={project.name} />
            </h3>
            <Reveal>
              <Image
                className={styles.preview}
                src={project.screenshot ?? project.image}
                alt={project.screenshot ? `${project.name} home page` : `${project.name} logo`}
                data-screenshot={project.screenshot ? "" : undefined}
                sizes="20rem"
              />
              <p className={styles.year}>
                {project.year}
                {index === 0 && <span className={styles.hint}>Drag or tap the 3D screen</span>}
              </p>
              <p>{project.summary}</p>
              {project.details && <Details>{project.details}</Details>}
              {(project.live || project.screenshot) && (
                <div className={styles.actions}>
                  {project.live && (
                    <ActionLink href={project.live} primary describes={project.name}>
                      Visit live site
                    </ActionLink>
                  )}
                  {project.screenshot && (
                    <button
                      type="button"
                      className={styles.detailsButton}
                      aria-haspopup="dialog"
                      onClick={() => openPicture(project.id)}
                    >
                      Larger picture<span className="visually-hidden"> of {project.name}</span>
                    </button>
                  )}
                </div>
              )}
            </Reveal>
          </div>
        </Glass>
      </div>
    </article>
  );
}

function Details({ children }: { children: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button
        type="button"
        className={styles.detailsButton}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((current) => !current)}
      >
        {open ? "Show less" : "Read more"}
      </button>
      <div id={id}>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              className={styles.details}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <p>{children}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
