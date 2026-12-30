"use client";
import styled from "@emotion/styled";
import colorVariables, { isDark } from "./variables";
import Image from "next/image";

import AngularLogo from "../../public/images/tech/angular.png";
import VueLogo from "../../public/images/tech/vue.png";
import ReactLogo from "../../public/images/tech/react.png";
import Title from "./Title";

const experiences = [
  {
    position: "Senior Frontend Developer (present)",
    date: "Apr 2025 - Present",
    company: "Wing Bank",
  },
  {
    position: `Intern, 
    Junior Web Developer, 
    Senior Web Developer, Lead Web Developer`,
    date: "Sep 2019 - Mar 2025",
    company: "Pathmazing Inc",
    detail: ["coding", "testing", "deploying"],
  },
];

const educations = [
  {
    school: "Bachelor of Computer Science, Royal University of Phnom Penh",
    date: "2014 - 2018",
  },
];

const technicalSkills = [
  {
    name: "React",
    image: ReactLogo,
    description: "main framework, used across many projects",
    tools: "Next.js, Redux Toolkit, Material UI, TypeScript",
  },
  {
    name: "Vue",
    image: VueLogo,
    description: "used on a project for a US client",
    tools: "Nuxt, Vuex",
  },
  {
    name: "Angular",
    image: AngularLogo,
    description: "used to maintain an existing web application",
    tools: "NgRx, Bootstrap",
  },
];

const StyledContentWrapper = styled("div")((props) => {
  const dark = isDark(props);
  return {
    display: "flex",
    fontSize: "14px",
    "& label": {
      marginRight: "20px",
      color: dark ? colorVariables.gray67 : colorVariables.black,
    },
  };
});

const StyledTechnical = styled("div")((props) => {
  const dark = isDark(props);
  return {
    display: "flex",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 50,
    maxWidth: "750px",
    margin: "auto",
    color: dark ? colorVariables.gray67 : colorVariables.black,
    "& .tech": {
      textAlign: "center",
    },
  };
});

const AboutPage = () => {
  return (
    <div id="about" style={{ fontWeight: 600 }}>
      <Title>About Me</Title>
      <p>{`Meticulous Web Developer with over 7 years of front-end experience and passion for responsive website design.`}</p>
      <div>
        <div>Education:</div>
        <div style={{ marginBottom: "10px" }}>
          {educations?.map((e, index) => {
            return (
              <StyledContentWrapper key={`education_${index}`}>
                <label>{e?.date}</label>
                <div className="content">
                  <div className="main">{e?.school}</div>
                </div>
              </StyledContentWrapper>
            );
          })}
        </div>
        <div>Experience:</div>
        <div style={{ marginBottom: "20px" }}>
          {experiences?.map((e, index) => {
            return (
              <StyledContentWrapper key={`education_${index}`}>
                <label>{e?.date}</label>
                <div className="content">
                  <div className="main">{e?.company}</div>
                  <div className="sub">{e?.position}</div>
                </div>
              </StyledContentWrapper>
            );
          })}
        </div>
        <div style={{ marginBottom: "10px" }}>Technical Skills:</div>
        <StyledTechnical>
          {technicalSkills?.map((t, index) => {
            return (
              <div className="tech" key={`tech_${index}`}>
                <Image src={t?.image} width={100} height={90} alt={t?.name} />
                <div>{t?.name}</div>
                <div>{t?.description}</div>
                <div style={{ maxWidth: 200, margin: "5px auto 0", fontSize: 14 }}>{t?.tools}</div>
              </div>
            );
          })}
        </StyledTechnical>
      </div>
    </div>
  );
};

export default AboutPage;
