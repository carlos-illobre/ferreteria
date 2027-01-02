// ADR-0067 §1: what a recipe says: where each datum of a supplier's list is. Data only: no code, no formula and no regular
// expression. recipeSchema checks the shape and recipeMistakes what the shape can not say.
export type Texts = string | string[];

// A text: equal to one of them. An object: any of what it lists. Capitals, accents and double spaces never count.
export type TextTest = Texts | { startsWith?: Texts; endsWith?: Texts; contains?: Texts; pattern?: Texts };

// A column by its title, or by its place in the table (1 is the first).
export type ColumnRef = string | { title?: TextTest; under?: TextTest; nth?: number; place?: number };

export interface Cleaning {
  extract?: Texts;
  whole?: boolean;
  take?: Texts;
  combine?: "join" | "multiply";
  remove?: Texts;
  trim?: string;
  map?: Record<string, string | number | null>;
  onlyMapped?: boolean;
}

// Where a datum comes from: one origin, and how it is cleaned.
export interface SourceSpec extends Cleaning {
  column?: ColumnRef;
  fillDown?: boolean;
  optional?: boolean;
  group?: string;
  lookup?: string;
  by?: Source;
  value?: string;
  find?: { pattern: string; sheet?: TextTest; take?: Texts };
  firstOf?: Source[];
  join?: Source[];
  separator?: string;
  template?: { text: string; with: Record<string, Source>; when?: Rule };
  packFromPrices?: { pack: Source; unit: Source };
  constant?: string | number;
  sheetName?: true;
}
export type Source = string | SourceSpec;

export interface Rule {
  all?: Rule[];
  any?: Rule[];
  not?: Rule;
  sheet?: TextTest;
  row?: TextTest;
  onlyFilled?: ColumnRef[];
  value?: Source;
  is?: "empty" | "filled" | "number" | "text";
  text?: TextTest;
  lessThan?: Source;
  greaterThan?: Source;
}

export type PriceSpec = string | { from: Source; per?: Source; perPack?: boolean };
export type PercentSpec = string | { from: Source; as?: "auto" | "percent" | "fraction" };
export type Decimal = "," | "." | "auto";

export interface Group {
  when: Rule;
  set: Record<string, Source>;
  clears?: string[];
  allSides?: boolean;
}

export interface RecipeTable {
  header: { titles: TextTest[]; rows?: number };
  sheets?: { only?: TextTest; except?: TextTest };
  sideBySide?: boolean;
  optional?: boolean;
  decimal?: Decimal;
  ignore?: Rule[];
  stopAt?: Rule;
  groups?: Group[];
  groupsAbove?: boolean;
}

export interface RecipeFields {
  code: Source;
  name: Source;
  price: PriceSpec;
  brand?: Source;
  presentation?: Source;
  barcodes?: Source[];
  unitsPerPack?: Source;
  suggestedPrice?: PriceSpec;
  vatRate?: PercentSpec;
  quantityNote?: Source;
  offer?: { price: PriceSpec; until?: Source; when?: Rule };
  unit?: Source;
  currency?: { from?: Source; rates?: { USD: Source } };
}

export interface RecipeBlock extends RecipeTable {
  fields: RecipeFields;
  products?: Rule;
  required?: (
    "brand" | "presentation" | "barcodes" | "unitsPerPack" | "vatRateE2" | "quantityNote" | "unit"
  )[];
}

export interface RecipeLookup extends RecipeTable {
  key: Source;
  values: Record<string, Source>;
}

export interface Recipe {
  version: 1;
  supplier: string;
  // Whether the prices include VAT: known, not said (null: it is asked, RF-LP-06), or what the sheet or its name says.
  isWithVat: boolean | null | { rules: { pattern: string; value: boolean }[]; otherwise?: boolean | null };
  decimal?: Decimal;
  blocks: RecipeBlock[];
  lookups?: Record<string, RecipeLookup>;
}
