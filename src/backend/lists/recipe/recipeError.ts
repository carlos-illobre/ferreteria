// ADR-0067 §1: the two ways a recipe does not read. The messages are in Spanish and say how to correct it: whoever writes the
// recipe gets them.

// The recipe does not fit the sheet: nothing is read.
export class RecipeError extends Error {}

// A row that can not be read for sure: it counts as unread, with its reason. A wrong price is worse.
export class RowError extends Error {}
