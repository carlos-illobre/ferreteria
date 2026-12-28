// What is about to come on the page (a section's search box, more rows), once it is there; unless the person does something
// else first.
import { watchPage } from "./watchPage";

export const onceThere = (find: () => HTMLElement | undefined, then: (found: HTMLElement) => void): void => {
  const stopWatching = watchPage(() => {
    const found = find();
    if (!found) return;
    stop();
    then(found);
  });
  const stop = (): void => {
    stopWatching();
    for (const done of ["keydown", "mousedown"]) removeEventListener(done, stop, true);
  };
  for (const done of ["keydown", "mousedown"]) addEventListener(done, stop, true);
};
