// RF-SC-23 RF-SC-36 (CU-25): «Salir» with sales that wait on this device, or that nobody can read. Staying is the main action.
import type { JSX } from "preact";
import { serverContact } from "@domain/Offline/serverContact";
import { unreadableTexts } from "@domain/Offline/unreadableTexts";
import { countText } from "@modules/es-ar/shared/countText";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { answerOfflineLeave, leavingOffline } from "../leavingOffline";
import { keptListOpen } from "./keptListOpen";

const stay = (): void => answerOfflineLeave(false);
const see = (): void => {
  stay();
  keptListOpen.value = true;
};

const Foot = ({ label, onStay }: { label: string; onStay: () => void }): JSX.Element => (
  <OverlayFoot>
    <Button variant="plain" onClick={() => answerOfflineLeave(true)}>
      Salir
    </Button>
    <Button variant="primary" data-cancel onClick={onStay}>
      {label}
    </Button>
  </OverlayFoot>
);

const Waiting = ({ sales, unreadable }: { sales: number; unreadable: number }): JSX.Element => (
  <Overlay
    title={`Hay ${countText(sales, "venta")} sin mandar`}
    icon="wifi-off"
    foot={<Foot label="Quedarme" onStay={stay} />}
    onClose={stay}
  >
    <p class={text.body}>
      {sales === 1 ? "Queda guardada en esta compu y sale" : "Quedan guardadas en esta compu y salen"} cuando{" "}
      <b>vuelvas a entrar acá</b> con tu cuenta.
    </p>
    {unreadable > 0 && <p class={text.body}>{unreadableTexts(unreadable).besides}</p>}
    {serverContact.isCut.value && (
      <p class={text.quiet}>
        Si salís ahora, nadie va a poder vender en esta compu hasta que vuelva internet.
      </p>
    )}
  </Overlay>
);

const Unreadable = ({ count }: { count: number }): JSX.Element => {
  const texts = unreadableTexts(count);
  return (
    <Overlay
      title={texts.title}
      icon="circle-alert"
      foot={<Foot label="Ver qué hacer" onStay={see} />}
      onClose={stay}
    >
      <p class={text.body}>
        {texts.lost[0]} <b>{texts.lost[1]}</b>. {texts.ifKnownShort}
      </p>
      <p class={text.quiet}>El resto ya se guardó.</p>
    </Overlay>
  );
};

export const OfflineLeave = (): JSX.Element | null => {
  const left = leavingOffline.value;
  if (!left) return null;
  return left.sales > 0 ? <Waiting {...left} /> : <Unreadable count={left.unreadable} />;
};
