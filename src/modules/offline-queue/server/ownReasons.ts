// Why the module itself leaves an operation for review: it is not one it knows, its key was already closed, or its id is
// already another one's.
export const ownReasons = { malformed: "malformed", closedKey: "closedKey", repeated: "repeated" } as const;
