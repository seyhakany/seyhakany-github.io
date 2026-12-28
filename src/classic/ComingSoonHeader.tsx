import styled from "@emotion/styled";
import { Arvo } from "next/font/google";
import { newVersionHref } from "@/content/site";
import colorVariables from "./variables";

const StyledGradient = styled("div")({
  "@keyframes gradient": {
    "0%": { backgroundPosition: "0% 50%" },
    "50%": { backgroundPosition: "100% 50%" },
    "100%": { backgroundPosition: "0% 50%" },
  },
  background: "linear-gradient(-45deg, #ffbd44, #FF605C, #23a6d5, #00CA4E)",
  backgroundSize: "400% 400%",
  animation: "gradient 15s ease infinite",
  minHeight: "50px",
  padding: "7px 16px",
  fontWeight: "bold",
  fontSize: "20px",
  display: "flex",
  flexWrap: "wrap",
  gap: "8px 20px",
  justifyContent: "center",
  alignItems: "center",
  color: "white",
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
});

const StyledSwitch = styled("a")({
  padding: "5px 16px",
  background: colorVariables.black,
  boxShadow: `0 0 0 ${colorVariables.white}`,
  color: colorVariables.white,
  fontSize: "16px",
  textDecoration: "none",
  transition: "0.2s ease-in-out",
  "&:hover, &:focus-visible": {
    boxShadow: `4px 4px 0 ${colorVariables.white}`,
    transform: "translate(-4px, -4px)",
  },
});

const ArvoFont = Arvo({ subsets: ["latin"], weight: "400" });

const ComingSoonHeader = () => (
  <StyledGradient className={ArvoFont.className}>
    Something Awesome Is Coming...
    <StyledSwitch href={newVersionHref}>See the new version</StyledSwitch>
  </StyledGradient>
);

export default ComingSoonHeader;
