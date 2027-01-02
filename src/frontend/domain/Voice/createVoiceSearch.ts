// RF-VE-21 ADR-0066 §3: searching a product by voice, in one finder: from the tap on its microphone to the search, which is the same as
// if it had been typed.
import { signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { spokenSearches } from "@shared/voice/spokenSearches";
import { firstFound } from "./firstFound";
import { listen, type Listening, type VoiceProblem } from "./listen";

export interface VoiceSearchOf {
  // Whether the finder has something for what would be typed.
  finds: (query: string) => boolean;
  // What the box shows while it listens; null: what it had.
  onWords: (words: string | null) => void;
  onSearch: (query: string) => void;
}

export interface VoiceSearchHost extends VoiceSearchOf {
  // It ended, and nobody dropped it.
  onOver: () => void;
}

// asking: Chrome asks whether the page may listen. searching: it no longer listens.
type VoiceState = "off" | "asking" | "listening" | "searching";

export interface VoiceSearch {
  state: ReadonlySignal<VoiceState>;
  // Why it cannot listen, for its window, until it is closed.
  barred: ReadonlySignal<"blocked" | "missing" | null>;
  // A tap on the microphone: it listens or, if it was listening, it ends with what was said.
  toggle: () => void;
  // It ends with what was said; when it is not listening, nothing: it never starts it.
  finish: () => void;
  // It stops at once, and the box goes back to what it had.
  drop: () => void;
  closeBarred: () => void;
}

const texts: Readonly<Record<Exclude<VoiceProblem, "blocked" | "missing">, string>> = {
  silent: "No te escuché. Tocá el micrófono y probá de nuevo.",
  offline: "Sin internet no se puede buscar por voz. Escribí lo que buscás.",
  failed: "No se pudo escuchar. Probá de nuevo o escribí lo que buscás.",
};

interface Outcome {
  barred: Signal<"blocked" | "missing" | null>;
  // The box goes back to what it had.
  rest: () => void;
  tell: (problem: VoiceProblem) => void;
  search: (said: string[]) => Promise<void>;
}

// How it ends, once it no longer listens.
const createOutcome = (of: () => VoiceSearchHost, state: Signal<VoiceState>): Outcome => {
  const barred: Outcome["barred"] = signal(null);
  // Another one each time: the one before was dropped.
  let round = 0;
  const rest = (): void => {
    round += 1;
    state.value = "off";
    of().onWords(null);
  };
  const tell = (problem: VoiceProblem): void => {
    rest();
    if (problem === "blocked" || problem === "missing") barred.value = problem;
    else showToast({ text: texts[problem], icon: "circle-alert" });
    of().onOver();
  };
  // What was said stays in the box meanwhile.
  const search = async (said: string[]): Promise<void> => {
    const queries = spokenSearches(said);
    // «Buscá», and nothing else.
    if (!queries.length) return tell("silent");
    state.value = "searching";
    const own = round;
    const query = await firstFound(queries, {
      finds: (one) => of().finds(one),
      isDropped: () => own !== round,
    });
    if (query === null) return;
    rest();
    of().onSearch(query);
    of().onOver();
  };
  return { barred, rest, tell, search };
};

// of: read each time, for the finder's products change.
export const createVoiceSearch = (of: () => VoiceSearchHost): VoiceSearch => {
  const state = signal<VoiceState>("off");
  const { barred, rest, tell, search } = createOutcome(of, state);
  let listening: Listening | null = null;
  const start = (): void => {
    barred.value = null;
    state.value = "asking";
    listening = listen({
      onWords: (words) => {
        state.value = "listening";
        of().onWords(words);
      },
      onEnd: (end) => {
        listening = null;
        if ("problem" in end) tell(end.problem);
        else if (end.said.length) void search(end.said);
        else rest();
      },
    });
  };
  const finish = (): void => listening?.finish();
  return {
    state,
    barred,
    finish,
    toggle: () => (state.peek() === "off" ? start() : finish()),
    drop: () => {
      listening?.drop();
      if (state.peek() === "searching") rest();
    },
    closeBarred: () => void (barred.value = null),
  };
};
