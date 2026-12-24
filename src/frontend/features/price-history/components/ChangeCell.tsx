// CU-04 RF-LP-07
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Pill } from "@modules/ui-kit/client/ui/index";
import { changeText } from "@shared/lists/changeText";
import { priceChangeKind, priceChangePercent } from "@shared/lists/priceChangeKind";
import type { PriceChange } from "@shared/lists/types";
import local from "./historyText.module.css";

// New and gone say so; a change of price, its percent, red when it rose and green when it went down.
export const ChangeCell = ({ change }: { change: PriceChange }): JSX.Element => {
  const kind = priceChangeKind(change);
  if (kind === "new") return <Pill tone="success">Nuevo</Pill>;
  if (kind === "gone") return <Pill tone="outline">Discontinuado</Pill>;
  return <span class={`${local[kind]} ${text.num}`}>{changeText(priceChangePercent(change))}</span>;
};
