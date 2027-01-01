// An action's answer told live (ADR-0054 §8): what the client asks for (Accept) and what each event of the stream carries. The
// last one is the answer as it would have come on its own, with its status; without it, the stream was cut and nobody knows.

export const liveType = "text/event-stream";

export type LiveEvent = { told: unknown } | { answer: { status: number; body: string } };
