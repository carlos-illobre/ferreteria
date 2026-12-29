// CU-19 RF-GE-13: leaving a role with unsaved changes asks as «Descartar» does.
import type { JSX } from "preact";
import { DiscardDialog } from "@domain/DiscardButton/DiscardDialog";
import { useRoles } from "../useRoles";

export const LeaveRoleDialog = (): JSX.Element | null => {
  const { leaving, stay, confirmLeave } = useRoles();
  return leaving.value && <DiscardDialog onClose={stay} onDiscard={confirmLeave} />;
};
