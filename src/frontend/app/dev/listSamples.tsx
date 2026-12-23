// Dev gallery: the lists and their items, as Anomalías and the phone screens use them.
import type { JSX } from "preact";
import { List, ListItem, Pill, Tile, type IconName } from "@modules/ui-kit/client/ui/index";
import text from "./UiGallery.module.css";

// Anomalies: the list (the first two kinds use icons ui-kit/client/ui does not have yet,
// so the sample draws them with others).
type Tone = "urgent" | "danger" | "muted";
type Item = readonly [
  string,
  string,
  IconName,
  Tone,
  string,
  "urgent" | "error" | "outline" | "success",
  string,
];

const open: Item[] = [
  [
    "La factura de ERPA trae otro precio",
    "Adhesivo Suprabond transparente 100 ml",
    "tag",
    "urgent",
    "Precio",
    "urgent",
    "Hoy, 10:42",
  ],
  [
    "Llegó una planilla que no sabemos leer",
    "lista-precios-dic.xlsx · proveedor nuevo",
    "layers",
    "danger",
    "Planilla",
    "error",
    "Hoy, 09:15",
  ],
  [
    "El conteo no coincide",
    "Cemento de contacto Fixnova 250 cc",
    "clipboard-check",
    "urgent",
    "Conteo",
    "urgent",
    "Ayer, 18:03",
  ],
  [
    "Producto provisorio para vincular",
    "«Tarugo 8 mm con tope» · vendido 3 veces",
    "package-plus",
    "muted",
    "Provisorio",
    "outline",
    "Ayer, 11:27",
  ],
];
const done: Item[] = [
  [
    "Diferencia en el cierre de caja",
    "Efectivo · faltan $ 2.000",
    "wallet",
    "urgent",
    "",
    "success",
    "Martes, 20:11",
  ],
  [
    "Precio manual muy por debajo del sugerido",
    "Disco de corte Norton 115 x 1 mm · $ 3.000",
    "wallet",
    "urgent",
    "",
    "success",
    "Lunes, 16:20",
  ],
  [
    "El conteo no coincide",
    "Silicona acética Fixnova A300 · sobra 1",
    "clipboard-check",
    "urgent",
    "",
    "success",
    "Lunes, 10:05",
  ],
];

const End = ({ pill, tone, when }: { pill: string; tone: Item[5]; when: string }): JSX.Element => (
  <>
    {pill ? (
      <Pill tone={tone}>{pill}</Pill>
    ) : (
      <Pill tone="success" icon="circle-check">
        Revisada
      </Pill>
    )}
    <span class={text.quieter}>{when}</span>
  </>
);

const Row = ({ item, index }: { item: Item; index: number }): JSX.Element => (
  <ListItem
    lead={<Tile icon={item[2]} tone={item[3]} />}
    end={<End pill={item[4]} tone={item[5]} when={item[6]} />}
    isOpen={index === 0}
    onClick={() => undefined}
  >
    <span class={`${text.row} ${index >= open.length ? text.strike : ""}`}>{item[0]}</span>
    <span class={text.quiet}>{item[1]}</span>
  </ListItem>
);

export const ListSample = (): JSX.Element => (
  <List>
    {[...open, ...done].map((item, index) => (
      <Row key={index} item={item} index={index} />
    ))}
  </List>
);
