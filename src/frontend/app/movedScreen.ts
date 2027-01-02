// RF-US-22: /admin showed the parameters, the copies, how long the activity is kept and who may sign in; who may not see the
// parameters finds their part in its own tab. Null: the screen stays where it is, or the person may see none.
import { canOpenPlace } from "./canOpenPlace";

const moved: Readonly<Record<string, readonly string[]>> = { admin: ["users", "backups", "audit"] };

// Each one's path is its id.
export const movedScreen = (id: string): string | null => {
  const to = canOpenPlace(id) ? undefined : moved[id]?.find(canOpenPlace);
  return to ? `/${to}` : null;
};
