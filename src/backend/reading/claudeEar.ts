// ADR-0034 §9: what each event of Anthropic's stream says (https://platform.claude.com/docs/en/build-with-claude/streaming): the tokens
// taken in, the pieces of text, why it finished with the tokens written, and its end. What it thinks, «ping» and any event it
// may add are not heard. The tokens of the start say nothing of the ones it goes on writing: they count only once it finished.
import * as v from "valibot";
import type { ReadingFailure } from "@shared/reading/aiFigures";
import type { Heard } from "./followAnswer";
import { ReadingFault } from "./readingFault";

const count = v.optional(v.number(), 0);
const eventSchema = v.variant("type", [
  v.object({
    type: v.literal("message_start"),
    message: v.object({ usage: v.object({ input_tokens: count }) }),
  }),
  v.object({
    type: v.literal("content_block_delta"),
    delta: v.object({ type: v.literal("text_delta"), text: v.string() }),
  }),
  v.object({
    type: v.literal("message_delta"),
    delta: v.object({ stop_reason: v.string() }),
    usage: v.object({ output_tokens: v.number() }),
  }),
  v.object({ type: v.literal("message_stop") }),
  v.object({ type: v.literal("error"), error: v.object({ type: v.string() }) }),
]);

type Event = v.InferOutput<typeof eventSchema>;
type EventOf<T extends Event["type"]> = Extract<Event, { type: T }>;

// The ones that come with a status of their own when nothing was answered yet (claude.ts).
const outcomes: Record<string, ReadingFailure> = {
  overloaded_error: "saturated",
  rate_limit_error: "planLimit",
};

// One for each answer.
export const claudeEar = (): ((said: unknown) => Heard) => {
  let input = 0;
  const hearing: { [T in Event["type"]]: (event: EventOf<T>) => Heard } = {
    message_start: ({ message }) => {
      input = message.usage.input_tokens;
      return {};
    },
    content_block_delta: ({ delta }) => ({ text: delta.text }),
    // Its count is of the whole answer, not of this event.
    message_delta: ({ delta, usage }) => ({
      end: delta.stop_reason === "end_turn" ? "whole" : "short",
      tokens: { input, output: usage.output_tokens },
    }),
    message_stop: () => ({ isOver: true }),
    error: ({ error }) => {
      throw new ReadingFault(outcomes[error.type] ?? "error", "Anthropic failed halfway.");
    },
  };
  return (said) => {
    const { success, output: event } = v.safeParse(eventSchema, said);
    return success ? (hearing[event.type] as (event: Event) => Heard)(event) : {};
  };
};
