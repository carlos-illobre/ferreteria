// RF-CF-34: «Volver a los valores recomendados»: what would change, one by one, before filling the form; nothing is saved until
// «Guardar cambios».
import type { JSX } from "preact";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { recommendedChanges } from "../recommended";
import { useBackup } from "../useBackup";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./RecommendedDialog.module.css";

const Changes = (): JSX.Element => (
  <ul class={styles.list}>
    {recommendedChanges(useBackup()).map(({ setting, name, from, to }) => (
      <li key={setting.id} class={styles.change}>
        <span>{name}</span>
        <b>{`De ${from} a ${to}`}</b>
      </li>
    ))}
  </ul>
);

export const RecommendedDialog = (): JSX.Element => {
  const store = useBackup();
  const close = (): void => {
    store.isAskingRecommended.value = false;
  };
  const foot = (
    <OverlayFoot back={{ onClick: close }}>
      <Button data-shortcut="window.main" data-shortcut-ask variant="primary" onClick={store.toRecommended}>
        Usar estos valores
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title="Volver a los valores recomendados"
      icon="rotate-ccw"
      isIconDesktopOnly
      foot={foot}
      width={520}
      onClose={close}
    >
      <Changes />
      <p class={text.quiet}>
        Después tocá «Guardar cambios», o «Descartar» para dejar todo como está. Los Google Drive conectados
        no se tocan.
      </p>
    </Overlay>
  );
};
