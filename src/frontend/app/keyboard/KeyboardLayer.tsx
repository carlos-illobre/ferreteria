// ADR-0058 §4: the keyboard of the computer's view, on while this is on the page, and the list «Otras cosas» when it is
// asked for (RF-TE-19).
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { More } from "@modules/keyboard-navigation/client/moreOf";
import { MoreMenu } from "./MoreMenu";
import { startKeyboard } from "./startKeyboard";

export const KeyboardLayer = (): JSX.Element | null => {
  const [more, setMore] = useState<More | null>(null);
  useEffect(() => startKeyboard(setMore), []);
  return more && <MoreMenu more={more} onClose={() => setMore(null)} />;
};
