import styled from "@emotion/styled";
import IconButton from "@mui/material/IconButton";
import FacebookIcon from "@mui/icons-material/Facebook";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import colorVariables, { isDark, transition } from "./variables";
import Box from "@mui/material/Box";

const buttons = [
  {
    icon: <FacebookIcon />,
    label: "facebook",
    background: colorVariables.facebook,
    link: "https://www.facebook.com/seyha.kany.1?mibextid=LQQJ4d",
  },
  {
    icon: <LinkedInIcon />,
    label: "linkedIn",
    background: colorVariables.linkedIn,
    link: "https://www.linkedin.com/in/chheng-seyhakany-1975a814a",
  },
];

const StyledSocial = styled("div")((props) => {
  const dark = isDark(props);
  return {
    "@keyframes borderRipple": {
      from: {
        border: `1px solid ${
          dark ? colorVariables.gray67 : colorVariables.dark_charcoal
        }`,
        opacity: 1,
        transform: "scale(0)",
      },
      to: {
        border: `1px solid ${
          dark ? colorVariables.gray67 : colorVariables.dark_charcoal
        }`,
        opacity: 0,
        transform: "scale(35)",
      },
    },
    position: "absolute",
    display: "table",
    gap: 5,
    flexDirection: "column",
    top: "20px",
    left: "20px",
    textDecoration: "unset",
    "& .ripple-container": {
      position: "relative",
      inset: 0,
      textDecoration: "unset",
      "&:hover": {
        "& .ripple-border": {
          position: "absolute",
          borderRadius: "50px",
          width: "100%",
          height: "100%",
          inset: 0,
          transformOrigin: "center",
          animation: "borderRipple 1.5s infinite",
        },
      },
    },
  };
});

const StyledSocialButton = styled(IconButton)(
  ({ custombackground }: { custombackground?: string }) => ({
    transition: transition.theme,
    zIndex: 1,
    background: `transparent`,
    "&:hover": {
      background: `${custombackground}`,
      color: colorVariables.white,
      transition: transition.theme,
    },
  })
);

const Social = () => {
  return (
    <StyledSocial>
      {buttons?.map((button) => (
        <Box
          className="ripple-container"
          style={{ position: "relative" }}
          key={button?.label}
        >
          <Box component="a" href={button?.link} target="_blank" rel="noopener noreferrer">
            <StyledSocialButton
              custombackground={button.background}
              aria-label={button?.label}
            >
              {button?.icon}
            </StyledSocialButton>
          </Box>
          <div className="ripple-border" />
        </Box>
      ))}
    </StyledSocial>
  );
};

export default Social;
