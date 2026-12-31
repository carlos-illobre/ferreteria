// RF-EM-04: the keys of the drawing. Ctrl + Z undoes the last mark; in the text being written it is the text's.
type Pressed = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey" | "isComposing">;

const isWithCtrl = ({ ctrlKey, metaKey, shiftKey, altKey }: Pressed): boolean =>
  (ctrlKey || metaKey) && !shiftKey && !altKey;

export const markKeys = {
  isUndo: (event: Pressed): boolean => isWithCtrl(event) && event.key.toLowerCase() === "z",
  // Enter while the keyboard is still putting a word together chooses the word.
  leavesText: ({ key, isComposing }: Pressed): boolean =>
    !isComposing && (key === "Enter" || key === "Escape"),
};
