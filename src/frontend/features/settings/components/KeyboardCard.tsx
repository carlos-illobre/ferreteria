// CU-24 (P-17): the way to «Atajos de teclado», only on the computer (RF-TE-01).
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Card, CardBody, GoRow } from "@modules/ui-kit/client/ui/index";

export const KeyboardCard = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <Card title="Teclado">
      <CardBody>
        <GoRow
          icon="keyboard"
          detail="Alt y una letra, para lo que más hacés"
          onClick={() => navigate("/shortcuts")}
        >
          Atajos de teclado
        </GoRow>
      </CardBody>
    </Card>
  );
};
