// P-21 RF-AU-13: «Revisar el registro» among the header's buttons, with a «?» on what it does.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { HeadActions } from "@modules/ui-kit/client/ui/index";
import { ChainCheckDialog } from "./ChainCheckDialog";

export const AuditHeadActions = (): JSX.Element => {
  const [isChecking, setIsChecking] = useState(false);
  return (
    <>
      <HeadActions
        actions={[
          {
            label: "Revisar el registro",
            icon: "shield-check",
            help: "Revisa que nadie haya cambiado ni borrado ninguna entrada por fuera de la aplicación. Se revisa también solo, cada algunos días.",
            onClick: () => setIsChecking(true),
          },
        ]}
      />
      {isChecking && <ChainCheckDialog onClose={() => setIsChecking(false)} />}
    </>
  );
};
