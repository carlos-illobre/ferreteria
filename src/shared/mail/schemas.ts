// What the client sends to load the keys of the business Gmail's own Google project (ADR-0062 §2, RNF-30): the id as Google writes it, and the secret, visible characters
// without spaces.
import * as v from "valibot";
import { typedText } from "@modules/request-guard/shared/typedText";

export const mailKeyLength = 255;

export const mailClientIdSchema = v.pipe(
  v.string(),
  v.trim(),
  v.maxLength(mailKeyLength),
  v.regex(/^[A-Za-z0-9-]+\.apps\.googleusercontent\.com$/, typedText),
);

export const saveMailClientSchema = v.object({
  id: mailClientIdSchema,
  secret: v.pipe(v.string(), v.maxLength(mailKeyLength), v.regex(/^[\x21-\x7e]+$/, typedText)),
});
