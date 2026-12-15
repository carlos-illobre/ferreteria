import type { JSX } from "preact";
import {
  Amount,
  Bars,
  Count,
  Disclosure,
  Facts,
  GroupHead,
  Help,
  Hero,
  LinkButton,
  Meter,
  Stat,
  StatPill,
  Stats,
} from "@lib/ui/index";
import text from "./UiGallery.module.css";

const noop = (): void => undefined;

// docs/ux/maqueta/desktop/orders: the summary cards (with the screen's 10 px padding) and the filters.
export const StatsSample = (): JSX.Element => (
  <Stats class={text.four}>
    <Stat icon="clock-alert" tone="error" class={text.tight} label="Atrasados">
      1
    </Stat>
    <Stat icon="truck" class={text.tight} label="En camino">
      2
    </Stat>
    <Stat icon="pen-line" class={text.tight} label="Borradores">
      1
    </Stat>
    <Stat icon="wallet" class={text.tight} label="Por recibir">
      <Amount value={812400} />
    </Stat>
  </Stats>
);

export const StatPillsSample = (): JSX.Element => (
  <div style={{ display: "flex", gap: "8px" }}>
    <StatPill label="Abiertos" count={4} isSelected onClick={noop} />
    <StatPill label="Atrasados" count={1} tone="error" onClick={noop} />
    <StatPill label="Recibidos" count={2} onClick={noop} />
  </div>
);

export const CountSample = (): JSX.Element => (
  <div style={{ display: "flex" }}>
    <Count value={11} isStrong />
  </div>
);

// docs/ux/maqueta/desktop/customers: the side card.
export const HeroSample = (): JSX.Element => (
  <Hero
    label="Te deben en total"
    help={
      <Help title="Al precio de hoy" width={340}>
        <p>Lo que deben, al precio de hoy.</p>
      </Help>
    }
    note="6 clientes, al precio de hoy"
  >
    <Amount value={827279} />
  </Hero>
);

export const MeterSample = (): JSX.Element => <Meter value={29} tone="brand" />;

export const BarsSample = (): JSX.Element => (
  <Bars
    class={text.bars96}
    items={[
      { label: "Jul", value: 52 },
      { label: "Ago", value: 61 },
      { label: "Sep", value: 48 },
      { label: "Oct", value: 74 },
      { label: "Nov", value: 66 },
      { label: "Dic", value: 30, state: "today" },
    ]}
  />
);

// docs/ux/maqueta/desktop/lists: the tools over the table and the side card.
export const GroupHeadSample = (): JSX.Element => <GroupHead class={text.flush}>Listas vigentes</GroupHead>;

const changes = [
  ['Llave ajustable 6" serie 700 Cr-V Bulit', "$ 8.990", "$ 9.420"],
  ["Adhesivo Suprabond transparente 100 ml", "$ 6.980", "$ 7.400"],
  ['Pinza universal 8" mango bimaterial', "$ 12.400", "$ 13.150"],
  ["Destornillador Phillips PH2 x 150 mm", "$ 3.210", "$ 3.380"],
];

export const DisclosureSample = (): JSX.Element => (
  <div class={text.inCard}>
    <Disclosure summary="Los que más subieron" value="4 de 684 que subieron" isInCard isOpen>
      <div class={text.changes}>
        {changes.map(([name, before, now]) => (
          <div key={name} class={text.line}>
            <span>{name}</span>
            <span class={text.num}>
              <span class={`${text.strike} ${text.quieter}`}>{before}</span>{" "}
              <span class={text.up}>{now}</span>
            </span>
          </div>
        ))}
      </div>
    </Disclosure>
  </div>
);

// docs/ux/maqueta/desktop/anomalies: «Origen», open.
const origin = [
  ["Cuándo", "Ayer, 11:27"],
  ["Quién", "Usuario de prueba"],
  ["Dónde", <LinkButton onClick={noop}>Abrir la operación</LinkButton>],
] as const;

export const FactsSample = (): JSX.Element => <Facts rows={origin} />;

export const OriginSample = (): JSX.Element => (
  <div class={text.inCard}>
    <Disclosure summary="Origen" value="Ayer, 11:27 · Usuario de prueba" isInCard isOpen>
      <Facts rows={origin} />
    </Disclosure>
  </div>
);
