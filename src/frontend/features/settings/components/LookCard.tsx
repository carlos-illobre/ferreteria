import type { JSX } from "preact";
import { palettes } from "@lib/theme/palettes";
import { theme } from "@lib/theme/theme";
import { Card, Help, PalettePicker, Setting, showToast, Switch, Tile, useViewport } from "@lib/ui/index";
import styles from "./LookCard.module.css";
import text from "./settingsText.module.css";

// RF-CF-01: animations off save battery; the toast offers to undo the change.
const setMotion = (isOn: boolean): void => {
  theme.setMotion(isOn);
  showToast({
    text: isOn ? "Animaciones activadas" : "Animaciones apagadas",
    icon: "sparkles",
    onUndo: () => theme.setMotion(!isOn),
  });
};

// The phone is minimal: no icons, no help, no demo, and the state as the detail.
const motionTexts = {
  desktop: {
    detail: () => "Movimientos al abrir pantallas y tocar botones. Apagarlas ahorra batería.",
    state: (isOn: boolean) => (isOn ? "Así se mueve" : "Quietas: ahorran batería"),
  },
  phone: {
    detail: (isOn: boolean) => (isOn ? "Activadas" : "Apagadas · ahorra batería"),
    state: () => "",
  },
};

const Demo = ({ state }: { state: string }): JSX.Element => (
  <div class={styles.demo} aria-hidden="true">
    <Tile icon="package" class={styles.float} />
    <Tile icon="shopping-cart" tone="action" class={styles.float} />
    <Tile icon="tag" tone="muted" class={styles.float} />
    <Tile icon="wallet" class={styles.float} />
    <span class={text.quiet}>{state}</span>
  </div>
);

const MotionBox = ({ isPhone }: { isPhone: boolean }): JSX.Element => {
  const isOn = theme.isMotionOn.value;
  const texts = motionTexts[isPhone ? "phone" : "desktop"];
  return (
    <div class={styles.box}>
      <Setting
        name="Animaciones"
        icon={isPhone ? undefined : "sparkles"}
        detail={texts.detail(isOn)}
        control={<Switch isOn={isOn} label="Animaciones" onChange={setMotion} />}
      />
      {!isPhone && <Demo state={texts.state(isOn)} />}
    </div>
  );
};

const ColorsBox = ({ isPhone }: { isPhone: boolean }): JSX.Element => {
  const name = palettes.find(({ id }) => id === theme.palette.value)?.name ?? "";
  const help = (
    <Help title="Colores">Elegí la combinación de colores que más te guste. Cambia en el acto.</Help>
  );
  return (
    <div class={styles.box}>
      <Setting name={<>Colores {help}</>} icon={isPhone ? undefined : "layers"} detail={`Puesta: ${name}`} />
      <div class={styles.colors}>
        <PalettePicker />
      </div>
    </div>
  );
};

const help = (
  <Help title="Cómo se ve" width={320}>
    Se guarda para tu usuario: la encontrás igual en la computadora y en el celular. El modo claro u oscuro se
    cambia con el sol y la luna de arriba.
  </Help>
);

// «Cómo se ve»: animations and palette, each in its own box so they read as two choices.
export const LookCard = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  return (
    <Card {...(isPhone ? {} : { title: "Cómo se ve", help })}>
      <MotionBox isPhone={isPhone} />
      <ColorsBox isPhone={isPhone} />
    </Card>
  );
};
