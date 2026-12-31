// CU-02
// «Cómo se ve»: animations, large text and palette, each in its own box so they read as two choices.
// The phone has the same, without the «?» help (lineamientos).
import type { JSX } from "preact";
import { palettes } from "@modules/ui-kit/client/theme/palettes";
import { theme } from "@modules/ui-kit/client/theme/theme";
import {
  Card,
  Help,
  PalettePicker,
  Setting,
  showToast,
  Switch,
  Tile,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import styles from "./LookCard.module.css";
import text from "@modules/ui-kit/client/theme/text.module.css";

// RF-CF-01: animations off save battery. No Deshacer: the same switch turns them back (RNF-08).
const setMotion = (isOn: boolean): void => {
  theme.setMotion(isOn);
  showToast({ text: isOn ? "Animaciones activadas" : "Animaciones apagadas", icon: "sparkles" });
};

const motionDetail = "Movimientos al abrir pantallas y tocar botones. Apagarlas ahorra batería.";
const motionState = (isOn: boolean): string => (isOn ? "Así se mueve" : "Quietas: ahorran batería");

const Demo = ({ state }: { state: string }): JSX.Element => (
  <div class={styles.demo} aria-hidden="true">
    <Tile icon="package" class={styles.float} />
    <Tile icon="shopping-cart" tone="action" class={styles.float} />
    <Tile icon="tag" tone="muted" class={styles.float} />
    <Tile icon="wallet" class={styles.float} />
    <span class={text.quiet}>{state}</span>
  </div>
);

const MotionBox = (): JSX.Element => {
  const isOn = theme.isMotionOn.value;
  return (
    <div class={styles.box}>
      <Setting
        name="Animaciones"
        icon="sparkles"
        detail={motionDetail}
        control={<Switch isOn={isOn} label="Animaciones" onChange={setMotion} />}
      />
      <Demo state={motionState(isOn)} />
    </div>
  );
};

// RF-CF-28: applied at once; the switch itself says it, and turns it back.
const TextBox = (): JSX.Element => (
  <div class={styles.box}>
    <Setting
      name="Letra grande"
      icon="eye"
      detail="Agranda los textos y los botones, y acomoda las pantallas para que todo entre. Solo en la computadora."
      control={<Switch isOn={theme.isLargeText.value} label="Letra grande" onChange={theme.setLargeText} />}
    />
  </div>
);

const ColorsBox = ({ isPhone }: { isPhone: boolean }): JSX.Element => {
  const name = palettes.find(({ id }) => id === theme.palette.value)?.name ?? "";
  const help = (
    <Help title="Colores">Elegí la combinación de colores que más te guste. Cambia en el acto.</Help>
  );
  return (
    <div class={styles.box}>
      <Setting name={isPhone ? "Colores" : <>Colores {help}</>} icon="layers" detail={`Puesta: ${name}`} />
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

export const LookCard = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  return (
    <Card title="Cómo se ve" {...(isPhone ? {} : { help })}>
      <MotionBox />
      {!isPhone && <TextBox />}
      <ColorsBox isPhone={isPhone} />
    </Card>
  );
};
