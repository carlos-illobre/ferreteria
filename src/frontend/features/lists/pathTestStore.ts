// Tests only: the store of a sheet on its way, loaded from the mocks (ADR-0046 «Stores del frontend»).
import { expect, vi } from "vitest";
import type { SheetPath, SheetQuestion, SheetStep } from "@shared/lists/sheetPathTypes";
import * as api from "./api";
import { createPath } from "./createPath";
import { pathActions } from "./pathActions";
import type { PathStore } from "./PathContext";

export const leave = vi.fn();
export const openedPath = async (sheetId = "new"): Promise<PathStore> => {
  const store = createPath(await api.getSheetPath(sheetId));
  return { ...store, ...pathActions(store, leave) };
};
export const questionIn = ({ step }: SheetPath): SheetQuestion =>
  (step as Extract<SheetStep, { kind: "question" }>).question;
export const settled = (store: PathStore): Promise<void> =>
  vi.waitFor(() => expect(store.sending.value).toBeNull());
