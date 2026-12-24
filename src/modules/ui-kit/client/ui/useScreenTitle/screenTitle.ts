// The title a screen gives itself (a product's name), over the frame's fixed one; null when it gives none.
import { signal } from "@preact/signals";

export const screenTitle = signal<string | null>(null);
