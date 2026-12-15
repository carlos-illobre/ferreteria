// CU-02 RF-RE-03
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Input, RemovableChip } from "@lib/ui/index";
import { useAdmin } from "../useAdmin";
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

// The fixed cost categories: each one with its cross, and a field to add another (admin.html .ptags).
export const CategoryTags = (): JSX.Element => {
  const admin = useAdmin();
  return (
    <div class={styles.tags}>
      {admin.categories.value.map((category) => (
        <RemovableChip
          key={category}
          removeLabel={`Sacar ${category}`}
          onRemove={() => admin.removeCategory(category)}
        >
          {category}
        </RemovableChip>
      ))}
      <AddTag />
    </div>
  );
};
