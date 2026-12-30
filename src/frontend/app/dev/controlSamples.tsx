// Dev gallery: the header controls (view switch, actions) as the screens use them.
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
} from "@modules/ui-kit/client/ui/index";
import { FindRow } from "@domain/ProductFinder/FindRow";
import { SupplierSelect } from "@domain/SupplierPicker/SupplierSelect";

const noop = (): void => undefined;

// Expenses: the header (as in /expenses).
export const HeadActionsSample = (): JSX.Element => {
  const [view, setView] = useState<ViewChoice>("board");
  useScreenTitle("Costos fijos");
  return (
    <HeadActions
      view={{ view, setView }}
      actions={[
        {
          label: "Actualizar las categorías",
          icon: "tags",
          help: "Abre Administración para agregar o actualizar las categorías de costos fijos.",
          onClick: noop,
        },
      ]}
    />
  );
};

// Customers: the filters (as in /customers).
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

// Expenses: the categories (as in /expenses).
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

// Sell: the customer search (as in /sell «Cliente de la venta»).
export const SearchSmSample = (): JSX.Element => {
  const [query, setQuery] = useState("");
  return <SearchField size="sm" value={query} placeholder="Buscar por nombre" onInput={setQuery} />;
};

// Catalog: scan, search and «?» (as in /catalog).
export const FindRowSample = (): JSX.Element => {
  const [query, setQuery] = useState("");
  return (
    <FindRow help={<Help title="Buscar un producto">…</Help>} onScan={noop}>
      <SearchField isLarge value={query} placeholder="Buscá por nombre, marca o código" onInput={setQuery} />
    </FindRow>
  );
};

// Catalog: the supplier filter (as in /catalog).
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

// Login: the mode button (as in Ingreso).
export const ThemeSolidSample = (): JSX.Element => <ThemeToggle look="solid" label="Cambiar el modo" />;
