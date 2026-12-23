// How names are measured and laid out (ADR-0051 §3): a fixed 12 px letter, so the editor, the names' places in the
// file (rename) and the downloaded image (diagramImage) wrap the same text the same way.
export const textMetrics = {
  fontSize: 12,
  letterWidth: 7,
  lineHeight: 14,
  // Letters per line of a name under an event or a gateway, and inside a task.
  labelLetters: 16,
  taskLetters: 13,
};
