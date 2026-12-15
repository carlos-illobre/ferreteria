import type { JSX } from "preact";
import { useState } from "preact/hooks";
import {
  ChipGroup,
  HeadActions,
  Help,
  SearchField,
  ThemeToggle,
  useScreenTitle,
  type ViewChoice,
} from "@lib/ui/index";
import { FindRow } from "@domain/ProductFinder/FindRow";
import { SupplierSelect } from "@domain/SupplierPicker/SupplierSelect";

const noop = (): void => undefined;

// docs/ux/maqueta/desktop/expenses: the header (compare with /expenses).
export const HeadActionsSample = (): JSX.Element => {
  const [view, setView] = useState<ViewChoice>("board");
  useScreenTitle("Costos fijos");
  return (
    <HeadActions
      view={{ view, setView }}
      actions={[
        {
          label: "Cambiar las categorías",
          icon: "tags",
          help: "Abre Administración para agregar o cambiar las categorías de costos fijos.",
          onClick: noop,
        },
      ]}
    />
  );
};

// docs/ux/maqueta/desktop/customers: the filters (compare with /customers).
export const ChipGroupSample = (): JSX.Element => {
  const [value, setValue] = useState("all");
  return (
    <ChipGroup
      label="Filtro"
      value={value}
      options={[
        { value: "all", label: "Todos", count: 8 },
        { value: "debt", label: "Deben", count: 6 },
        { value: "blocked", label: "Bloqueados", count: 1 },
      ]}
      onChange={setValue}
    />
  );
};

const costs: [string, number][] = [
  ["Alquiler", 1],
  ["Sueldos", 1],
  ["Servicios", 2],
  ["Impuestos", 2],
  ["Otros", 1],
];

// docs/ux/maqueta/desktop/expenses: the categories (compare with /expenses).
export const StatGroupSample = (): JSX.Element => {
  const [value, setValue] = useState<string | null>(null);
  return (
    <ChipGroup<string | null>
      label="Categoría"
      look="stat"
      isNowrap
      hidesEmpty
      value={value}
      options={[
        { value: null, label: "Todos", count: 7 },
        ...costs.map(([label, count]) => ({ value: label, label, count })),
      ]}
      onChange={setValue}
    />
  );
};

// docs/ux/maqueta/desktop/sell: the customer search (compare with /sell «Cliente de la venta»).
export const SearchSmSample = (): JSX.Element => {
  const [query, setQuery] = useState("");
  return <SearchField size="sm" value={query} placeholder="Buscar por nombre" onInput={setQuery} />;
};

// docs/ux/maqueta/desktop/catalog: scan, search and «?» (compare with /catalog).
export const FindRowSample = (): JSX.Element => {
  const [query, setQuery] = useState("");
  return (
    <FindRow help={<Help title="Buscar un producto">…</Help>} onScan={noop}>
      <SearchField isLarge value={query} placeholder="Buscá por nombre, marca o código" onInput={setQuery} />
    </FindRow>
  );
};

// docs/ux/maqueta/desktop/catalog: the supplier filter (compare with /catalog).
export const SupplierSelectSample = (): JSX.Element => {
  const [supplier, setSupplier] = useState<string | null>(null);
  return (
    <SupplierSelect
      supplier={supplier}
      suppliers={["ERPA", "IXNOVA", "Tornillería Sur"]}
      allLabel="Todos los proveedores"
      onPick={setSupplier}
    />
  );
};

// docs/ux/maqueta/desktop/login: the mode button (compare with /login).
export const ThemeSolidSample = (): JSX.Element => <ThemeToggle look="solid" label="Cambiar el modo" />;
