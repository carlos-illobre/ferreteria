// RF-VE-10 RF-US-22
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/index";
import { canDo } from "../Access/canDo";

export interface RemoveCodeButtonProps {
  // Where there is room: with its words.
  hasText?: boolean;
  onClick: () => void;
}

const text = "Quitar el código";

// Next to a code of a product: takes it off, with «Deshacer». It asks for «Cambiar productos».
export const RemoveCodeButton = ({ hasText = false, onClick }: RemoveCodeButtonProps): JSX.Element | null => {
  if (!canDo("products.edit")) return null;
  const words = hasText ? { children: text } : { isIcon: true, label: text, tip: text };
  return <Button size="sm" icon="trash-2" onClick={onClick} {...words} />;
};
