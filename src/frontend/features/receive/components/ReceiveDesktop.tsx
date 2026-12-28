// CU-13 CU-18 RF-CO-02 RF-GE-07 RF-GE-09 RF-US-22
import type { JSX } from "preact";
import { Columns, HeadActions, type HeadAction } from "@modules/ui-kit/client/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { canDo } from "@domain/Access/canDo";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { ReceiptUpload } from "@domain/ReceiptUpload/ReceiptUpload";
import { useReceive } from "../useReceive";
import { CameraCard } from "./CameraCard";
import { PhotoCard } from "./PhotoCard";
import { ReadCard } from "./ReadCard";
import { ReceiveSteps } from "./ReceiveSteps";
import styles from "./ReceiveDesktop.module.css";

// «Ver el pedido» in the header: the open order the delivery note is checked against (with «Pedidos»).
const OrderButton = (): JSX.Element | null => {
  const order = useReceive().order.value;
  const navigate = useNavigate();
  if (!canDo("orders.manage")) return null;
  const open: HeadAction = {
    label: "Ver el pedido",
    icon: "clipboard-list",
    isMain: true,
    onClick: () => navigate(order ? `/order/${order.id}` : "/orders"),
  };
  return <HeadActions actions={[open]} />;
};

// Step 1: the photo with the linked phone; or with the computer's own camera, or a file (Constitución
// 2.1.3: the computer uses its camera or the phone's). ReceiptUpload reads it the same way.
const Shoot = (): JSX.Element => {
  const receive = useReceive();
  return (
    <div class={styles.shoot}>
      <CameraCard />
      <ReceiptUpload
        title="También con la computadora"
        hint="Con su cámara, o una foto ya guardada: se lee igual"
        readingText="Leyendo el remito…"
        fileShortcut="receive.upload"
        onManual={receive.manual}
        // The camera above already says the 80 % (RF-GE-08): said once.
        spend={aiSpend.value === "near" ? "ok" : aiSpend.value}
        onRead={async (file) => {
          await receive.read(file);
        }}
      />
    </div>
  );
};

// The photo and, beside it, what was read or is typed from it (RF-GE-10); loaded by hand without one, only the
// check.
const Body = (): JSX.Element => {
  const receive = useReceive();
  if (receive.step.value === "photo") return <Shoot />;
  if (receive.isManual.value && !receive.photo.value) return <ReadCard />;
  return (
    <Columns side={<PhotoCard />} sideWidth="330px" gap="s5" isSideFirst>
      <ReadCard />
    </Columns>
  );
};

// The steps on top, and the step's body.
export const ReceiveDesktop = (): JSX.Element => (
  <div class={styles.rc}>
    <OrderButton />
    <ReceiveSteps />
    <Body />
  </div>
);
