// CU-09
// The markup of the line, right under its name (RF-PR-02); it is remembered for the product. With one, a button that says it
// and opens the others; without, the options are in sight.
import type { JSX } from "preact";
import type { SaleLine } from "@shared/sell/types";
import { LineMarkupOptions } from "./LineMarkupOptions";
import { LineMarkupPick } from "./LineMarkupPick";

export interface LineMarkupProps {
  line: SaleLine;
}

export const LineMarkup = ({ line }: LineMarkupProps): JSX.Element =>
  line.markup === null ? (
    <LineMarkupOptions line={line} />
  ) : (
    <LineMarkupPick line={line} markup={line.markup} />
  );
