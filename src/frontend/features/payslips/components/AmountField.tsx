// RF-RS-47: a field with amounts. With the eye closed, what it already said is covered and cannot be changed; its own eye, the header's,
// shows it.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { privacy } from "@lib/privacy/privacy";
import { Button } from "@modules/ui-kit/client/ui/index";
import { TextField, type TextFieldProps } from "./TextField";

export const AmountField = ({ rows, ...props }: TextFieldProps): JSX.Element => {
  // What is typed in an empty one is seen while it is typed.
  const [wasEmpty] = useState(props.value === "");
  if (wasEmpty || !privacy.isPrivate.value) return <TextField {...props} {...(rows ? { rows } : {})} />;
  const eye = (
    <Button
      {...{ variant: "plain", size: "sm", isIcon: true, icon: "eye-off" }}
      {...{ label: "Mostrar los importes", tip: "Mostrar los importes", onClick: privacy.toggle }}
    />
  );
  return <TextField {...props} value="****" isReadOnly suffix={eye} />;
};
