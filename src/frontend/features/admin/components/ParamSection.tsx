// CU-02 RF-CF-02 RF-CF-04
import type { JSX } from "preact";
import { cellsOf } from "@shared/admin/cellsOf";
import type { ParamBlock, ParamGroup } from "@shared/admin/types";
import { blockIdOf } from "../paramSearch";
import { summaryOf } from "../paramSummary";
import { useAdmin } from "../useAdmin";
import { CategoryTags } from "./CategoryTags";
import { ParamField } from "./ParamField";
import { ParamFold } from "./ParamFold";
import styles from "./ParamSection.module.css";

type Set = Exclude<ParamBlock, { type: "value" }>;

const Content = ({ block }: { block: Set }): JSX.Element => {
  if (block.type === "tags") return <CategoryTags />;
  return (
    <div class={`${styles.cells} ${styles[block.id] ?? ""}`}>
      {block.cells.map((cell) => (
        <ParamField key={cell.id} cell={cell} isOfSet />
      ))}
    </div>
  );
};

const Block = ({ block }: { block: ParamBlock }): JSX.Element => {
  if (block.type === "value") return <ParamField cell={block.cell} />;
  return (
    <div class={styles.block} role="group" aria-label={block.name}>
      <div class={styles.head}>
        <span class={styles.name}>{block.name}</span>
        <span class={styles.desc}>{block.desc}</span>
      </div>
      <Content block={block} />
    </div>
  );
};

export interface ParamSectionProps {
  group: ParamGroup;
  // The ones the search leaves; all of them without one.
  blocks: ParamBlock[];
  isOpen: boolean;
  onToggle: (isOpen: boolean) => void;
}

// The parameters of one module, a section of the screen.
export const ParamSection = ({ group, blocks, ...fold }: ParamSectionProps): JSX.Element => {
  const admin = useAdmin();
  const cells = group.blocks.flatMap(cellsOf);
  const inHere = (some: typeof cells): number => some.filter((cell) => cells.includes(cell)).length;
  return (
    <ParamFold
      {...fold}
      id={group.id}
      name={group.name}
      desc={group.desc}
      pieces={summaryOf(admin, group.blocks)}
      changed={inHere(admin.changed.value)}
      invalid={inHere(admin.invalid.value)}
    >
      {blocks.map((block) => (
        <Block key={blockIdOf(block)} block={block} />
      ))}
    </ParamFold>
  );
};
