"use client";
import { useContent } from "@/components/language/languageStore";

export function SkipLink() {
  const { text } = useContent();
  return (
    <a className="skip-link" href="#main">
      {text.skip}
    </a>
  );
}
