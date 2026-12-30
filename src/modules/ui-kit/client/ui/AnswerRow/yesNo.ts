// RF-GE-17: a yes or no as options. Whoever asks reads the answer back with isYes.
export const yesNo = {
  options: [
    { value: "true", label: "Sí" },
    { value: "false", label: "No" },
  ],
  // Null: an answer that is no yes or no.
  read: (value: string): boolean | null => (value === "true" || value === "false" ? value === "true" : null),
};
