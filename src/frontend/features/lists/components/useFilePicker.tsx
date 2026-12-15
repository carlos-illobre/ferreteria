import type { JSX } from "preact";
import { useRef } from "preact/hooks";

// The browser's file chooser for the formats the readers know (RF-LP-10); choosing one imports it.
export const useFilePicker = (onPick: () => void): { open: () => void; input: JSX.Element } => {
  const ref = useRef<HTMLInputElement>(null);
  const input = (
    <input
      ref={ref}
      type="file"
      accept=".xlsx,.xls,.csv"
      hidden
      onChange={(event) => {
        if (event.currentTarget.files?.length) onPick();
        event.currentTarget.value = "";
      }}
    />
  );
  return { open: () => ref.current?.click(), input };
};
