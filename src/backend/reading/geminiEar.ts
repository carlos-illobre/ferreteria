// ADR-0034 §9: what each event of Google's stream says: a GenerateContentResponse with the next piece of text and what was used so
// far; the last one, why it finished (https://aistudio.google.com/api-reference/generate-content/stream-generate-content). The
// stream has no other end. A failure halfway comes as the refusal it would have been.
import * as v from "valibot";
import type { Heard } from "./followAnswer";
import { geminiFault } from "./geminiFault";

const part = v.object({ text: v.optional(v.string(), ""), thought: v.optional(v.boolean()) });
const candidate = v.object({
  finishReason: v.optional(v.string()),
  content: v.optional(v.object({ parts: v.optional(v.array(part), []) }), {}),
});
const count = v.optional(v.number());
const eventSchema = v.object({
  candidates: v.optional(v.array(candidate), []),
  promptFeedback: v.optional(v.object({ blockReason: v.optional(v.string()) })),
  // A count of 0 is left out: one that only thought has no candidatesTokenCount.
  usageMetadata: v.optional(
    v.object({ promptTokenCount: count, candidatesTokenCount: count, thoughtsTokenCount: count }),
  ),
  error: v.optional(v.object({ code: v.unknown() })),
});

type Event = v.InferOutput<typeof eventSchema>;

type Usage = NonNullable<Event["usageMetadata"]>;

const tokensOf = ({ promptTokenCount = 0, candidatesTokenCount = 0, thoughtsTokenCount = 0 }: Usage) => ({
  input: promptTokenCount,
  output: candidatesTokenCount + thoughtsTokenCount,
});

// A blocked photo has no candidates.
const reasonOf = ({ candidates: [first], promptFeedback }: Event): string | undefined =>
  promptFeedback?.blockReason ?? first?.finishReason;

const endOf = (event: Event): Heard["end"] => {
  const reason = reasonOf(event);
  if (!reason) return undefined;
  return reason === "STOP" ? "whole" : "short";
};

const textOf = ({ candidates: [first] }: Event): string =>
  (first?.content.parts ?? [])
    .filter(({ thought }) => !thought)
    .map(({ text }) => text)
    .join("");

// One for each answer.
export const geminiEar = (): ((said: unknown) => Heard) => {
  let used: Usage = {};
  let hasEnded = false;
  // Before it writes, only the photo is counted: that says nothing of what it goes on using.
  const countedIn = ({ usageMetadata }: Event): Heard["tokens"] => {
    if (!usageMetadata) return undefined;
    used = { ...used, ...usageMetadata };
    return hasEnded || used.candidatesTokenCount !== undefined ? tokensOf(used) : undefined;
  };
  const heardOf = (event: Event): Heard => {
    const end = endOf(event);
    hasEnded ||= end !== undefined;
    const tokens = countedIn(event);
    return {
      text: textOf(event),
      ...(end && { end }),
      // Its count may come after its end.
      ...(tokens && { tokens, isOver: hasEnded }),
    };
  };
  return (said) => {
    const { success, output: event } = v.safeParse(eventSchema, said);
    if (!success) return {};
    if (event.error) throw geminiFault(event.error.code, said);
    return heardOf(event);
  };
};
