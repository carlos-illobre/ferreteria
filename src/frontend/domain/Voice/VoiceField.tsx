// CU-06 RF-VE-01 RF-VE-21 ADR-0066: the box of a product finder, typed or spoken. The microphone comes in a file of its own, once the
// screen is up; its room is there from the start.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { SearchField } from "@modules/ui-kit/client/ui/index";
import type { SearchFieldProps } from "@modules/ui-kit/client/ui/SearchField/SearchField";
import type { VoiceSearchOf } from "./createVoiceSearch";
import styles from "./VoiceField.module.css";

export interface VoiceFieldProps extends SearchFieldProps, Pick<VoiceSearchOf, "finds"> {}

// TypeScript does not bring it: Chrome's, for what its page may use.
const policy = (document as { featurePolicy?: { allowsFeature: (name: string) => boolean } }).featurePolicy;
// Not in the sample phone of the computer's Ingreso, which is a frame; nor where the site's own headers forbid it (a server whose web server
// forces its own, ADR-0066 §5): Chrome would say it is blocked, and nothing the person does there would help.
const canListen =
  "webkitSpeechRecognition" in self && self === top && policy?.allowsFeature("microphone") !== false;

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
