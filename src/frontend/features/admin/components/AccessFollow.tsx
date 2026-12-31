// CU-19 RF-US-38 RF-US-24: what the chosen person can do is asked for when they are chosen, when somebody's roles are saved from
// here, when the server says that something changed, whoever did it, and when the page is seen again. It draws nothing.
import { useEffect } from "preact/hooks";
import { listenUserAccessChanged } from "../api";
import { useAdmin } from "../useAdmin";

export const AccessFollow = ({ id }: { id: string | undefined }): null => {
  const { userAccess, roleSaves } = useAdmin();
  useEffect(() => listenUserAccessChanged(() => void userAccess.refresh()), [userAccess]);
  // Hidden, the page has no event channel (ADR-0030 §1): seen again, it asks for what it may have missed.
  useEffect(() => {
    const seen = (): void => {
      if (document.visibilityState === "visible") void userAccess.refresh();
    };
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [userAccess]);
  useEffect(() => void userAccess.refresh(), [userAccess, id, roleSaves.value]);
  return null;
};
