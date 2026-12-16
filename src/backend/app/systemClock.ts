// The real clock (ADR-0023 §5).
import type { Clock } from "./clock";

export const systemClock: Clock = () => new Date();
