// RF-VE-19 ADR-0066 §3: searching a product by voice, in one finder: from the tap on its microphone to the search, which is the same as
// if it had been typed.
import { signal, type ReadonlySignal } from "@preact/signals";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { spokenSearches } from "@shared/voice/spokenSearches";
import { listen, type Listening, type VoiceProblem } from "./listen";

export interface VoiceSearchOf {
  // Whether the finder has something for what would be typed.
  finds: (query: string) => boolean;
  // What the box shows while it listens; null: what it had.
  onWords: (words: string | null) => void;
  onSearch: (query: string) => void;
}

export interface VoiceSearch {
  // asking: Chrome asks whether the page may listen.
  state: ReadonlySignal<"off" | "asking" | "listening">;
  // Why it cannot listen, for its window, until it is closed.
  barred: ReadonlySignal<"blocked" | "missing" | null>;
  // A tap on the microphone: it listens or, if it was listening, it ends with what was said.
  toggle: () => void;
  // It stops at once, and the box goes back to what it had.
  drop: () => void;
  closeBarred: () => void;
}

const texts: Readonly<Record<Exclude<VoiceProblem, "blocked" | "missing">, string>> = {
  silent: "No te escuché. Tocá el micrófono y probá de nuevo.",
  offline: "Sin internet no se puede buscar por voz. Escribí lo que buscás.",
  failed: "No se pudo escuchar. Probá de nuevo o escribí lo que buscás.",
};

// of: read each time, for the finder's products change.
export const createVoiceSearch = (of: () => VoiceSearchOf): VoiceSearch => {
  const state = signal<"off" | "asking" | "listening">("off");
  const barred = signal<"blocked" | "missing" | null>(null);
  let listening: Listening | null = null;
  const tell = (problem: VoiceProblem): void => {
    if (problem === "blocked" || problem === "missing") barred.value = problem;
    else showToast({ text: texts[problem], icon: "circle-alert" });
  };
  const search = (said: string[]): void => {
    const searches = spokenSearches(said);
    const query = searches.find(of().finds) ?? searches[0];
    if (query) of().onSearch(query);
    // «Buscá», and nothing else.
    else if (said.length) tell("silent");
  };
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
        state.value = "off";
        of().onWords(null);
        if ("said" in end) search(end.said);
        else tell(end.problem);
      },
    });
  };
  return {
    state,
    barred,
    toggle: () => (listening ? listening.finish() : start()),
    drop: () => listening?.drop(),
    closeBarred: () => void (barred.value = null),
  };
};
