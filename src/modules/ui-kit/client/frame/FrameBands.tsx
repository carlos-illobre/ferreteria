// The host's bands at the top of the frame, over the header (computer) or the whole screen (phone), measured.
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import type { FrameParts } from "./frameProps";
import { usePublishedHeight } from "./usePublishedHeight";
import styles from "./FrameBands.module.css";

export const FrameBands = ({ Bands }: Pick<FrameParts, "Bands">): JSX.Element => {
  const bands = useRef<HTMLDivElement>(null);
  usePublishedHeight(bands);
  return (
    <div ref={bands} class={styles.bands}>
      <Bands />
    </div>
  );
};
