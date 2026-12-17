// CU-02 RF-CF-02 RF-CF-03 RF-CF-04
import type { JSX } from "preact";
import { countText } from "@lib/format/countText";
import { Button, Card, Help, Segmented } from "@lib/ui/index";
import { paramGroups } from "@shared/admin/paramGroups";
import { useAdmin } from "../useAdmin";
import { ParamGroupBody } from "./ParamGroupBody";
import text from "@lib/theme/text.module.css";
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
  const count = admin.changed.value.length;
  const canSave = count > 0 && !admin.invalid.value.length;
  return (
    <div class={styles.foot}>
      <span class={`${text.quiet} ${text.grow}`}>
        {count
          ? countText(count, "cambio sin guardar", { many: "cambios sin guardar" })
          : admin.idleNote.value}
      </span>
      <Button variant="plain" isDisabled={!count} onClick={admin.discard}>
        Descartar
      </Button>
      <Button variant="primary" isDisabled={!canSave} isBusy={admin.isSaving.value} onClick={admin.save}>
        Guardar cambios
      </Button>
    </div>
  );
};

// The parameters by module, one module at a time.
export const ParamsCard = (): JSX.Element => {
  const admin = useAdmin();
  const group = paramGroups.find(({ id }) => id === admin.group.value) ?? paramGroups[0];
  const options = paramGroups.map(({ id, name }) => ({ value: id, label: name }));
  return (
    <Card title="Parámetros" help={<ParamsHelp />} isPop class={styles.params}>
      <Segmented
        options={options}
        value={admin.group.value}
        label="Grupos de parámetros"
        class={styles.mods}
        onChange={(id) => (admin.group.value = id)}
      />
      <div class={styles.body}>{group && <ParamGroupBody key={group.id} group={group} />}</div>
      <ParamsFoot />
    </Card>
  );
};
