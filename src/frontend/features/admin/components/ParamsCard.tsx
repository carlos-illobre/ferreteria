// CU-02 RF-CF-02 RF-CF-03 RF-CF-04
import type { JSX } from "preact";
import { DiscardButton } from "@domain/DiscardButton/DiscardButton";
import { countText } from "@modules/es-ar/shared/countText";
import { Button, Card, Help, MoreBelow, Segmented } from "@modules/ui-kit/client/ui/index";
import { paramGroupsHere } from "../shownParamGroups";
import { useAdmin } from "../useAdmin";
import { ParamGroupBody } from "./ParamGroupBody";
import { PUBLIC_GROUP, PublicDataBlock } from "./PublicDataBlock";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ParamsCard.module.css";

const ParamsHelp = (): JSX.Element => (
  <Help title="Los parámetros" width={360}>
    <p>
      Acá están <b>todos los números</b> con los que trabaja la aplicación. Ninguno está fijo: si cambia la
      forma de trabajar, se cambia acá.
    </p>
    <p>
      Al lado de cada campo se ve su <b>valor inicial</b>, por si querés volver atrás.
    </p>
    <p>
      Lo que cambiás queda resaltado hasta que tocás <b>Guardar cambios</b>.
    </p>
  </Help>
);

// How many changes wait, and the two ways out: discard them or save them for everyone.
export const ParamsFoot = (): JSX.Element => {
  const admin = useAdmin();
  const count = admin.pendingCount.value;
  const canSave = count > 0 && !admin.hasInvalid.value;
  return (
    <div class={styles.foot}>
      <span class={`${text.quiet} ${text.grow}`}>
        {count
          ? countText(count, "cambio sin guardar", { many: "cambios sin guardar" })
          : admin.idleNote.value}
      </span>
      <DiscardButton
        variant="plain"
        isDisabled={!count}
        data-shortcut="admin.discard"
        hasChanges={count > 0}
        onDiscard={admin.discard}
      >
        Descartar
      </DiscardButton>
      <Button
        variant="primary"
        isDisabled={!canSave}
        isBusy={admin.isSaving.value}
        data-shortcut="admin.save"
        onClick={admin.save}
      >
        Guardar cambios
      </Button>
    </div>
  );
};

// The group in sight: one of the parameters, or «Datos públicos» when the server sends them.
const GroupBody = ({ id, hasPublic }: { id: string; hasPublic: boolean }): JSX.Element | null => {
  if (hasPublic && id === PUBLIC_GROUP.id) return <PublicDataBlock />;
  const group = paramGroupsHere.find((one) => one.id === id) ?? paramGroupsHere[0];
  return group ? <ParamGroupBody key={group.id} group={group} /> : null;
};

// The parameters by module, one module at a time.
export const ParamsCard = (): JSX.Element => {
  const admin = useAdmin();
  const groups = admin.hasPublic ? [...paramGroupsHere, PUBLIC_GROUP] : paramGroupsHere;
  const options = groups.map(({ id, name }) => ({ value: id, label: name }));
  return (
    <Card title="Parámetros" help={<ParamsHelp />} isPop class={styles.params}>
      <div class={styles.modsBox} style={{ "--mods-half": String(Math.ceil(options.length / 2)) }}>
        <Segmented
          options={options}
          value={admin.group.value}
          label="Grupos de parámetros"
          class={styles.mods}
          onChange={(id) => (admin.group.value = id)}
        />
      </div>
      <div class={styles.body}>
        <GroupBody id={admin.group.value} hasPublic={admin.hasPublic} />
      </div>
      <MoreBelow />
      <ParamsFoot />
    </Card>
  );
};
