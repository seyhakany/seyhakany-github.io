export const SWITCH_KEY = "sk-switch";
export const SWITCH_END = "sk-switch-end";

/** Longest the cover may stay if the 3D scene never takes over. */
const LIMIT = 6000;

/**
 * Runs before the first paint. When the visitor comes from the other version it covers the
 * page with the last picture of the 3D wall, so the scene continues across the page load.
 * The build adds the script's hash to the Content Security Policy.
 */
export const arrivalScript = `try{const p=sessionStorage.getItem("${SWITCH_KEY}");if(p){sessionStorage.removeItem("${SWITCH_KEY}");const r=document.documentElement;r.style.setProperty("--switch-picture",'url("'+p+'")');r.dataset.switch="arriving";setTimeout(()=>{if(r.dataset.switch==="arriving"){delete r.dataset.switch;dispatchEvent(new Event("${SWITCH_END}"))}},${LIMIT})}}catch{}`;
