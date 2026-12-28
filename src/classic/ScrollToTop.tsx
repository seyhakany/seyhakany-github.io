import colorVariables, { isDark } from "./variables";
import styled from "@emotion/styled";
import KeyboardArrowUp from "@mui/icons-material/KeyboardArrowUp";
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import Zoom from "@mui/material/Zoom";
import useScrollTrigger from "@mui/material/useScrollTrigger";
import { useCallback } from "react";

const StyledButton = styled(Box)((props) => {
  const dark = isDark(props);
  return {
    position: "fixed",
    bottom: 32,
    right: 32,
    zIndex: 999,
    "& .MuiFab-root": {
      background:
        dark ? colorVariables.light_mode : colorVariables.dark_mode,
      color: colorVariables.white,
      "&:hover": {
        background: `${
          dark ? colorVariables.light_mode : colorVariables.dark_mode
        }90`,
      },
    },
  };
});

function ScrollToTopFab() {
  // Use `window` instead of `body` as `document` will be `undefined` when the
  // hooks first runs. By default, useScrollTrigger will attach itself to `window`.
  const trigger = useScrollTrigger({
    // Number of pixels needed to scroll to toggle `trigger` to `true`.
    threshold: 100,
  });
  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <Zoom in={trigger}>
      <StyledButton
        role="presentation"
        // Place the button in the bottom right corner.
      >
        <Fab onClick={scrollToTop} size="small" aria-label="Scroll back to top">
          <KeyboardArrowUp fontSize="medium" />
        </Fab>
      </StyledButton>
    </Zoom>
  );
}
export default ScrollToTopFab;
