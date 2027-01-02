// CU-06 RF-VE-21 ADR-0066: the microphone at the right end of a product finder. In a file of its own, out of the first load (VoiceField).
import type { JSX, RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon, useViewport } from "@modules/ui-kit/client/ui/index";
import { saidOff } from "@modules/ui-kit/client/ui/Button/saidOff";
import { enterSpoken, guardEnter, showEnd, toBoxFrom, watchBox } from "./boxWhileVoice";
import { createVoiceSearch, type VoiceSearch, type VoiceSearchOf } from "./createVoiceSearch";
import { onLeftAlone } from "./leftAlone";
import { VoiceBarred } from "./VoiceBarred";
import styles from "./VoiceButton.module.css";

type Button = RefObject<HTMLButtonElement | null>;

const boxOf = (button: Element): HTMLInputElement =>
  button.closest("[data-field]")?.querySelector("input") as HTMLInputElement;

// Chrome's dictation needs the network.
const useOffline = (): boolean => {
  const [isOffline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const follow = (): void => setOffline(!navigator.onLine);
    const watching = new AbortController();
    for (const change of ["online", "offline"]) addEventListener(change, follow, { signal: watching.signal });
    // It may have changed since it was drawn.
    follow();
    return () => watching.abort();
  }, []);
  return isOffline;
};

// It listens only while its button is in sight, and what the box is used for meanwhile comes first.
const useWatched = (button: Button, { state, finish, drop }: VoiceSearch): void => {
  const isOn = state.value !== "off";
  useEffect(() => {
    const own = button.current;
    if (!isOn || !own) return undefined;
    const stops = [onLeftAlone(own, drop), watchBox(boxOf(own), { finish, drop })];
    return () => stops.forEach((stop) => stop());
  }, [isOn]);
  useEffect(() => drop, []);
};

// said: what was searched last, for a screen reader.
const useVoice = (button: Button, of: VoiceSearchOf): { voice: VoiceSearch; said: string } => {
  const latest = useRef(of);
  latest.current = of;
  const [said, setSaid] = useState("");
  const { isPhone } = useViewport();
  const onSearch = (query: string): void => {
    latest.current.onSearch(query);
    setSaid(`Busqué «${query}»`);
    // The phone's keyboard would cover what it found.
    if (button.current && !isPhone.peek()) enterSpoken(boxOf(button.current));
  };
  const onWords = (words: string | null): void => {
    latest.current.onWords(words);
    if (words && button.current) showEnd(boxOf(button.current));
  };
  const onOver = (): void => void (button.current && guardEnter(boxOf(button.current)));
  const [voice] = useState(() => createVoiceSearch(() => ({ ...latest.current, onWords, onSearch, onOver })));
  useWatched(button, voice);
  return { voice, said };
};

const offWhy = "Sin internet no se puede buscar por voz. Escribí lo que buscás.";

// What is being said when the network goes can still be ended.
const useDoes = ({ state, toggle }: VoiceSearch, name: string) => {
  const isPhone = useViewport().isPhone.value;
  const isOffline = useOffline();
  if (isOffline && state.value === "off") return saidOff(offWhy);
  return { onClick: toggle, "data-tip": isPhone ? undefined : name };
};

// Open, or about to be.
const isHearing = ({ state }: VoiceSearch): boolean => /asking|listening/.test(state.value);

const Microphone = ({ voice, button }: { voice: VoiceSearch; button: Button }): JSX.Element => {
  const state = voice.state.value;
  const name = isHearing(voice) ? "Dejar de escuchar" : "Buscar por voz";
  return (
    <button
      ref={button}
      type="button"
      class={`${styles.voice} ${styles[state]}`}
      aria-label={name}
      data-shortcut="app.voice"
      data-listening={/listening|searching/.test(state) || undefined}
      onKeyDown={(event) => toBoxFrom(event, boxOf(event.currentTarget), voice.drop)}
      {...useDoes(voice, name)}
    >
      <Icon name="mic" />
    </button>
  );
};

export const VoiceButton = (of: VoiceSearchOf): JSX.Element => {
  const button: Button = useRef(null);
  const { voice, said } = useVoice(button, of);
  const { state, barred, toggle, closeBarred } = voice;
  return (
    <>
      <Microphone voice={voice} button={button} />
      <span class={styles.said} role="status">
        {state.value === "listening" ? "Te escucho" : said}
      </span>
      {barred.value && <VoiceBarred why={barred.value} onRetry={toggle} onClose={closeBarred} />}
    </>
  );
};
