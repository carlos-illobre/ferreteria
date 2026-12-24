// CU-02 RF-RE-03
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Input, RemovableChip } from "@modules/ui-kit/client/ui/index";
import { keptCategory } from "@shared/expenses/keptCategory";
import { useAdmin } from "../useAdmin";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./CategoryTags.module.css";

const AddTag = (): JSX.Element => {
  const admin = useAdmin();
  const [name, setName] = useState("");
  const add = (): void => {
    const category = name.trim();
    if (!category) return;
    admin.addCategory(category);
    setName("");
  };
  return (
    <span class={styles.add}>
      <Input
        value={name}
        placeholder="Otra categoría"
        label="Nueva categoría"
        maxLength={textLimits.category}
        onInput={setName}
        onEnter={add}
      />
      <Button
        variant="plain"
        size="sm"
        icon="plus"
        label="Agregar la categoría"
        tip="Agregar la categoría"
        onClick={add}
      />
    </span>
  );
};

// The fixed cost categories: each one with its cross but «Otros», which always stays (RF-RE-03), and a field to
// add another.
export const CategoryTags = (): JSX.Element => {
  const admin = useAdmin();
  return (
    <div class={styles.tags}>
      {admin.categories.value.map((category) => (
        <RemovableChip
          key={category}
          removeLabel={`Sacar ${category}`}
          onRemove={category === keptCategory ? undefined : () => admin.removeCategory(category)}
        >
          {category}
        </RemovableChip>
      ))}
      <AddTag />
    </div>
  );
};
