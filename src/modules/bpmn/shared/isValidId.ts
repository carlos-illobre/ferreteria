// An id the module keeps (ADR-0051 §2): an XML name of letters, digits, «_», «-» and «.», up to 64, that is not one
// writeBpmn uses itself (writtenIds). Any other id is replaced when a file is read.
import { writtenIds } from "./writtenIds";

const idPattern = /^[A-Za-z_][\w.-]{0,63}$/;
const taken = new Set<string>(Object.values(writtenIds));

export const isValidId = (id: string): boolean =>
  idPattern.test(id) && !taken.has(id) && !id.endsWith(writtenIds.drawingSuffix);
