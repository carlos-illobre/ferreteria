// RF-GE-18: two clicks or two taps in a row. Not the browser's «dblclick»: not every phone says it, and after the first one closed what was on
// top it would land on what is under it.
const most = 500;

export const createDoubleTap = (onDouble: () => void): ((event: Pick<Event, "timeStamp">) => void) => {
  let last = -Infinity;
  return ({ timeStamp }) => {
    const isSecond = timeStamp - last <= most;
    last = isSecond ? -Infinity : timeStamp;
    if (isSecond) onDouble();
  };
};
