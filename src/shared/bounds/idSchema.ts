// RNF-30: an id the client sends back (a product's, a customer's, a sale's…): bounded, like every text of a body.
import * as v from "valibot";

export const idSchema = v.pipe(v.string(), v.maxLength(100));
