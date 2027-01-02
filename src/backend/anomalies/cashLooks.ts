// CU-09, CU-10: how the anomalies of a cash register that moved by itself show (RF-VE-13, RF-VE-09, RF-AN-03): when, with which sale and
// where to look at it. They are only marked reviewed; the closed one offers going to its day to count the money, and closes by itself then.
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";
import { businessDay } from "@backend/app/businessDay";
import { shopClock } from "@backend/app/shopClock";
import type { UncountedCash } from "@backend/app/uncountedCash";
import { cashAnomalyKinds as kinds } from "@shared/anomalies/kinds/cashAnomalyKinds";
import type { AnomalyData, AnomalyType } from "@shared/anomalies/types";
import { sumBy } from "@shared/arrays/sumBy";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import { parsed, reviewOnly, type Look } from "./anomalyLook";

// «lun 14/12 18:42», in one line.
const moment = (at: string): string => {
  const day = businessDay(new Date(at));
  return `${weekdayName(day, true).toLowerCase()}\u00a0${dayMonth(day)}\u00a0${shopClock(new Date(at))}`;
};

type Sale = AnomalyData<"cashAutoOpened">["sale"];

const salePath = ({ id, at }: Sale): string => `/sales?day=${businessDay(new Date(at))}&sale=${id}`;
const saleText = ({ at, total }: Sale): string => `${moment(at)} · ${formatMoney(total)}`;

const cashAutoOpened: Look = ({ subject, data }) => {
  const facts = parsed(kinds.cashAutoOpened.data, data);
  const look = { kind: "cash", title: kinds.cashAutoOpened.title, what: subject } as const;
  if (!facts) return reviewOnly({ ...look, alt: "Ver las ventas", origin: "/sales" });
  return reviewOnly(
    { ...look, alt: "Ver la venta", origin: salePath(facts.sale) },
    {
      type: "facts",
      note: "Nadie la había abierto: la abrió la primera venta, con el cambio de la última apertura. Si era otro, se corrige en la caja de ese día, hasta que alguien la cuente. Si la venta se anula, la caja sigue abierta.",
      facts: [
        ["Se abrió", moment(facts.sale.at)],
        ["Con la venta", formatMoney(facts.sale.total)],
        ["Cambio al abrirse", formatMoney(facts.change)],
      ],
    },
  );
};

const closedWords = {
  sale: "Con la última venta",
  paper: "A la hora en que se abrió: sus ventas se cargaron otro día, en papel",
  none: "Sin ventas",
};

const lateFacts = (late: UncountedCash["late"]): [string, string][] => {
  if (!late) return [];
  const total = formatMoney(sumBy(late.amounts, ({ amount }) => amount));
  return [
    [late.count === 1 ? "Llegó después" : "Llegaron después", `${countText(late.count, "venta")} · ${total}`],
  ];
};

// As it is now: its change may have been corrected, and more may have arrived.
const cashFacts = ({ closedAt, closedWith, expected, late }: UncountedCash): [string, string][] => [
  ["Se cerró", `${closedWords[closedWith]} · ${moment(closedAt)}`],
  ["Tendría que haber", formatMoney(sumBy(expected, ({ amount }) => amount))],
  ...expected
    .filter(({ amount }) => amount > 0)
    .map(({ method, amount }): [string, string] => [paymentMethodNames[method], formatMoney(amount)]),
  ...lateFacts(late),
];

const cashAutoClosed: Look = ({ subject, data, cash }) => {
  const facts = parsed(kinds.cashAutoClosed.data, data);
  const look = { kind: "cash", title: kinds.cashAutoClosed.title, what: subject } as const;
  if (!facts) return reviewOnly({ ...look, alt: "Ver las ventas", origin: "/sales" });
  const { day, sale, closedAt } = facts;
  const register = cash.get(day);
  return reviewOnly(
    { ...look, alt: "Ir a contarla", origin: `/sales?day=${day}` },
    {
      type: "facts",
      note: "Ese día nadie cerró la caja: se cerró sola al registrar una venta de otro día. Nadie contó la plata, así que no se sabe si está toda. Al contarla y cerrarla, esta anomalía se cierra sola.",
      facts: [
        ...(register ? cashFacts(register) : [["Se cerró", moment(closedAt)] as [string, string]]),
        ["La cerró la venta", saleText(sale)],
      ],
      saleLink: { label: "Ver la venta que la cerró", path: salePath(sale) },
    },
  );
};

export const cashLooks = { cashAutoOpened, cashAutoClosed } satisfies Partial<Record<AnomalyType, Look>>;
