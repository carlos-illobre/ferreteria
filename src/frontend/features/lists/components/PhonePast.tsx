// CU-04 RF-LP-07
import type { JSX } from "preact";
import { countText } from "@lib/format/countText";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@lib/theme/text.module.css";
import { GroupHead, List, ListItem, Tile } from "@lib/ui/index";
import { changeText } from "@shared/lists/changeText";
import { useLists } from "../useLists";
import styles from "./ListsPhone.module.css";

// The past imports, as on the computer: each opens in Historial de precios (T5: added to the phone mockup).
export const PhonePast = (): JSX.Element | null => {
  const lists = useLists();
  const navigate = useNavigate();
  const past = lists.side.value === "first" ? [] : lists.data.pastImports;
  if (!past.length) return null;
  return (
    <>
      <GroupHead class={styles.flush}>Importaciones anteriores</GroupHead>
      <List>
        {past.map((each) => (
          <ListItem
            key={each.id}
            lead={<Tile icon="history" tone="muted" />}
            hasChevron
            onClick={() => navigate(`/price-history?imp=${each.id}`)}
          >
            <span class={text.row}>{`${each.supplier} · ${each.importedAt}`}</span>
            <span class={text.quieter}>
              {`${countText(each.productCount, "producto", { hasThousands: true })} · ${changeText(each.averageChange ?? 0)}`}
            </span>
          </ListItem>
        ))}
      </List>
    </>
  );
};
