// Tests (RF-VE-19): a dictation that understands what the test says, in place of the browser's.
import { vi } from "vitest";
import type { Recognition } from "./recognition";

export interface FakeRecognition extends Recognition {
  start: ReturnType<typeof vi.fn<() => void>>;
  stop: ReturnType<typeof vi.fn<() => void>>;
  abort: ReturnType<typeof vi.fn<() => void>>;
  // Each part, in the ways it may have been said.
  hears: (...parts: string[][]) => void;
  fails: (error: string) => void;
}

// Every one made, the last one last.
export const fakeRecognitions = (): FakeRecognition[] => {
  const made: FakeRecognition[] = [];
  const create = (): FakeRecognition => {
    const one: FakeRecognition = {
      lang: "",
      interimResults: false,
      maxAlternatives: 1,
      onstart: null,
      onresult: null,
      onerror: null,
      onend: null,
      start: vi.fn<() => void>(),
      stop: vi.fn<() => void>(),
      abort: vi.fn<() => void>(),
      hears: (...parts) =>
        one.onresult?.({ results: parts.map((ways) => ways.map((transcript) => ({ transcript }))) }),
      fails: (error) => {
        one.onerror?.({ error });
        one.onend?.();
      },
    };
    made.push(one);
    return one;
  };
  // Called with new, a function that returns an object gives that object.
  vi.stubGlobal("webkitSpeechRecognition", function webkitSpeechRecognition() {
    return create();
  });
  return made;
};
