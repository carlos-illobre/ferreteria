import type { JSX } from "preact";
import { useRef } from "preact/hooks";

export interface UseFilePick {
  accept: string;
  // The phone opens its back camera straight away.
  isCamera?: boolean;
  onFile: (file: File) => void;
}

// A hidden file field and what opens it, for any button or box (FilePick, a logo square…). Choosing a
// file gives it and empties the field, so the same file can be chosen again. Replaces the hidden inputs
// of domain CustomerLogo and PhotoCamera FileButton and of lists useFilePicker.
export const useFilePick = ({
  accept,
  isCamera,
  onFile,
}: UseFilePick): { open: () => void; input: JSX.Element } => {
  const ref = useRef<HTMLInputElement>(null);
  const picked = (event: Event): void => {
    const field = event.currentTarget as HTMLInputElement;
    const file = field.files?.[0];
    field.value = "";
    if (file) onFile(file);
  };
  const input = (
    <input
      ref={ref}
      type="file"
      accept={accept}
      capture={isCamera ? "environment" : undefined}
      hidden
      onChange={picked}
    />
  );
  return { open: () => ref.current?.click(), input };
};
