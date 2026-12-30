"use client";
import { copyLabels, useCopy } from "@/components/ui/useCopy";
import { person } from "@/content/portfolio";
import { cardHref } from "@/content/site";
import CustomButton from "./CustomButton";
import Title from "./Title";

const links = [
  { label: "LinkedIn", href: person.links.linkedIn },
  { label: "GitHub", href: person.links.github },
  { label: "Name card", href: cardHref },
];

const plainButton = { padding: 0, border: 0, background: "none", font: "inherit" };

const ContactPage = () => {
  const { state, copy } = useCopy(person.email);
  return (
    <div id="contact" style={{ fontWeight: 600, padding: "30px 0 80px" }}>
      <Title>Contact</Title>
      <p>Have a project or a role in mind? Send me an email at {person.email}.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
        <a href={`mailto:${person.email}`}>
          <CustomButton sx={{ padding: "5px 20px" }}>Email me</CustomButton>
        </a>
        <button type="button" style={plainButton} onClick={copy}>
          <CustomButton sx={{ padding: "5px 20px", minWidth: 130 }}>
            <span aria-live="polite">{copyLabels[state]}</span>
          </CustomButton>
        </button>
        {links.map(({ label, href }) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer">
            <CustomButton sx={{ padding: "5px 20px" }}>{label}</CustomButton>
          </a>
        ))}
      </div>
    </div>
  );
};

export default ContactPage;
