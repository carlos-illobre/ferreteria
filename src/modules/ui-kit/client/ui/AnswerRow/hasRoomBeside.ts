// RF-GE-17: whether the options of a question fit next to it; longer ones go under it.
const longest = 12;

export const hasRoomBeside = (options: readonly { label: string }[]): boolean =>
  options.every(({ label }) => label.length <= longest);
