// RF-RS-04 RF-RS-19 RF-RS-62: what has to be solved before approving, each with its way out.
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, type IconName, Notice } from "@modules/ui-kit/client/ui/index";
import { recalculate } from "../api";
import type { OpenReceipt } from "../createReceipt";
import { receiptStops, type StopKind } from "../receiptStops";

const icons: Readonly<Record<StopKind, IconName>> = {
  ...{ data: "list-checks", outdated: "refresh-cw", amounts: "calculator" },
  ...{ problem: "triangle-alert", net: "triangle-alert" },
};

export const ReceiptStopNotices = ({ open }: { open: OpenReceipt }): JSX.Element => {
  const navigate = useNavigate();
  const receipt = open.receipt.value;
  const again = (): void =>
    void open.act(recalculate, {
      ...{ failed: "No se pudo calcular de nuevo", saved: "Se calculó de nuevo" },
    });
  const ways: Partial<Record<StopKind, { text: string; go: () => void }>> = {
    data: { text: "Ver qué falta", go: () => navigate(`/pay-missing?month=${receipt.month}`) },
    outdated: { text: "Calcular de nuevo", go: again },
  };
  return (
    <>
      {receiptStops(receipt).map(({ kind, text }) => {
        const way = ways[kind];
        const action = way && (
          <Button size="sm" onClick={way.go}>
            {way.text}
          </Button>
        );
        return (
          <Notice key={text} isInline tone="urgent" icon={icons[kind]} action={action}>
            {text}
          </Notice>
        );
      })}
      {receipt.hasHighDeductions && (
        <Notice isInline icon="info">
          Los descuentos que no son de ley pasan el 20 % de lo que cobra.
        </Notice>
      )}
    </>
  );
};
