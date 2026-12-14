import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Amount } from "../Amount/Amount";
import { isMotionReduced } from "../../motion/isMotionReduced";

export interface CountUpProps {
  value: number;
}

const DURATION = 900;

// An amount that counts up from zero when it appears (docs/ux/lineamientos.md «Movimiento»).
export const CountUp = ({ value }: CountUpProps): JSX.Element => {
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
  return <Amount value={shown} />;
};
