// Visual tests (ADR-0016): whether the running test is the phone one.
import { test } from "@playwright/test";

// Whether the running test is the phone project (390 × 844) rather than the desktop one.
export const isPhone = (): boolean => test.info().project.name === "phone";
