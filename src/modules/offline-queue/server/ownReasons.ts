// Why the module itself leaves an operation for review: it is no operation, the host has no such kind or version,
// its key was already closed, or its id is already another one's (a kind may say it too).
export const ownReasons = {
  malformed: "malformed",
  unknownKind: "unknownKind",
  closedKey: "closedKey",
  repeated: "repeated",
} as const;
