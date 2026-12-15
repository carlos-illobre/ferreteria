// The data-* attributes among a piece's props (data-view-pane, data-keep…), to pass to its element.
export const dataOf = (props: object): Record<string, unknown> =>
  Object.fromEntries(Object.entries(props).filter(([key]) => key.startsWith("data-")));
