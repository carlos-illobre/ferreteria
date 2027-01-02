// RF-US-22: an address of before goes where its part is now, without staying in the history.
import { useEffect } from "preact/hooks";
import { useLocation } from "preact-iso";
import { routePath } from "../routePath";

export const Moved = ({ path }: { path: string }): null => {
  const { route } = useLocation();
  useEffect(() => route(routePath(path), true), [path]);
  return null;
};
