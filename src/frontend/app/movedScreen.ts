// RF-US-22: /admin showed the parameters and who may sign in; who may only see the second finds it at Usuarios. Null:
// the screen stays where it is, or the person may see neither.
import { canOpenPlace } from "./canOpenPlace";

const moved: Readonly<Record<string, { id: string; path: string }>> = {
  admin: { id: "users", path: "/users" },
};

export const movedScreen = (id: string): string | null => {
  const to = moved[id];
  return to && !canOpenPlace(id) && canOpenPlace(to.id) ? to.path : null;
};
