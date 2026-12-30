import { person } from "./portfolio";
import { site } from "./site";

/** Where the QR code leads. Printed cards depend on it, so it should not change. */
export const cardUrl = `${site.url}/card/`;
export const vcardName = "seyhakany-chheng.vcf";

/** In millimetres. The size of a bank card, which blank NFC cards also have. The bleed is trimmed off, so a slightly crooked cut leaves no white edge. */
export const CARD = { width: 85.6, height: 54, bleed: 3 } as const;

export type ContactId = "phone" | "email" | "portfolio" | "linkedIn" | "github" | "facebook";

const withoutScheme = (url: string) => url.replace(/^https:\/\/(www\.)?/, "");
const handle = (url: string) => url.slice(url.lastIndexOf("/") + 1);

/** `printed` is what fits on the card, beside an icon. */
export const contacts: { id: ContactId; label: string; printed: string; href: string }[] = [
  { id: "phone", label: "Phone", printed: person.phone, href: `tel:${person.phone.replaceAll(" ", "")}` },
  { id: "email", label: "Email", printed: person.email, href: `mailto:${person.email}` },
  { id: "linkedIn", label: "LinkedIn", printed: handle(person.links.linkedIn), href: person.links.linkedIn },
  { id: "github", label: "GitHub", printed: handle(person.links.github), href: person.links.github },
  { id: "facebook", label: "Facebook", printed: handle(person.links.facebook), href: person.links.facebook },
  // Last, because only the bottom of the card has room for an address this long beside the QR code.
  { id: "portfolio", label: "Portfolio", printed: withoutScheme(site.url), href: `${site.url}/` },
];

const escape = (value: string) => value.replace(/[\\,;]/g, "\\$&");

/** vCard lines hold 75 bytes; longer ones continue on the next line after a space. */
const fold = (line: string) => line.replace(/^.{75}|.{74}/g, (part, at: number) => (at + part.length < line.length ? `${part}\r\n ` : part));

/** The contact file phones offer to save. Version 3.0 is the one that iOS and Android both read fully. */
export function buildVcard(photo?: string) {
  const [first, last] = person.name.split(" ");
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escape(last)};${escape(first)};;;`,
    `FN:${escape(person.name)}`,
    `TITLE:${escape(person.role)}`,
    `TEL;TYPE=CELL:${person.phone.replaceAll(" ", "")}`,
    `EMAIL;TYPE=INTERNET:${person.email}`,
    `ADR;TYPE=WORK:;;;${escape(person.city)};;;${escape(person.country)}`,
    `URL:${site.url}/`,
    `X-SOCIALPROFILE;TYPE=linkedin:${person.links.linkedIn}`,
    `X-SOCIALPROFILE;TYPE=github:${person.links.github}`,
    `X-SOCIALPROFILE;TYPE=facebook:${person.links.facebook}`,
    ...(photo ? [`PHOTO;ENCODING=b;TYPE=JPEG:${photo}`] : []),
    "END:VCARD",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
