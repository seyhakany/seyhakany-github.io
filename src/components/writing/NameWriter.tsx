"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useContent } from "@/components/language/languageStore";
import styles from "./NameWriter.module.css";
import { shapeWord } from "./shapeWord";
import { setWord } from "./wordStore";

const LONGEST = 14;
/** How long the word stays after the visitor has finished, in milliseconds. */
const STAY = 8000;

/** Writes what the visitor types with the tiles of the logo. Nothing is stored or sent. */
export function NameWriter() {
  const { text } = useContent();
  const id = useId();
  const [name, setName] = useState("");
  const request = useRef(0);
  const typing = useRef(0);
  const leaving = useRef(0);

  useEffect(
    () => () => {
      window.clearTimeout(typing.current);
      window.clearTimeout(leaving.current);
      setWord(null);
    },
    [],
  );

  const write = (value: string) => {
    setName(value);
    window.clearTimeout(typing.current);
    window.clearTimeout(leaving.current);
    typing.current = window.setTimeout(async () => {
      request.current += 1;
      const current = request.current;
      const word = value.trim() ? await shapeWord(value.trim()) : null;
      // Someone may have typed on while the font was loading.
      if (current === request.current) setWord(word);
    }, 300);
  };
  const finish = () => {
    window.clearTimeout(leaving.current);
    if (name) leaving.current = window.setTimeout(() => write(""), STAY);
  };

  return (
    <div className={styles.writer}>
      <label htmlFor={id}>{text.nameLabel}</label>
      <div className={styles.row}>
        <input
          id={id}
          className={styles.input}
          value={name}
          maxLength={LONGEST}
          placeholder={text.namePlaceholder}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          onChange={(event) => write(event.target.value)}
          onFocus={() => window.clearTimeout(leaving.current)}
          onBlur={finish}
          // Puts the keyboard away on phones, which uncovers the word.
          onKeyDown={(event) => event.key === "Enter" && !event.nativeEvent.isComposing && event.currentTarget.blur()}
        />
        <span className={styles.hint}>{text.breakHint}</span>
      </div>
    </div>
  );
}
