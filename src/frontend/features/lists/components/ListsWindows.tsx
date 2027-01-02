// CU-04 RF-LP-06 RF-LP-20: the windows of Planillas: the sheet in force uploaded again, a list older than it, and the VAT of a list answered wrong.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { countText } from "@modules/es-ar/shared/countText";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, ForeignText, Overlay, OverlayFoot, Segmented } from "@modules/ui-kit/client/ui/index";
import type { OlderSheet } from "@shared/lists/sheetPathTypes";
import type { ListsWindow } from "../createLists";
import { useLists } from "../useLists";
import { useListFile } from "./useListFile";
import styles from "./ListsWindows.module.css";

type Of<Kind extends ListsWindow["kind"]> = Extract<ListsWindow, { kind: Kind }>;

const Same = ({ shown: { list, inForce } }: { shown: Of<"same"> }): JSX.Element => {
  const { closeWindow } = useLists();
  const picker = useListFile();
  const who = inForce.by ? `que subió ${inForce.by} el ${inForce.on}` : `del ${inForce.on}`;
  return (
    <Overlay
      title="Esta planilla ya está importada"
      icon="file-check"
      foot={
        <OverlayFoot back={{ label: "Cerrar", onClick: closeWindow }}>
          <Button variant="primary" onClick={picker.open}>
            Elegir otro archivo
          </Button>
        </OverlayFoot>
      }
      onClose={closeWindow}
    >
      <p class={text.body}>
        {"Es la misma lista de "}
        <b>{list.supplier}</b>
        {` ${who}. Esos precios ya son los que se usan: no hay nada para cambiar.`}
      </p>
      {picker.input}
    </Overlay>
  );
};

const Days = ({ older: { uploaded, inForce } }: { older: OlderSheet }): JSX.Element => (
  <div class={styles.days}>
    <div>
      <span class={text.quiet}>La que subiste</span>
      <b>{uploaded.day}</b>
      <span class={text.quieter}>
        <ForeignText>{uploaded.file}</ForeignText>
      </span>
    </div>
    <div>
      <span class={text.quiet}>La que se usa</span>
      <b>{inForce.day}</b>
      {inForce.by && <span class={text.quieter}>{`La subió ${inForce.by}`}</span>}
    </div>
  </div>
);

const Older = ({ shown: { path } }: { shown: Of<"older"> }): JSX.Element | null => {
  const lists = useLists();
  if (path.step.kind !== "older") return null;
  const leave = (): void => {
    lists.discard(path);
    lists.closeWindow();
  };
  return (
    <Overlay
      title="Esta lista es más vieja"
      icon="history"
      foot={
        <OverlayFoot
          start={
            <Button variant="plain" isBusy={lists.isSending.value} onClick={() => lists.importOlder(path)}>
              Importar la vieja
            </Button>
          }
        >
          <Button variant="primary" onClick={leave}>
            Dejar la de ahora
          </Button>
        </OverlayFoot>
      }
      onClose={lists.closeWindow}
    >
      <Days older={path.step.older} />
      <p class={text.body}>{path.step.older.note}</p>
    </Overlay>
  );
};

const answers = [
  { value: "with" as const, label: "Con IVA" },
  { value: "without" as const, label: "Sin IVA" },
];

const Vat = ({ shown: { list } }: { shown: Of<"vat"> }): JSX.Element => {
  const lists = useLists();
  const now = list.vat?.label === "Con IVA" ? "with" : "without";
  const [answer, setAnswer] = useState<"with" | "without">(now);
  return (
    <Overlay
      title={`¿Los precios de ${list.supplier ?? "esta lista"} incluyen IVA?`}
      icon="badge-percent"
      foot={
        <OverlayFoot back={{ onClick: lists.closeWindow }}>
          <Button
            variant="primary"
            isBusy={lists.isSending.value}
            offWhy={answer === now ? "Es lo que dice ahora." : null}
            onClick={() => lists.changeVat(list, answer === "with")}
          >
            Cambiar
          </Button>
        </OverlayFoot>
      }
      onClose={lists.closeWindow}
    >
      <div class={styles.vat}>
        <Segmented label="¿Incluyen IVA?" options={answers} value={answer} isBlock onChange={setAnswer} />
        <p class={text.body}>
          {`Cambialo si se contestó mal: se vuelven a calcular los precios de venta de ${countText(list.productCount, "producto", { hasThousands: true })}. Queda anotado en Anomalías.`}
        </p>
      </div>
    </Overlay>
  );
};

// The one that is open.
export const ListsWindows = ({ shown }: { shown: ListsWindow; onClose: () => void }): JSX.Element => {
  if (shown.kind === "same") return <Same shown={shown} />;
  return shown.kind === "older" ? <Older shown={shown} /> : <Vat shown={shown} />;
};
