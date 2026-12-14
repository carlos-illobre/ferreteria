import { useState } from "preact/hooks";

const KEY = "frame-more";

// «Más» is open on one of its sections, or when the user left it open in this session.
export const useMoreOpen = (hasActive: boolean): [boolean, () => void] => {
  const [isOpen, setIsOpen] = useState(hasActive || sessionStorage.getItem(KEY) === "1");
  const toggle = (): void => {
    sessionStorage.setItem(KEY, isOpen ? "0" : "1");
    setIsOpen(!isOpen);
  };
  return [isOpen, toggle];
};
