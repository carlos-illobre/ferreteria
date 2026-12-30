// RF-RS-74: the sheet drawn again at the size it is seen. One drawing at a time: of the sizes asked for meanwhile (a window that grows, a
// pinch), only the last one.
export interface RedrawSetup<T> {
  draw: (width: number) => Promise<T>;
  show: (drawn: T) => void;
}

// width: in the screen's own dots. One that cannot be drawn leaves what is seen.
export const createRedraw = <T>({ draw, show }: RedrawSetup<T>): ((width: number) => Promise<void>) => {
  let wanted = 0;
  let last = 0;
  let isDrawing = false;
  const drawLast = async (): Promise<void> => {
    last = wanted;
    const drawn = await draw(last).catch(() => null);
    if (drawn !== null && last === wanted) show(drawn);
  };
  return async (width) => {
    wanted = width;
    if (isDrawing) return;
    isDrawing = true;
    while (last !== wanted) await drawLast();
    isDrawing = false;
  };
};
