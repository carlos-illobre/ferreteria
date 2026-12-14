import { useLayoutEffect } from "preact/hooks";
import { screenTitle } from "./screenTitle";

// The screen's own title while it is shown (the frame shows it instead of the route's).
export const useScreenTitle = (title: string | null): void => {
  useLayoutEffect(() => {
    screenTitle.value = title;
    return () => {
      screenTitle.value = null;
    };
  }, [title]);
};
