/**
 * Runs before the first paint and decides whether the intro plays: once per
 * session, on the home page only, and never with reduced motion. Without
 * JavaScript nothing is set and the overlay stays hidden. The build adds the
 * script's hash to the Content Security Policy.
 */
export const introScript = (homePath: string) =>
  `try{if(location.pathname===${JSON.stringify(homePath)}&&!location.hash&&!sessionStorage.getItem("sk-intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){sessionStorage.setItem("sk-intro","1");document.documentElement.dataset.intro="play"}}catch{}`;
