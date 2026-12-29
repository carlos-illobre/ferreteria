// RF-RS-17: an amount in cents, with figures of one width.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { formatCents } from "../formatCents";

export const Cents = ({
  cents,
  class: className = "",
}: {
  cents: number;
  class?: string | undefined;
}): JSX.Element => <span class={`${text.num} ${className}`}>{formatCents(cents)}</span>;
