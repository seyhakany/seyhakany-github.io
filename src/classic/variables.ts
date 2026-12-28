import type { Theme } from "@mui/material/styles";

const colorVariables = {
  success: "#00CA4E",
  warning: "#ffbd44",
  error: "#FF605C",
  sky: "#23a6d5",
  dark_charcoal: "#333",
  black: "#000",
  white: "#fff",
  facebook: "#3b5998",
  linkedIn: "#0072b1",
  gray67: "#ababab",
  light_mode: "#003892",
  dark_mode: "#001e3c",
};

export const transition = {
  theme: "0.2s all ease-in-out",
};

/** The colour mode, read from the theme that Emotion passes to a styled component. */
export const isDark = ({ theme }: { theme: unknown }) => (theme as Theme).palette.mode === "dark";

export default colorVariables;
