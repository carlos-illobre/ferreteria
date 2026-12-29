// RF-SC-12 RF-SC-25 RF-SC-33 RF-SC-36 (CU-25): what is kept on this device and has not reached the server: each sale, so nobody loads it
// again, what happens when the computer is turned off, and what nobody can read.
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { keptHere, type KeptHere, type KeptSale } from "@domain/Offline/keptHere";
import { keptListTexts } from "@domain/Offline/keptListTexts";
import { serverContact } from "@domain/Offline/serverContact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Drawer, List, ListItem, Notice, Stack, Tile } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { keptListOpen } from "./keptListOpen";
import { KeptLost } from "./KeptLost";

const close = (): void => void (keptListOpen.value = false);

const Row = ({ sale }: { sale: KeptSale }): JSX.Element => (
  <ListItem lead={<Tile icon="shopping-cart" />} end={formatMoney(sale.total)}>
    <div class={text.row}>{keptListTexts.name(sale)}</div>
    <div class={text.quiet}>{keptListTexts.detail(sale)}</div>
  </ListItem>
);

const Sales = ({ sales }: KeptHere): JSX.Element => (
  <>
    <Notice tone="info" icon="info">
      {serverContact.isCut.value
        ? "Salen solas cuando vuelva internet. No las cargues de nuevo."
        : "Todavía no se mandaron. Se vuelve a probar solo. No las cargues de nuevo."}
    </Notice>
    <List>
      {sales.map((sale) => (
        <Row key={sale.id} sale={sale} />
      ))}
    </List>
    <Notice icon="laptop">
      <b>¿Vas a apagar la compu?</b> No se pierden: salen cuando vuelvas a entrar acá.
      {serverContact.isCut.value && " Para mandarlas ahora, compartí un minuto los datos del celular."}
    </Notice>
  </>
);

const Open = (): JSX.Element => {
  const kept = keptHere.now.value;
  const isEmpty = kept.sales.length + kept.unreadable.length + kept.closedAccount.length === 0;
  // Another tab may have kept or sent something.
  useEffect(() => void keptHere.refresh(), []);
  useEffect(() => {
    if (isEmpty) close();
  }, [isEmpty]);
  return (
    <Drawer
      title="Guardadas en esta compu"
      subtitle={keptListTexts.subtitle(kept)}
      back="Volver"
      onClose={close}
    >
      <Stack gap="s4">
        {kept.unreadable.length > 0 && <KeptLost places={kept.unreadable} why="unreadable" />}
        {kept.closedAccount.length > 0 && <KeptLost places={kept.closedAccount} why="closedAccount" />}
        {kept.sales.length > 0 && <Sales {...kept} />}
      </Stack>
    </Drawer>
  );
};

export const KeptList = (): JSX.Element | null => (keptListOpen.value ? <Open /> : null);
