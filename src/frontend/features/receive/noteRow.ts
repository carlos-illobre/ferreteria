// CU-13: a line of the delivery note as the screen has it, with an id of its own: two may be of the same product.
import type { ReceivedLine } from "@shared/receive/types";
import type { NoteRow } from "./createReceive";

let nextId = 1;

export const noteRow = (line: ReceivedLine): NoteRow => ({ ...line, id: nextId++, mayRepeat: false });
