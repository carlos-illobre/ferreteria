// CU-12 CU-13
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Icon } from "@lib/ui/index";
import { useOrder } from "../useOrder";

// CU-13: what arrives is received in Recepción; after a part, what is missing.
export const ReceiveButton = ({ hasIcon }: { hasIcon: boolean }): JSX.Element => {
  const navigate = useNavigate();
  const isPartial = useOrder().order.value.status === "partial";
  return (
    <Button variant="primary" size="lg" isBlock onClick={() => navigate("/receive")}>
      {hasIcon && <Icon name="package-check" />}
      {isPartial ? "Recibir lo que falta" : "Recibir mercadería"}
    </Button>
  );
};
