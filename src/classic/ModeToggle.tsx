import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import IconButton from "@mui/material/IconButton";
import styled from "@emotion/styled";
import { useContext } from "react";
import { ThemeContext } from "./ThemeContextProvider";
import colorVariables from "./variables";

const StyledModeToggle = styled(IconButton)({
  position: "absolute",
  color: colorVariables.white,
  right: 20,
  top: 20,
  backgroundColor: colorVariables.black,
  transition: "0.3s ease-in-out all",
  "&:hover": {
    backgroundColor: colorVariables.white,
    color: colorVariables.black,
    transition: "0.3s ease-in-out all",
  },
});

const ModeToggle = () => {
  const { theme, setTheme } = useContext(ThemeContext);

  return (
    <StyledModeToggle
      onClick={setTheme}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    >
      {theme === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
    </StyledModeToggle>
  );
};

export default ModeToggle;
