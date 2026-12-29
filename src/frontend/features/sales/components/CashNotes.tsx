// CU-10 RF-VE-09
import type { JSX } from "preact";
import { cashNotes } from "../cashNotes";
import { useSales } from "../useSales";
import text from "@modules/ui-kit/client/theme/text.module.css";

// What moved in the cash besides the day's sales, a line each.
export const CashNotes = (): JSX.Element => (
  <>
    {cashNotes(useSales().day.value).map((note) => (
      <span key={note} class={text.quieter}>
        {note.replaceAll("$ ", "$\u00a0")}
      </span>
    ))}
  </>
);
