// RF-GE-09, ADR-0034 §5: how long a reading seen live may take, for the server that gives it up and the screen that waits for it.
const wholeMs = 90_000;

export const liveReadingWaits = {
  // The whole reading: the 8192 tokens asked for at most, at some 100 a second.
  wholeMs,
  // With no sign of the server for longer than that, its answer is not coming. Not less: while the AI thinks the server tells
  // nothing, and a proxy may hold it all back until the end.
  silenceMs: wholeMs + 10_000,
};
