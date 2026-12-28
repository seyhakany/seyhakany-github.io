export const LANGUAGE_KEY = "sk-language";

/** Marks the page's language before the first paint, so its letters get the right font and spacing. */
export const languageScript = (homePath: string) =>
  `try{if(location.pathname===${JSON.stringify(homePath)}&&localStorage.getItem("${LANGUAGE_KEY}")==="km")document.documentElement.lang="km"}catch{}`;
