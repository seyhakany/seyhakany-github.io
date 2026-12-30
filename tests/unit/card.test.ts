import { describe, expect, it } from "vitest";
import { qrPath } from "@/components/card/qr";
import { buildVcard, cardUrl, contacts } from "@/content/card";

describe("contact file", () => {
  const file = buildVcard("A".repeat(500));

  it("keeps every line within 75 bytes and restores to the original when unfolded", () => {
    for (const line of file.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
    expect(file.replaceAll("\r\n ", "")).toContain(`TYPE=JPEG:${"A".repeat(500)}\r\n`);
  });

  it("has the name, phone and email", () => {
    expect(file).toMatch(/^BEGIN:VCARD\r\nVERSION:3\.0\r\nN:Chheng;Seyhakany;;;\r\nFN:Seyhakany Chheng\r\n/);
    expect(file).toContain("TEL;TYPE=CELL:+85510715526\r\n");
    expect(file).toContain("EMAIL;TYPE=INTERNET:seyhakany8@gmail.com\r\n");
    expect(file).toMatch(/END:VCARD\r\n$/);
  });
});

it("links the phone without spaces", () => {
  expect(contacts[0].href).toBe("tel:+85510715526");
});

it("keeps the QR code coarse enough to scan from paper", () => {
  // 33 modules across 25 mm is 0.76 mm each. A longer address would make them smaller.
  expect(qrPath(cardUrl).size).toBeLessThanOrEqual(33);
});
