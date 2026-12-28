"use client";
import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { Glass } from "@/components/ui/Glass";
import { MaskedText, Reveal } from "@/components/ui/Reveal";
import { education, experience, person, skills } from "@/content/portfolio";
import { ABOUT, FIRST_SKILL } from "@/experience/stages";
import portrait from "../../../public/images/profile/kany.jpg";
import styles from "./sections.module.css";

export function About() {
  return (
    <section id="about" aria-labelledby="about-title">
      <div className={styles.panel} data-stage={ABOUT} data-side="left">
        <div className={styles.card} data-text>
          <Glass>
            <div className={styles.cardBody}>
              <div className={styles.introduction}>
                <Portrait />
                <h2 id="about-title" className={styles.sectionTitle}>
                  <MaskedText text="About me" />
                </h2>
              </div>
              <Reveal>
                <p>{person.summary}</p>
              </Reveal>
              <Career />
              <Reveal>
                <h3 className={styles.minorTitle}>Education</h3>
                <p>
                  {education.degree}, {education.school}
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
                  <p>
                    Experience level: <strong>{skill.level}</strong>
                  </p>
                </Reveal>
              </div>
            </Glass>
          </div>
        </div>
      ))}
    </section>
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
