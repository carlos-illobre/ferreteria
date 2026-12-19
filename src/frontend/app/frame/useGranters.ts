// RF-US-28 RF-US-23: who can give the missing permission, asked once per notice; null while it is not known (or
// could not be asked: the notice then says to ask whoever runs the system). ask null: nothing to ask.
import { useEffect, useState } from "preact/hooks";
import { getGranters } from "@features/roles/api";
import type { GrantAsk, Granters } from "@shared/roles/types";

export const useGranters = (ask: GrantAsk | null): Granters | null => {
  const key = ask && (ask.permission ?? "");
  const [answer, setAnswer] = useState<{ key: string; granters: Granters } | null>(null);
  useEffect(() => {
    if (key === null) return undefined;
    let isCurrent = true;
    getGranters(key ? { permission: key } : {}).then(
      (granters) => isCurrent && setAnswer({ key, granters }),
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
  }, [key]);
  return answer && answer.key === key ? answer.granters : null;
};
