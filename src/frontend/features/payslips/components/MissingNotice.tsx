// RF-RS-61: how many data are still to be filled in, and the way to them.
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Notice } from "@modules/ui-kit/client/ui/index";

export const MissingNotice = ({ count }: { count: number }): JSX.Element | null => {
  const navigate = useNavigate();
  if (count === 0) return null;
  const see = (
    <Button size="sm" onClick={() => navigate("/pay-missing")}>
      Ver qué falta
    </Button>
  );
  return (
    <Notice tone="urgent" icon="list-checks" action={see}>
      {`${count === 1 ? "Falta" : "Faltan"} completar ${countText(count, "dato")}. Hasta entonces no se aprueba ningún recibo.`}
    </Notice>
  );
};
