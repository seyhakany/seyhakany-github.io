import colorVariables from "./variables";
import HomeIcon from "@mui/icons-material/Home";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import InfoIcon from "@mui/icons-material/Info";
import EmailIcon from "@mui/icons-material/Email";

export const navigation = [
  {
    label: "Home",
    background: colorVariables.error,
    icon: <HomeIcon className="icon" />,
    link: "home",
  },
  {
    label: "Project",
    background: colorVariables.warning,
    icon: <AccountTreeIcon className="icon" />,
    link: "project",
  },
  {
    label: "About",
    background: colorVariables.success,
    icon: <InfoIcon className="icon" />,
    link: "about",
  },
  {
    label: "Contact",
    background: colorVariables.sky,
    icon: <EmailIcon className="icon" />,
    link: "contact",
  },
];
