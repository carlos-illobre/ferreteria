// «Más» is open on one of its sections, or when the user left it open in this session.
import { useState } from "preact/hooks";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";

const KEY = "frame-more";

export const useMoreOpen = (hasActive: boolean): [boolean, () => void] => {
  const [isOpen, setIsOpen] = useState(hasActive || sessionValue.read(KEY) === "1");
  const toggle = (): void => {
    sessionValue.write(KEY, isOpen ? "0" : "1");
    setIsOpen(!isOpen);
  };
  return [isOpen, toggle];
};
