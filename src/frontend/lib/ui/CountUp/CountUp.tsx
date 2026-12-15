import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { formatDecimal } from "../../format/formatDecimal";
import { Amount } from "../Amount/Amount";
import { isMotionReduced } from "../../motion/isMotionReduced";

export interface CountUpProps {
  value: number;
  // A count of units (whole numbers on the way), not an amount of money.
  isPlain?: boolean;
  // Text right after a plain count ("%"), in the same text node so it lays out like the mockup.
  suffix?: string;
}

const DURATION = 900;

const plain = (shown: number, value: number): string =>
  formatDecimal(shown === value ? value : Math.round(shown));

// An amount that counts up from zero when it appears (docs/ux/lineamientos.md «Movimiento»).
export const CountUp = ({ value, isPlain, suffix = "" }: CountUpProps): JSX.Element => {
  const [shown, setShown] = useState(isMotionReduced() ? value : 0);
  useEffect(() => {
    if (isMotionReduced()) return setShown(value);
    let start = 0;
    let frame = requestAnimationFrame(function step(time) {
      start ||= time;
      const k = Math.min(1, (time - start) / DURATION);
      setShown(value * (1 - Math.pow(1 - k, 3)));
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return isPlain ? <>{`${plain(shown, value)}${suffix}`}</> : <Amount value={shown} />;
};
