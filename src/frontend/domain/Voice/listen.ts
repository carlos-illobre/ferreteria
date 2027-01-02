// RF-VE-21 ADR-0066 §2: listens once to what somebody says, until they are silent. It only says what was understood: what to do with it
// is of whoever asks (searching, today). One at a time in the page, and it always ends: the microphone is never left open.
import { newRecognition, type Recognition, type RecognitionResult } from "./recognition";

// blocked: the browser does not let the page use the microphone. missing: there is none.
export type VoiceProblem = "blocked" | "missing" | "silent" | "offline" | "failed";

export interface Hearing {
  // It began to listen (""), and then what has been said up to now.
  onWords: (words: string) => void;
  // Once. said: the ways it was understood, the likeliest first; none: it was dropped.
  onEnd: (end: { said: string[] } | { problem: VoiceProblem }) => void;
}

export interface Listening {
  // What was said up to now counts.
  finish: () => void;
  // Nothing of it counts.
  drop: () => void;
}

// With noise around there is never a silence that ends it.
const LONGEST_MS = 20_000;
// What the last words take to be understood.
const LAST_WORDS_MS = 3000;

const problems: Readonly<Record<string, VoiceProblem>> = {
  "not-allowed": "blocked",
  "audio-capture": "missing",
  "no-speech": "silent",
};

const problemOf = (error: string): VoiceProblem =>
  problems[error] ?? (navigator.onLine ? "failed" : "offline");

const firstOf = (result: RecognitionResult | undefined): string =>
  (result?.[0]?.transcript ?? "").trim().toLowerCase();

// On Android a part may come twice, or again with more words.
const isSaidAgain = (result: RecognitionResult, next: RecognitionResult | undefined): boolean =>
  `${firstOf(next)} `.startsWith(`${firstOf(result)} `);

// The first way of every part, then the second one…
const waysOf = (all: readonly RecognitionResult[]): string[] => {
  const results = all.filter((one, at) => !isSaidAgain(one, all[at + 1]));
  return Array.from({ length: Math.max(...results.map(({ length }) => length)) }, (_, way) =>
    results
      .map((result) => (result[way] ?? result[0])?.transcript.trim())
      .filter(Boolean)
      .join(" "),
  ).filter(Boolean);
};

type End = Parameters<Hearing["onEnd"]>[0];

// What is listening now, and how it ends: once, whatever comes after.
let now: Listening | null = null;

const createEnd =
  (recognition: Recognition, hearing: Hearing) =>
  (how: End): void => {
    Object.assign(recognition, { onstart: null, onresult: null, onerror: null, onend: null });
    now = null;
    hearing.onEnd(how);
  };

// Each step has its longest time, and only the last one counts.
const createLimit = (): ((ms: number, onLate: () => void) => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (ms, onLate) => {
    clearTimeout(timer);
    timer = setTimeout(onLate, ms);
  };
};

const follow = (recognition: Recognition, hearing: Hearing): Listening => {
  const end = createEnd(recognition, hearing);
  const limit = createLimit();
  let said: string[] = [];
  let problem: VoiceProblem = "silent";
  let hasBegun = false;
  const endWithWords = (): void => end(said.length ? { said } : { problem });
  const drop = (): void => {
    end({ said: [] });
    recognition.abort();
  };
  const finish = (): void => {
    // Chrome is still asking whether the page may listen.
    if (!hasBegun) return drop();
    limit(LAST_WORDS_MS, () => {
      if (!recognition.onend) return;
      endWithWords();
      recognition.abort();
    });
    recognition.stop();
  };
  recognition.onstart = () => {
    hasBegun = true;
    limit(LONGEST_MS, () => recognition.onend && finish());
    hearing.onWords("");
  };
  recognition.onresult = ({ results }) => {
    said = waysOf(Array.from(results));
    hearing.onWords(said[0] ?? "");
  };
  recognition.onerror = ({ error }) => {
    // Another page took the microphone.
    if (error === "aborted") end({ said: [] });
    else problem = problemOf(error);
  };
  recognition.onend = endWithWords;
  return { finish, drop };
};

export const listen = (hearing: Hearing): Listening => {
  now?.drop();
  const recognition = newRecognition();
  Object.assign(recognition, { lang: "es-AR", interimResults: true, maxAlternatives: 5 });
  const listening = follow(recognition, hearing);
  now = listening;
  recognition.start();
  return listening;
};
