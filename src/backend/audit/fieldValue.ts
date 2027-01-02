// A stored value as Actividad says it (RF-AU-19, ADR-0050 §9), by its column's name, as the tables name their units
// (ADR-0023): cents and E4 as money, E2 as a percent, a chain of discounts as it is written (RF-CO-05), milli as a quantity, is_ and 0/1 as «Sí»/«No», an instant
// and a day as the screens write them, a month by its name and year, a permission by its name, and a code in the words
// of its screen (the table's values, S4 UI-18). Anything else as it was stored.
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { DiscountChain } from "@shared/orders/discountChain";
import { chainText } from "@shared/orders/chainText";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { businessDay } from "@backend/app/businessDay";
import { monthName } from "@backend/app/monthName";
import { shopClock } from "@backend/app/shopClock";

type Format = (value: number | string) => string;

const number = (value: number | string): number => Number(value);
const instant = (value: number | string): string => {
  const at = new Date(String(value));
  return `${dayMonthYear(businessDay(at))}, ${shopClock(at)}`;
};
const month = (value: number | string): string => {
  const name = monthName(String(value));
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${String(value).slice(0, 4)}`;
};
const permission = (value: number | string): string =>
  permissionCatalog.permissions.find(({ id }) => id === value)?.name ?? String(value);

// By the end of the column's name, the first that fits.
const formats: readonly [RegExp, Format][] = [
  [/_cents$/, (value) => formatMoney(number(value) / 100)],
  [/_e4$/, (value) => formatMoney(number(value) / 10_000)],
  [/_e2$/, (value) => `${formatDecimal(number(value) / 100)} %`],
  [/_chain$/, (value) => `${chainText(JSON.parse(String(value)) as DiscountChain)} %`],
  [/_milli$/, (value) => formatDecimal(number(value) / 1000)],
  [/^is_|^can_/, (value) => (number(value) === 1 ? "Sí" : "No")],
  [/_at$/, instant],
  [/_day$|^day$/, (value) => dayMonthYear(String(value))],
  [/_month$|^month$/, month],
  [/^permission$/, permission],
];

const plainOf = (value: unknown): number | string =>
  typeof value === "number" || typeof value === "string" ? value : JSON.stringify(value);

// A code in its screen's words when the table gives them (S4 UI-18); else by the column's unit.
export const fieldValue = (
  column: string,
  value: unknown,
  words?: Readonly<Record<string, string>>,
): string => {
  const plain = plainOf(value);
  if (words) return words[String(plain)] ?? String(plain);
  const format = formats.find(([pattern]) => pattern.test(column))?.[1];
  return format ? format(plain) : String(plain);
};
