export const THEME_KEY = "sk-theme";

/** Applies the remembered theme before the first paint. The build adds its hash to the policy. */
export const themeScript = `try{document.documentElement.dataset.theme=localStorage.getItem("${THEME_KEY}")==="light"?"light":"dark"}catch{document.documentElement.dataset.theme="dark"}`;
