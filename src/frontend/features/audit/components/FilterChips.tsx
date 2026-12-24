// P-21 RF-AU-19: «Hecho por», «Hecho a», grupo and tipo, each one chip that opens its list; set, it says what.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Chip, Icon, type IconName } from "@modules/ui-kit/client/ui/index";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";
import { targetLabel } from "../activityTargets";
import type { ActivityFilters } from "@shared/audit/types";
import type { ActivityStore } from "../AuditContext";
import { useActivity } from "../useActivity";
import { FilterPick, type PickOption } from "./FilterPick";
import styles from "./ActivityFilters.module.css";

// A type said without its target: «Eligió el % de ganancia de un producto».
const blank: AuditEntrySummary = {
  ...{
    id: "",
    seq: 0,
    at: "",
    userId: "",
    type: "",
    outcome: "done",
    outcomeCode: null,
    counts: {},
    targets: [],
  },
};

const types = [...auditTypeCatalog.values()];
const groups = [...new Set(types.map(({ group }) => group))].sort((one, other) =>
  one.localeCompare(other, "es"),
);

interface FilterLook {
  title: string;
  allLabel: string;
  icon: IconName;
  options: (store: ActivityStore) => PickOption[];
  value: (filters: ActivityFilters) => string | null;
  change: (value: string | null) => Partial<ActivityFilters>;
}

const keyOf = (kind: string, id: string): string => `${kind}:${id}`;

const doneToOf = (value: string | null): ActivityFilters["doneTo"] => {
  if (!value) return null;
  const [kind = "", id = ""] = value.split(":");
  return { kind, id };
};

const looks: FilterLook[] = [
  {
    ...{ title: "Hecho por", allLabel: "Todas las personas", icon: "user" },
    options: ({ choices }) =>
      choices.people.map(({ id, name, email }) => ({ value: id, label: name, sub: email })),
    value: ({ doneBy }) => doneBy,
    change: (doneBy) => ({ doneBy }),
  },
  {
    ...{ title: "Hecho a", allLabel: "A todo y a todos", icon: "tag" },
    options: ({ choices }) =>
      choices.targets.map((target) => ({
        value: keyOf(target.kind, target.id),
        label: targetLabel(target),
        sub: target.kindName,
      })),
    value: ({ doneTo }) => (doneTo ? keyOf(doneTo.kind, doneTo.id) : null),
    change: (value) => ({ doneTo: doneToOf(value) }),
  },
  {
    ...{ title: "Grupo", allLabel: "Todos los grupos", icon: "layout-grid" },
    options: () => groups.map((group) => ({ value: group, label: group })),
    value: ({ group }) => group,
    // Another group leaves a type of the one before.
    change: (group) => ({ group, type: null }),
  },
  {
    ...{ title: "Tipo", allLabel: "Todos los tipos", icon: "list" },
    options: ({ filters }) =>
      types
        .filter(({ group }) => !filters.value.group || group === filters.value.group)
        .map(({ id, text, group }) => ({ value: id, label: text({ ...blank, type: id }), sub: group })),
    value: ({ type }) => type,
    change: (type) => ({ type }),
  },
];

const FilterChip = ({ look }: { look: FilterLook }): JSX.Element => {
  const store = useActivity();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const options = look.options(store);
  const value = look.value(store.filters.value);
  const chosen = options.find((option) => option.value === value);
  return (
    <>
      <Chip
        class={styles.pick}
        isSelected={Boolean(chosen)}
        hasPopup
        onClick={(event) => setAnchor(event.currentTarget as HTMLElement)}
      >
        <Icon name={look.icon} size="s" />
        <span class={styles.value}>{chosen ? `${look.title}: ${chosen.label}` : look.title}</span>
        <Icon name="chevron-down" size="s" />
      </Chip>
      {anchor && (
        <FilterPick
          {...{ title: look.title, allLabel: look.allLabel, icon: look.icon, options, anchor }}
          selected={value}
          onPick={(picked) => void store.filter(look.change(picked))}
          onClose={() => setAnchor(null)}
        />
      )}
    </>
  );
};

export const FilterChips = (): JSX.Element => (
  <>
    {looks.map((look) => (
      <FilterChip key={look.title} look={look} />
    ))}
  </>
);
