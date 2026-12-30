"use client";
import styled from "@emotion/styled";
import type { CSSProperties } from "react";
import { useWindowWidth } from "./useWindowWidth";
import Image from "next/image";
import Profile from "../../public/images/profile/kany.jpg";
import { RoughNotation, RoughNotationGroup } from "react-rough-notation";
import colorVariables, { isDark } from "./variables";

import { Graduate } from "next/font/google";
import { person } from "@/content/portfolio";
import { resumeHref } from "@/content/site";
import MacNavigation from "./MacNavigation";
import CustomButton from "./CustomButton";

const Graduate_Font = Graduate({
  weight: "400",
  display: "swap",
  subsets: ["latin"],
});

const StyledHomePage = styled("div")((props) => {
  const dark = isDark(props);
  return {
    background:
      dark ? colorVariables.dark_charcoal : colorVariables.gray67,
    position: "relative",
    border: `1px solid ${
      dark ? colorVariables.dark_charcoal : colorVariables.gray67
    }`,
    maxWidth: "100%",
    height: "100vh",
    maxHeight: "700px",
    margin: "auto",
    borderRadius: 15,
    overflow: "hidden",
    zIndex: 1,
    "& .bg-skew": {
      position: "absolute",
      width: "60%",
      height: "100%",
      inset: 0,
      background: dark ? colorVariables.black : colorVariables.white,
      transform: "skew(50deg)",
      transformOrigin: "bottom left",
      transition: "0.2s ease",
      zIndex: 0,
    },
    "& .card-container": {
      position: "absolute",
      width: "100%",
      height: "100%",
      inset: 0,
      padding: 10,
      display: "flex",

      "& .profile-container-image, & .profile-container-text": {
        width: "50%",
        height: "100%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        padding: 20,
        textAlign: "center",
        gap: 20,
        margin: "auto",
      },
      "& .profile-container-image .profile-image": {
        position: "relative",
        "& img": {
          borderRadius: "50%",
          objectFit: "cover",
        },
      },
      "& .profile-container-text": {
        fontSize: 30,
      },
    },
    // Ends above the version switch, which would otherwise cover the job title.
    "@media (max-width: 494px)": {
      height: "calc(100svh - 170px)",
      minHeight: 380,
      "& .card-container .profile-container-image, & .card-container .profile-container-text": {
        width: "100%",
        height: "auto",
        padding: 5,
        margin: "auto 0",
        gap: 12,
      },
      "& .profile-container-image .profile-image img": {
        width: "min(170px, 18svh)",
        height: "min(170px, 18svh)",
      },
      "& .card-container .profile-container-text": { fontSize: "clamp(20px, 3.4svh, 28px)", lineHeight: 1.45 },
    },
  };
});

const HomePage = () => {
  const width = useWindowWidth();
  const narrow = width > 0 && width < 495;
  let skew: CSSProperties | undefined;
  if (narrow) skew = { transform: "rotate(90deg) translateX(-125%) scale(1.5)", width: "100%" };
  else if (width > 495) skew = { transform: `skew(${(width / 100) * 1.5}deg)`, width: "60%" };

  return (
    <StyledHomePage id="home">
      <div className="bg-skew" style={skew} />
      <MacNavigation />
      <div className="card-container" style={{ flexDirection: narrow ? "column" : "row" }}>
        <div className="profile-container-image">
          <div className="profile-image">
            <Image
              src={Profile}
              alt="profile image"
              width={200}
              height={200}
            />
          </div>
          <div style={{ display: "flex", gap: 15 }}>
            <a href={resumeHref} target="_blank" rel="noopener noreferrer">
              <CustomButton sx={{ padding: "5px 10px" }}>Resume</CustomButton>
            </a>
            <a href={`mailto:${person.email}`}>
              <CustomButton sx={{ padding: "5px 10px", whiteSpace: "nowrap" }}>Email me</CustomButton>
            </a>
          </div>
        </div>
        <div className="profile-container-text">
          <RoughNotationGroup show>
            <h1 style={{ margin: 0, font: "inherit" }}>
              Hi, My name is{" "}
              <RoughNotation type="highlight" multiline color="#00CA4E">
                <span className={Graduate_Font.className}>
                  CHHENG SEYHAKANY
                </span>
              </RoughNotation>
            </h1>
            <div>
              I am a{" "}
              <RoughNotation
                type="box"
                multiline
                color={colorVariables.warning}
                strokeWidth={5}
              >
                <span className={Graduate_Font.className}>
                  SENIOR FRONTEND DEVELOPER
                </span>
              </RoughNotation>
            </div>
          </RoughNotationGroup>
        </div>
      </div>
    </StyledHomePage>
  );
};

export default HomePage;
