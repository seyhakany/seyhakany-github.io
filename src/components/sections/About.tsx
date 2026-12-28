"use client";
import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { Glass } from "@/components/ui/Glass";
import { MaskedText, Reveal } from "@/components/ui/Reveal";
import { education, experience, person, projects, skills, type Skill } from "@/content/portfolio";
import { ABOUT, FIRST_SKILL } from "@/experience/stages";
import portrait from "../../../public/images/profile/kany.jpg";
import styles from "./sections.module.css";

export function About() {
  return (
    <section id="about" aria-labelledby="about-title">
      <div className={styles.panel} data-side="left">
        {/* On phones the scene rests at the top of this long panel, before the cards cover the steps. */}
        <div className={styles.openingScreen} data-stage={ABOUT} />
        <div className={`${styles.card} ${styles.bento}`} data-text>
          <Glass className={styles.wide}>
            <div className={styles.introduction}>
              <Portrait />
              <div>
                <h2 id="about-title" className={styles.sectionTitle}>
                  <MaskedText text="About me" />
                </h2>
                <Reveal>
                  <p>{person.summary}</p>
                </Reveal>
              </div>
            </div>
          </Glass>
          <Glass>
            <Fact value="7+" label="years in front-end development" />
          </Glass>
          <Glass>
            <Fact value={String(projects.length)} label="projects you can explore here" />
          </Glass>
          <Glass className={styles.wide}>
            <div className={styles.bentoBody}>
              <Career />
            </div>
          </Glass>
          <Glass className={styles.wide}>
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
            <Glass>
              <div className={styles.cardBody}>
                <Image className={styles.skillLogo} src={skill.image} alt="" sizes="6rem" />
                <h3 className={styles.projectName}>
                  <MaskedText text={skill.name} />
                </h3>
                <Reveal>
                  <p className={styles.year}>{skill.versions}</p>
                  <p>{skill.description}</p>
                  <ul className={styles.tools} aria-label={`Used with ${skill.name}`}>
                    {skill.tools.map((tool) => (
                      <li key={tool}>{tool}</li>
                    ))}
                  </ul>
                  <Level level={skill.level} />
                </Reveal>
              </div>
            </Glass>
          </div>
        </div>
      ))}
    </section>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <p className={styles.fact}>
      <strong>{value}</strong> {label}
    </p>
  );
}

const levels: Skill["level"][] = ["Low", "Medium", "High"];

function Level({ level }: { level: Skill["level"] }) {
  const reached = levels.indexOf(level);
  return (
    <div className={styles.level}>
      <p>
        Experience level: <strong>{level}</strong>
      </p>
      <div className={styles.meter} aria-hidden>
        {levels.map((step, index) => (
          <span key={step}>
            <motion.span
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: index <= reached ? 1 : 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: 0.25 + index * 0.18, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </span>
        ))}
      </div>
    </div>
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
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.6"] });
  return (
    <Reveal>
      <h3 className={styles.minorTitle}>
        {experience.company}
        <span className={styles.period}>{experience.period}</span>
      </h3>
      <ol className={styles.career} ref={ref}>
        <motion.span className={styles.careerLine} style={{ scaleY: scrollYProgress }} aria-hidden />
        {experience.roles.map((role, index) => (
          <li key={role} aria-current={index === experience.roles.length - 1 ? "step" : undefined}>
            {role}
          </li>
        ))}
      </ol>
    </Reveal>
  );
}
