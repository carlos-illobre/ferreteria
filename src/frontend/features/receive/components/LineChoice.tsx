// CU-13 RF-CO-10
import type { JSX } from "preact";
import { AlikeCheck } from "@domain/Alike/AlikeCheck";
import { AlikeOptions } from "@domain/Alike/AlikeOptions";
import { Button } from "@modules/ui-kit/client/ui/index";
import type { NoteRow } from "../createReceive";
import { useReceive } from "../useReceive";
import { keepCursor } from "./keepCursor";
import styles from "./LineChoice.module.css";

// Whether its product is for the person to check, or to pick.
export const hasChoice = ({ productId, match, options }: NoteRow): boolean =>
  match !== null || (productId === null && options.length > 0);

const Check = ({ line }: { line: NoteRow }): JSX.Element => {
  const receive = useReceive();
  return (
    <div class={styles.check}>
      <AlikeCheck
        product={line.readText}
        onConfirm={(event) => {
          keepCursor(event);
          receive.confirmOption(line.id);
        }}
      />
      <Button
        variant="plain"
        size="sm"
        label={`No es ese: ${line.readText}`}
        onClick={(event) => {
          keepCursor(event);
          receive.leaveOption(line);
        }}
      >
        No es ese
      </Button>
    </div>
  );
};

// Under a line: its product, chosen by its likeness, to be checked; or the ones of the supplier like what was read, to pick one with a tap.
export const LineChoice = ({ line }: { line: NoteRow }): JSX.Element => {
  const receive = useReceive();
  if (line.match) return <Check line={line} />;
  return (
    <AlikeOptions
      written={line.readText}
      options={line.options.map((option) => ({
        ...option,
        id: option.productId,
        facts: [option.brand, option.code],
        price: null,
      }))}
      onPick={(option, event) => {
        keepCursor(event);
        receive.pickOption(line.id, option);
      }}
    />
  );
};
