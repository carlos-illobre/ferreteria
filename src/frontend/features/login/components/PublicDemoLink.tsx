// RF-US-14: «Probar la demo», next to «Privacidad» on the real Ingreso (the computer's card foot and the phone's
// «Conocer más»), only when the demo's address was set at build time.
import type { JSX } from "preact";
import { publicDemo } from "../publicDemo";

export interface PublicDemoLinkProps {
  // The look of the «Privacidad» next to it.
  class: string | undefined;
}

export const PublicDemoLink = ({ class: look }: PublicDemoLinkProps): JSX.Element | null => {
  const link = publicDemo.link();
  return link ? (
    <a class={look} href={link}>
      Probar la demo
    </a>
  ) : null;
};
