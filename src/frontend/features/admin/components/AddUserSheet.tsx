// CU-01 RF-US-01 RF-US-34
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Field, Overlay } from "@modules/ui-kit/client/ui/index";
import { useAdmin } from "../useAdmin";
import { AddressField } from "./AddressField";

// The phone has no room for the field beside the list: «Agregar» asks for the address in a sheet.
export const AddUserSheet = ({ onClose }: { onClose: () => void }): JSX.Element => {
  const admin = useAdmin();
  const [email, setEmail] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);
  const add = (): void => {
    if (!admin.addUser(email)) return setIsInvalid(true);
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
        <AddressField id="admin-email" value={email} isInvalid={isInvalid} onInput={setEmail} onEnter={add} />
      </Field>
    </Overlay>
  );
};
