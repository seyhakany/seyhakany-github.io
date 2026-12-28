import { person } from "@/content/portfolio";
import CustomButton from "./CustomButton";
import Title from "./Title";

const links = [
  { label: "Email me", href: `mailto:${person.email}` },
  { label: "LinkedIn", href: person.links.linkedIn },
  { label: "GitHub", href: person.links.github },
];

const ContactPage = () => (
  <div id="contact" style={{ fontWeight: 600, padding: "30px 0 80px" }}>
    <Title>Contact</Title>
    <p>Have a project or a role in mind? Send me an email at {person.email}.</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
      {links.map(({ label, href }) => (
        <a key={label} href={href} {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
          <CustomButton sx={{ padding: "5px 20px" }}>{label}</CustomButton>
        </a>
      ))}
    </div>
  </div>
);

export default ContactPage;
