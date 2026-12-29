// CU-27 RF-VP-01 RF-VP-06
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button } from "@modules/ui-kit/client/ui/index";
import type { SupplierList } from "@shared/lists/types";

// «Ver»: the sheet inside the app, beside «Descargar». In words: the eye already hides the prices.
export const ViewButton = ({ list }: { list: SupplierList }): JSX.Element | null => {
  const navigate = useNavigate();
  const { sheetId, file } = list;
  if (sheetId === undefined) return null;
  return (
    <Button
      variant="soft"
      size="sm"
      label={`Ver ${file}`}
      tip="Ver la planilla"
      data-more="Ver la planilla"
      onClick={() => navigate(`/lists/sheet/${encodeURIComponent(sheetId)}`)}
    >
      Ver
    </Button>
  );
};
