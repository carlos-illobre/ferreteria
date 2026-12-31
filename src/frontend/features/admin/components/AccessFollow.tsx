// CU-19 RF-US-38 RF-US-24: what the chosen person can do is asked for when they are chosen, when somebody's roles are saved from
// here and when the server says that something changed, whoever did it. It draws nothing.
import { useEffect } from "preact/hooks";
import { listenUserAccessChanged } from "../api";
import { useAdmin } from "../useAdmin";

export const AccessFollow = ({ email }: { email: string }): null => {
  const { userAccess, roleSaves } = useAdmin();
  useEffect(() => listenUserAccessChanged(() => void userAccess.refresh()), [userAccess]);
  useEffect(() => void userAccess.refresh(), [userAccess, email, roleSaves.value]);
  return null;
};
