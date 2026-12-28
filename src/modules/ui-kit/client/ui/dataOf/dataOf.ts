// The data-* attributes among a piece's props (data-view-pane, data-keep…), to pass to its element. One that is only there
// (data-more) has no value: Preact would write «true».
export const dataOf = (props: object): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(props)
      .filter(([key]) => key.startsWith("data-"))
      .map(([key, value]) => [key, value === true ? "" : value]),
  );
