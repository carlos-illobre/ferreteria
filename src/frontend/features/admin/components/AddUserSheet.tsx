// CU-01 RF-US-01
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Field, Input, Overlay } from "@modules/ui-kit/client/ui/index";
import { useAdmin } from "../useAdmin";
import { textLimits } from "@shared/bounds/textLimits";

// The phone has no room for the field beside the list: «Agregar» asks for the address in a sheet.
export const AddUserSheet = ({ onClose }: { onClose: () => void }): JSX.Element => {
  const admin = useAdmin();
  const [email, setEmail] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);
  const add = (): void => {
    if (!admin.addUser(email.trim())) return setIsInvalid(true);
    onClose();
  };
  const foot = (
    <>
      <Button variant="plain" onClick={onClose}>
        Cancelar
      </Button>
      <Button data-shortcut="window.main" variant="soft" onClick={add}>
        Autorizar
      </Button>
    </>
  );
  return (
    <Overlay title="Autorizar un correo" foot={foot} onClose={onClose}>
      <Field label="Correo de Google" for="admin-email">
        <Input
          id="admin-email"
          value={email}
          placeholder="correo@gmail.com"
          maxLength={textLimits.email}
          isInvalid={isInvalid}
          onInput={setEmail}
          onEnter={add}
        />
      </Field>
    </Overlay>
  );
};
