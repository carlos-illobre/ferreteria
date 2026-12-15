// CU-04
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { formatThousands } from "@lib/format/formatThousands";
import { isMotionReduced } from "@lib/motion/isMotionReduced";

const DURATION = 900;

// A count that counts up from zero when it appears, with the thousands dot (fb.js FB.countUp:
// lib/ui CountUp writes plain counts without it, reported as a shared change).
export const CountThousands = ({ value }: { value: number }): JSX.Element => {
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
  return <>{formatThousands(shown)}</>;
};
