// CU-04 RF-LP-21 ADR-0067 §7: the store of a sheet on its way: its step, as the server says it, and what the person is doing with its question.
import { signal, type Signal } from "@preact/signals";
import type { SheetPath } from "@shared/lists/sheetPathTypes";

export interface Path {
  path: Signal<SheetPath>;
  // «Ver otro producto»: which one the question is seen with, from 0.
  product: Signal<number>;
  // What is on its way to the server: the option touched, or the button; null: nothing.
  sending: Signal<string | null>;
  // «Ninguno de estos»: what is being told, in a few words; null: the options are in sight.
  told: Signal<string | null>;
  // The cell pointed at, by its place in the piece's columns, still to be confirmed.
  pointed: Signal<number | null>;
}

export const createPath = (path: SheetPath): Path => ({
  path: signal(path),
  product: signal(0),
  sending: signal(null),
  told: signal(null),
  pointed: signal(null),
});
