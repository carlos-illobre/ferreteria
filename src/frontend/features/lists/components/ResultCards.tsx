// CU-04 RF-LP-21 RF-LP-22: the cards of a list just imported: the rows not read, by why; that what was saved is what the sheet says; and the products that
// keep their price of before, «sin actualizar».
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Card, CardBody, ForeignText, Help, Icon } from "@modules/ui-kit/client/ui/index";
import type { ProductNamed, SheetResult } from "@shared/lists/sheetPathTypes";
import { cellsText, unreadText } from "../pathTexts";
import { sheetAddress } from "../sheetAddress";
import styles from "./Path.module.css";

interface ResultProps {
  result: SheetResult;
}

export const UnreadCard = ({ sheetId, result }: ResultProps & { sheetId: string }): JSX.Element => {
  const navigate = useNavigate();
  return (
    <Card title={`${countText(result.unreadCount, "fila", { hasThousands: true })} sin leer`}>
      <CardBody>
        <ul class={styles.reasons}>
          {result.unread.map((reason) => (
            <li key={`${reason.tab} ${reason.title}`}>
              <b>{formatThousands(reason.rows.length)}</b>
              <span class={styles.reason}>
                <span class={text.row}>
                  <ForeignText>{reason.title}</ForeignText>
                </span>
                <span class={text.quieter}>
                  <ForeignText>{unreadText(reason)}</ForeignText>
                </span>
              </span>
              <Button
                size="sm"
                variant="soft"
                label={`Ver en la planilla: ${reason.title}`}
                onClick={() => navigate(sheetAddress(sheetId, { tab: reason.tab, row: reason.rows[0] ?? 1 }))}
              >
                Ver
              </Button>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
};

export const CheckedCard = ({ result }: ResultProps): JSX.Element => (
  <Card
    title="Comprobada contra la planilla"
    help={
      <Help title="Cómo se comprueba">
        Con lo que quedó guardado volvemos a armar la planilla y la comparamos, celda por celda, con la que
        mandó el proveedor. Si una sola no coincidiera, no se habría importado.
      </Help>
    }
  >
    <CardBody>
      <span class={styles.checked}>
        <Icon name="circle-check" />
        <span class={text.row}>{cellsText(result)}</span>
      </span>
    </CardBody>
  </Card>
);

const mostNames = 5;

export const KeptCard = ({ kept }: { kept: ProductNamed[] }): JSX.Element => (
  <Card title="Siguen con su precio de antes">
    <CardBody>
      <span class={text.quiet}>
        Ninguno de los valores de la planilla era el correcto: quedan «sin actualizar».
      </span>
      <ul class={styles.names}>
        {kept.slice(0, mostNames).map(({ code, name }) => (
          <li key={code}>
            <ForeignText>{name}</ForeignText>
            <span class={text.quieter}>
              <ForeignText>{code}</ForeignText>
            </span>
          </li>
        ))}
      </ul>
      {kept.length > mostNames && (
        <span class={text.quiet}>{`y ${formatThousands(kept.length - mostNames)} más`}</span>
      )}
    </CardBody>
  </Card>
);
