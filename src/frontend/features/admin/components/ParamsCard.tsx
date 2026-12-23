// CU-02 RF-CF-02 RF-CF-03 RF-CF-04
import type { JSX } from "preact";
import { countText } from "@lib/format/countText";
import { Button, Card, Help, Segmented } from "@lib/ui/index";
import { paramGroups } from "@shared/admin/paramGroups";
import type { PublicData } from "../publicDataApi";
import { useAdmin } from "../useAdmin";
import { ParamGroupBody } from "./ParamGroupBody";
import { PUBLIC_GROUP, PublicDataBlock, usePublicData } from "./PublicDataBlock";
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
  const count = admin.pendingCount.value;
  const canSave = count > 0 && !admin.hasInvalid.value;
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

// The group in sight: one of the parameters, or «Datos públicos» once the server sends them.
const GroupBody = ({
  id,
  publicData,
}: {
  id: string;
  publicData: PublicData | null | undefined;
}): JSX.Element | null => {
  if (publicData && id === PUBLIC_GROUP.id) return <PublicDataBlock data={publicData} />;
  const group = paramGroups.find((one) => one.id === id) ?? paramGroups[0];
  return group ? <ParamGroupBody key={group.id} group={group} /> : null;
};

// The parameters by module, one module at a time.
export const ParamsCard = (): JSX.Element => {
  const admin = useAdmin();
  const publicData = usePublicData();
  const groups = publicData ? [...paramGroups, PUBLIC_GROUP] : paramGroups;
  const options = groups.map(({ id, name }) => ({ value: id, label: name }));
  return (
    <Card title="Parámetros" help={<ParamsHelp />} isPop class={styles.params}>
      <Segmented
        options={options}
        value={admin.group.value}
        label="Grupos de parámetros"
        class={styles.mods}
        onChange={(id) => (admin.group.value = id)}
      />
      <div class={styles.body}>
        <GroupBody id={admin.group.value} publicData={publicData} />
      </div>
      <ParamsFoot />
    </Card>
  );
};
