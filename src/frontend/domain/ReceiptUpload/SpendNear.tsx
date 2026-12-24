// RF-GE-08 RNF-23
import type { JSX } from "preact";
import { Pill } from "@modules/ui-kit/client/ui/index";
import { aiSpend, type AiSpend } from "./aiSpend";
import styles from "./ReadProblem.module.css";

export interface SpendNearProps {
  // The month's spending; by default, the current one.
  spend?: AiSpend;
  class?: string | undefined;
}

// From 80 % of the month's AI cap, the photo box says so (photos are still read).
export const SpendNear = ({
  spend = aiSpend.value,
  class: className = "",
}: SpendNearProps): JSX.Element | null =>
  spend === "near" ? (
    <Pill tone="urgent" icon="triangle-alert" class={`${styles.near} ${className}`}>
      Se usó el 80 % del gasto en IA del mes
    </Pill>
  ) : null;
