// A customer's two letters for its avatar while it has no logo (CU-14, RF-CC-01).

// The first letter of the first two words: «Plomería Ruiz» → «PR».
export const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
