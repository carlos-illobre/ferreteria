// CU-02 RF-CF-02 RF-CF-04
import type { JSX } from "preact";
import { CardSection } from "@domain/CardSection/CardSection";
import type { ParamBlock, ParamGroup } from "@shared/admin/types";
import { CategoryTags } from "./CategoryTags";
import { ParamField } from "./ParamField";
import styles from "./ParamSection.module.css";

type Set = Exclude<ParamBlock, { type: "value" }>;

const Content = ({ block }: { block: Set }): JSX.Element => {
  if (block.type === "tags") return <CategoryTags />;
  // The five markups go in one row; the rest, by three.
  const look = block.cells.length === 5 ? styles.isFive : "";
  return (
    <div class={`${styles.cells} ${look}`}>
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

// The parameters of one module, a section of the screen.
export const ParamSection = ({ group }: { group: ParamGroup }): JSX.Element => (
  <CardSection title={group.name} desc={group.desc}>
    {group.blocks.map((block) => (
      <Block key={block.type === "value" ? block.cell.id : block.id} block={block} />
    ))}
  </CardSection>
);
