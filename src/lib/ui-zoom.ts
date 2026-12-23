/**
 * On laptop screens the whole panel is drawn a little smaller with CSS zoom (see --z in globals.css).
 * Pop-ups placed from getBoundingClientRect() (screen pixels) divide by this to land in the right spot.
 */
export const uiZoom = () => {
  if (typeof window === "undefined") return 1;
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--z")) || 1;
};
