// RF-VE-18: the unit the screen showed a quantity in (null: units). If the product has another one by now, the server converts it.
// Without it (an app from before, which only knew units): in what the list says.
import * as v from "valibot";

export const unitSeenSchema = v.optional(v.nullable(v.picklist(["m", "kg", "l"])));
