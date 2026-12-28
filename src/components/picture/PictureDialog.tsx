"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { ActionLink } from "@/components/ui/ActionLink";
import { projects } from "@/content/portfolio";
import styles from "./PictureDialog.module.css";
import { closePicture, useOpenPicture } from "./pictureStore";

/** A project's picture as large as the screen allows. */
export function PictureDialog() {
  const open = useOpenPicture();
  const project = projects.find(({ id }) => id === open?.project);
  const phone = open?.kind === "phone" ? project?.phoneScreenshot : undefined;
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (project && !element.open) element.showModal();
    if (!project && element.open) element.close();
  }, [project]);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      data-phone={phone ? "" : undefined}
      aria-labelledby="picture-title"
      onClose={closePicture}
      // Everything inside has its own element, so only the backdrop is the dialog itself.
      onClick={(event) => event.target === event.currentTarget && closePicture()}
    >
      {project && (
        <div className={styles.sheet}>
          <div className={styles.bar}>
            <h2 id="picture-title" className={styles.title}>
              {project.name}
            </h2>
            <button type="button" className={styles.close} onClick={closePicture} aria-label="Close picture">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <Image
            className={styles.picture}
            src={phone ?? project.screenshot ?? project.image}
            alt={
              phone
                ? `${project.name} home page on a phone`
                : project.screenshot
                  ? `${project.name} home page`
                  : `${project.name} logo`
            }
            data-logo={project.screenshot ? undefined : ""}
            sizes="90vw"
          />
          {project.live && (
            <div className={styles.actions}>
              <ActionLink href={project.live} primary describes={project.name}>
                Visit live site
              </ActionLink>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
