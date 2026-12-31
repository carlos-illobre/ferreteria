// ADR-0034 §1: what is kept of the AI chosen: one of the catalogue's models.
import * as v from "valibot";
import { aiModelIds } from "./aiModels";

export const aiModelSchema = v.picklist(aiModelIds);

export const aiChoiceSchema = v.object({ model: aiModelSchema });
