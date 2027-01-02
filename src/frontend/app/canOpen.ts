// RF-US-22: whether the signed-in person may open an entry of the menu: with any of its permissions, or none needed (RF-EM-07).
import { canDo } from "@domain/Access/canDo";
import type { MenuOpener } from "./menu";

export const canOpen = ({ permissions, isForAnyone }: MenuOpener): boolean =>
  isForAnyone === true || canDo(...permissions);
