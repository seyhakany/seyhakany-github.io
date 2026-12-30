"use client";
import styled from "@emotion/styled";
import { navigation } from "./data";
import Box from "@mui/material/Box";
import colorVariables, { isDark } from "./variables";

const StyledNavigation = styled("nav")((props) => {
  const dark = isDark(props);

  return {
    background:
      dark ? colorVariables.dark_charcoal : colorVariables.gray67,

    position: "fixed",
    right: "0",
    top: "50%",
    display: "flex",
    flexDirection: "column",
    // Only the icons show until one is pointed at.
    transform: "translateX(calc(100% - 44px))",
    transition: "0.2s all ease-in-out",
    zIndex: 10,
    "& .navigation-item": {
      whiteSpace: "nowrap",
      display: "inherit",
      gap: 10,
      justifyContent: "space-between",
      alignItems: "center",
      padding: "5px 10px",
      color: dark ? colorVariables.black : colorVariables.white,
      transform: "translateX(0)",
      fontWeight: 600,
      cursor: "pointer",
      background: `${colorVariables.gray67}50`,
      transition: "0.2s ease-in all",
      textDecoration: "none",
      "& span:first-child": {
        display: "flex",
      },
      "&:hover": {
        transition: "0.2s ease-out all",
        transform: "translate(-68px, -5px) scale(1.1)",
        color: colorVariables.white,
      },
    },
    // On phones there is no free edge beside the card, so the icons sit in a row above it.
    "@media (max-width: 599px)": {
      top: 10,
      right: "50%",
      flexDirection: "row",
      transform: "translateX(50%)",
      "& .navigation-item": {
        padding: 10,
        "& span:last-child": { display: "none" },
        "&:hover": { transform: "none" },
      },
    },
  };
});

const Navigation = () => {
  return (
    <>
      <StyledNavigation aria-label="Main">
        {navigation?.map((n, index) => {
          return (
            <Box
              key={`navigation_${index}_fixed`}
              className="navigation-item"
              sx={{
                "&:hover": {
                  background: `${n?.background} !important`,
                },
              }}
              component={"a"}
              aria-label={n?.label}
              href={`#${n?.link}`}
            >
              <span>{n?.icon}</span>
              <span>{n?.label}</span>
            </Box>
          );
        })}
      </StyledNavigation>
    </>
  );
};

export default Navigation;
