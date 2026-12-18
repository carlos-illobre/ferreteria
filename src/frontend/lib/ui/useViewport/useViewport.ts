// ADR-0009: whether the screen is a phone's or a computer's.
import { signal, type ReadonlySignal } from "@preact/signals";

// ADR-0009: up to 899 px is the phone, from 900 px the desktop. CSS uses the same width in
// `@media (max-width: 899px)`; this hook is only for interaction differences (dialog vs sheet).
const query = window.matchMedia("(max-width: 899px)");
const isPhone = signal(query.matches);
query.addEventListener("change", () => {
  isPhone.value = query.matches;
});

export const useViewport = (): { isPhone: ReadonlySignal<boolean> } => ({ isPhone });
