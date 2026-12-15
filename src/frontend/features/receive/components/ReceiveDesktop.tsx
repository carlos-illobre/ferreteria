// CU-13 RF-CO-02
import type { JSX } from "preact";
import { Button, Columns, Fill } from "@lib/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { ReceiptUpload } from "@domain/ReceiptUpload/ReceiptUpload";
import { useReceive } from "../useReceive";
import { CameraCard } from "./CameraCard";
import { PhotoCard } from "./PhotoCard";
import { ReadCard } from "./ReadCard";
import { ReceiveSteps } from "./ReceiveSteps";
import styles from "./ReceiveDesktop.module.css";

// «Ver el pedido» in the header: the open order the delivery note is checked against.
const OrderButton = (): JSX.Element => {
  const order = useReceive().order.value;
  const navigate = useNavigate();
  return (
    <Fill name="head-actions">
      <Button
        variant="soft"
        icon="clipboard-list"
        onClick={() => navigate(order ? `/order/${order.id}` : "/orders")}
      >
        Ver el pedido
      </Button>
    </Fill>
  );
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
        hint="Con su cámara, o un archivo (foto o PDF): se lee igual"
        keptNote="queda guardado con la recepción"
        readingText="Leyendo el remito…"
        onRead={async () => {
          await receive.read();
        }}
      />
    </div>
  );
};

// The steps on top; the photo and, beside it, what was read (docs/ux/maqueta/desktop/receive).
export const ReceiveDesktop = (): JSX.Element => {
  const isPhoto = useReceive().step.value === "photo";
  return (
    <div class={styles.rc}>
      <OrderButton />
      <ReceiveSteps />
      {isPhoto ? (
        <Shoot />
      ) : (
        <Columns side={<PhotoCard />} sideWidth="330px" gap="s5" isSideFirst>
          <ReadCard />
        </Columns>
      )}
    </div>
  );
};
