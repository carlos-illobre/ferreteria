// RF-VE-01 RF-US-06: whether this device's own camera reads, or a phone does for it.
import type { ScanVia } from "./scanVia";

export const isOwnCamera = (via: ScanVia): boolean => via === "own" || via === "computer";
