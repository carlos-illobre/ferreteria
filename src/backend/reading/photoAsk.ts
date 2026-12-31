// ADR-0034 §3: what any provider is asked for a photo: the rules, the photo, what it is and the fields wanted.
import type { DocumentKind } from "@shared/reading/types";
import type { AiAsk } from "./aiAdapter";
import { documentAsks, readingRules } from "./documentAsks";

export const photoAsk = (kind: DocumentKind, image: Uint8Array, today: string): AiAsk => {
  const { is, schema } = documentAsks[kind];
  return { rules: readingRules(today), photo: Buffer.from(image).toString("base64"), text: is, schema };
};
