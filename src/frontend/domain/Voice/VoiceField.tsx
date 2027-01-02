// CU-06 RF-VE-01 RF-VE-19 ADR-0066: the box of a product finder, typed or spoken. The microphone comes in a file of its own, once the
// screen is up; its room is there from the start.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { SearchField } from "@modules/ui-kit/client/ui/index";
import type { SearchFieldProps } from "@modules/ui-kit/client/ui/SearchField/SearchField";
import type { VoiceSearchOf } from "./createVoiceSearch";
import styles from "./VoiceField.module.css";

export interface VoiceFieldProps extends SearchFieldProps, Pick<VoiceSearchOf, "finds"> {}

// Not in the sample phone of the computer's Ingreso, which is a frame.
const canListen = "webkitSpeechRecognition" in self && self === top;

const Voice = (props: VoiceSearchOf): JSX.Element => {
  const [Button, setButton] = useState<ComponentType<VoiceSearchOf> | null>(null);
  useEffect(() => {
    // Without it there is no microphone, and typing goes on.
    import("./VoiceButton").then((file) => setButton(() => file.VoiceButton)).catch(() => undefined);
  }, []);
  return <span class={styles.slot}>{Button && <Button {...props} />}</span>;
};

export const VoiceField = ({ finds, ...field }: VoiceFieldProps): JSX.Element => {
  // What is being said, in place of what the box has.
  const [words, onWords] = useState<string | null>(null);
  return (
    <SearchField
      {...field}
      value={words ?? field.value}
      placeholder={words === null ? field.placeholder : "Te escucho…"}
      inputProps={{ label: field.placeholder, ...field.inputProps }}
      end={canListen && <Voice finds={finds} onWords={onWords} onSearch={field.onInput} />}
    />
  );
};
