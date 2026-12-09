// `data-preview="hover"` paints the hover state statically (the dev catalog shows it next to the
// resting state, like the Figma frame). Hover/focus state shared by the navigable rows (Figma surface/brand-light, radius 10). Focus
// paints the same surface as hover so keyboard users get the same cue. Text colors never go on
// the <a>: index.css has an unlayered `a:hover { color }`.
export const NAV_ROW_STATE_CLASS =
  "rounded-md data-[preview=hover]:bg-surface-brand-light hover:bg-surface-brand-light focus-visible:bg-surface-brand-light focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700";
