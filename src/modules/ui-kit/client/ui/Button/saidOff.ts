// RF-GE-14: a button that can do nothing now, as its element says it: off, and why. Not with the page's own «disabled», which takes neither
// the cursor nor the tap that show it (Tooltips).
export const saidOff = (why: string) =>
  ({ "aria-disabled": "true", "aria-description": why, "data-tip": why }) as const;
