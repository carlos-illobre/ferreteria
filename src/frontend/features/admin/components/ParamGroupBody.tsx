// CU-02 RF-CF-02 RF-CF-04
import type { JSX } from "preact";
import type { ParamBlock, ParamGroup } from "@shared/admin/types";
import { CategoryTags } from "./CategoryTags";
import { ParamField } from "./ParamField";
import { ShopHoursBlock } from "./ShopHoursBlock";
import styles from "./ParamGroupBody.module.css";

type Run =
  | { type: "singles"; blocks: Extract<ParamBlock, { type: "value" }>[] }
  | Exclude<ParamBlock, { type: "value" }>;

// The values alone, one after the other, share one grid; a set of values or the categories go apart.
const runsOf = (blocks: ParamBlock[]): Run[] =>
  blocks.reduce<Run[]>((runs, block) => {
    const last = runs[runs.length - 1];
    if (block.type !== "value") return [...runs, block];
    if (last?.type === "singles") last.blocks.push(block);
    else runs.push({ type: "singles", blocks: [block] });
    return runs;
  }, []);

const Head = ({ name, desc }: { name: string; desc: string }): JSX.Element => (
  <div class={styles.head}>
    <span class={styles.name}>{name}</span>
    <span class={styles.desc}>{desc}</span>
  </div>
);

const RunView = ({ run }: { run: Run }): JSX.Element => {
  if (run.type === "singles")
    return (
      <div class={styles.cells}>
        {run.blocks.map(({ cell }) => (
          <ParamField key={cell.id} cell={cell} isSingle />
        ))}
      </div>
    );
  return (
    <section class={styles.block}>
      <Head name={run.name} desc={run.desc} />
      {run.type === "tags" && <CategoryTags />}
      {run.type === "hours" && <ShopHoursBlock />}
      {run.type === "rows" && (
        <div class={styles.cells}>
          {run.cells.map((cell) => (
            <ParamField key={cell.id} cell={cell} />
          ))}
        </div>
      )}
    </section>
  );
};

// The parameters of one group; a group shown anew comes up.
export const ParamGroupBody = ({ group }: { group: ParamGroup }): JSX.Element => (
  <div class={styles.group}>
    {runsOf(group.blocks).map((run, index) => (
      <RunView key={index} run={run} />
    ))}
  </div>
);
