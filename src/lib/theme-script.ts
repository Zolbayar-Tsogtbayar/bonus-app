/**
 * Runs in <head> before the page paints, so a saved dark theme never flashes light.
 * Keep in sync with applyTheme() in src/components/theme-toggle.tsx.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("theme");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light"}catch(_){}})()`;
