"use client";
import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { useContent } from "@/components/language/languageStore";
import { CountUp } from "@/components/ui/CountUp";
import { Glass } from "@/components/ui/Glass";
import { MaskedText, Reveal } from "@/components/ui/Reveal";
import { ABOUT, FIRST_SKILL } from "@/experience/stages";
import portrait from "../../../public/images/profile/kany.jpg";
import styles from "./sections.module.css";

export function About() {
  const { education, projects, skills, summary, text } = useContent();
  return (
    <section aria-labelledby="about-title">
      <div className={styles.panel} data-side="left">
        <span id="about" className={styles.sectionStart} />
        {/* On phones the scene rests at the top of this long panel, before the cards cover the steps. */}
        <div className={styles.openingScreen} data-stage={ABOUT} />
        <div className={`${styles.card} ${styles.bento}`} data-text>
          <Glass className={styles.wide} snow>
            <div className={styles.introduction}>
              <Portrait />
              <div>
                <h2 id="about-title" className={styles.sectionTitle}>
                  <MaskedText text={text.about} />
                </h2>
                <Reveal>
                  <p>{summary}</p>
                </Reveal>
              </div>
            </div>
          </Glass>
          <Glass snow>
            <Fact value={7} more label={text.yearsLabel} />
          </Glass>
          <Glass snow>
            <Fact value={projects.length} label={text.projectsLabel} />
          </Glass>
          <Glass className={styles.half} snow>
            <div className={styles.bentoBody}>
              <Career />
            </div>
          </Glass>
          <Glass className={styles.half} snow>
            <div className={styles.bentoBody}>
              <Reveal>
                <h3 className={styles.minorTitle}>{education.degree}</h3>
                <p>
                  {education.school}
                  <span className={styles.period}>{education.period}</span>
                </p>
              </Reveal>
            </div>
          </Glass>
        </div>
      </div>
      {skills.map((skill, index) => (
        <div
          key={skill.id}
          className={styles.panel}
          data-stage={FIRST_SKILL + index}
          data-side={index % 2 === 0 ? "right" : "left"}
        >
          <div className={styles.card} data-text>
            <Glass snow>
              <div className={styles.cardBody}>
                <Image className={styles.skillLogo} src={skill.image} alt="" sizes="6rem" />
                <h3 className={styles.projectName} lang="en">
                  <MaskedText text={skill.name} />
                </h3>
                <Reveal>
                  <p className={styles.year}>
                    {skill.focus}
                    {index === 0 && <span className={styles.hint}>{text.spinHint}</span>}
                  </p>
                  <p className={styles.use}>{skill.description}</p>
                  <ul className={styles.tools} aria-label={`Used with ${skill.name}`}>
                    {skill.tools.map((tool) => (
                      <li key={tool}>{tool}</li>
                    ))}
                  </ul>
                </Reveal>
              </div>
            </Glass>
          </div>
        </div>
      ))}
    </section>
  );
}

function Fact({ value, more, label }: { value: number; more?: boolean; label: string }) {
  return (
    <p className={styles.fact}>
      <strong>
        <CountUp to={value} />
        {more && "+"}
      </strong>{" "}
      {label}
    </p>
  );
}

/** The photo is uncovered once, then drifts slightly inside its frame while scrolling. */
function Portrait() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  return (
    <motion.div
      ref={ref}
      className={styles.portrait}
      initial="covered"
      whileInView="uncovered"
      viewport={{ once: true, amount: 0.3 }}
    >
      {/* The frame is observed, not the picture: a fully clipped element never counts as in view. */}
      <motion.div
        style={{ y, scale: 1.14 }}
        variants={{
          covered: { clipPath: "inset(100% 0% 0% 0%)" },
          uncovered: { clipPath: "inset(0% 0% 0% 0%)" },
        }}
        transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
        data-reveal
      >
        <Image
          src={portrait}
          alt="Seyhakany Chheng standing on the field of a stadium, wearing an event badge"
          sizes="10rem"
        />
      </motion.div>
    </motion.div>
  );
}

function Career() {
  const { jobs, text } = useContent();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.6"] });
  return (
    <Reveal>
      {/* The current job comes first, while the steps in the scene climb from the first job to it. */}
      <div className={styles.jobs} ref={ref}>
        {jobs.toReversed().map(({ company, period, roles }, index) => (
          <div key={company}>
            <h3 className={styles.minorTitle}>
              {company}
              <span className={styles.period}>{period}</span>
            </h3>
            <ol className={styles.career} data-current={index === 0 || undefined}>
              {roles.length > 1 && (
                <motion.span className={styles.careerLine} style={{ scaleY: scrollYProgress }} aria-hidden />
              )}
              {roles.map((role, step) => (
                <li key={role} aria-current={index === 0 && step === roles.length - 1 ? "step" : undefined}>
                  {role}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <p className={`${styles.hint} ${styles.hintLine}`}>{text.stepHint}</p>
    </Reveal>
  );
}
