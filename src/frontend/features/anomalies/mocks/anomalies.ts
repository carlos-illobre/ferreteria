// CU-03 RF-AN-04 mocks: the invented anomalies, as the server answers the sample account: only the kinds it sees,
// each saying how it reviews them.
import { mockPermissionsOf } from "@domain/mocks/roles";
import type { Anomaly } from "@shared/anomalies/types";
import { offlineAnomalies } from "./offlineAnomalies";
import { backupAnomalies, errorAnomalies, securityAnomalies } from "./permissionAnomalies";

// Five open, four reviewed (one closed by itself when its parser arrived, RF-LP-04). People are invented.
const who = "Usuario de prueba";

const business: Anomaly[] = [
  {
    id: "a1",
    kind: "price",
    title: "La factura de ERPA trae otro precio",
    what: "Adhesivo Suprabond transparente 100 ml",
    when: "Hoy, 10:42",
    daysAgo: 0,
    who,
    detail: {
      type: "compare",
      expected: ["En el pedido P-0042", 6660],
      found: ["En la factura A 0004-00018560", 7128],
      note: "Sube 7 % sobre lo pedido. Puede ser un aumento que todavía no llegó en la lista, o un error de la factura.",
    },
    fix: "Usar el precio de la factura",
    alt: "Dejar el del pedido",
    origin: "/receive",
    review: null,
  },
  {
    id: "a2",
    kind: "parser",
    title: "Llegó una planilla que no sabemos leer",
    what: "lista-precios-dic.xlsx · proveedor nuevo",
    when: "Hoy, 09:15",
    daysAgo: 0,
    who,
    detail: {
      type: "parser",
      note: "Ferrebress todavía no sabe leer este formato. Pedí el lector nuevo: lo arma una IA y, cuando esté listo, la planilla se importa sola y esta anomalía se cierra.",
      facts: [
        ["Hojas", "2"],
        ["Filas", "1.318"],
        ["Columnas", "Código · Descripción · Precio s/IVA"],
      ],
    },
    fix: "Pedir el lector nuevo",
    alt: "Descartar la planilla",
    origin: "/lists",
    review: null,
  },
  {
    id: "a3",
    kind: "count",
    title: "El conteo no coincide",
    what: "Cemento de contacto Fixnova 250 cc",
    when: "Ayer, 18:03",
    daysAgo: 1,
    who,
    detail: {
      type: "compare",
      expected: ["Según el sistema", "9 un."],
      found: ["Contado", "7 un."],
      note: "Faltan 2. Puede ser una venta que no se cargó o una rotura.",
    },
    fix: "Quedarse con lo contado",
    alt: "Volver a contar",
    origin: "/count",
    review: null,
  },
  {
    id: "a4",
    kind: "provisional",
    title: "Producto provisorio para vincular",
    what: "«Tarugo 8 mm con tope» · vendido 3 veces",
    when: "Ayer, 11:27",
    daysAgo: 1,
    who,
    detail: {
      type: "match",
      note: "Vino en un remito y no estaba en ninguna lista. Elegí el producto de la lista que corresponde:",
      name: "Tarugo nylon 8 mm con tope x 100",
      detail: "IXNOVA · 00TN8T · parecido al 92 %",
    },
    fix: "Vincular con el sugerido",
    alt: "Elegir otro",
    origin: "/catalog",
    review: null,
  },
  {
    id: "a8",
    kind: "parser",
    title: "Llegó una planilla que no sabemos leer",
    what: "Precios Bulonera Oeste.xls · proveedor nuevo",
    when: "Lunes, 08:40",
    daysAgo: 4,
    who,
    detail: {
      type: "parser",
      note: "",
      facts: [
        ["Hojas", "1"],
        ["Filas", "642"],
        ["Columnas", "Artículo · Medida · Precio c/IVA"],
      ],
      request: { on: "07/12", state: "notRecognized" },
    },
    fix: "Pedir el lector otra vez",
    alt: "Descartar la planilla",
    origin: "/lists",
    review: null,
  },
  {
    id: "a5",
    kind: "cash",
    title: "Diferencia en el cierre de caja",
    what: "Efectivo · faltan $ 2.000",
    when: "Martes, 20:11",
    daysAgo: 3,
    who,
    detail: { type: "compare", expected: ["Esperado", 184_000], found: ["Contado", 182_000] },
    fix: "Marcar revisada",
    alt: "Ver la caja",
    origin: "/sales",
    review: { label: "Revisada el martes", comment: "Era un vuelto mal dado; quedó anotado." },
  },
  {
    id: "a6",
    kind: "price",
    title: "Precio manual muy por debajo del sugerido",
    what: "Disco de corte Norton 115 x 1 mm · $ 3.000",
    when: "Lunes, 16:20",
    daysAgo: 4,
    who,
    detail: null,
    fix: "Marcar revisada",
    alt: "Ver la venta",
    origin: "/sales",
    review: { label: "Revisada el martes", comment: "Precio acordado con un cliente de siempre." },
  },
  {
    id: "a7",
    kind: "count",
    title: "El conteo no coincide",
    what: "Silicona acética Fixnova A300 · sobra 1",
    when: "Lunes, 10:05",
    daysAgo: 4,
    who,
    detail: null,
    fix: "Marcar revisada",
    alt: "Volver a contar",
    origin: "/count",
    review: { label: "Revisada el martes", comment: "Se había guardado en otro estante." },
  },
  {
    id: "a9",
    kind: "parser",
    title: "Llegó una planilla que no sabemos leer",
    what: "IXNOVA lista 48.xlsx · IXNOVA cambió el formato",
    when: "24/11, 15:02",
    daysAgo: 17,
    who,
    detail: {
      type: "parser",
      note: "",
      facts: [
        ["Hojas", "3"],
        ["Filas", "4.122"],
      ],
      request: { on: "25/11", state: "imported" },
    },
    fix: "Pedir el lector nuevo",
    alt: "Descartar la planilla",
    origin: "/lists",
    review: { label: "Se cerró sola", comment: "El lector nuevo importó la planilla el 25/11." },
  },
];

// RF-AN-04: each group as the server sends it to the sample account, by its permissions (domain/mocks/roles: a visual
// test may start it with others): reviewed as always, confirming who acts (an exclusive permission, RF-US-29) or not
// at all.
const permissions = mockPermissionsOf("usuario1@ejemplo.com");

interface Group {
  seeWith: string;
  reviewWith: string;
  isExclusive?: boolean;
  list: Anomaly[];
}

// «/anomalies?anomalies=none»: nothing out of the ordinary yet, whatever the person sees; «=offline»: also the ones of
// what was sold without internet (CU-25).
const asked = new URLSearchParams(globalThis.location?.search).get("anomalies");
const isEmpty = asked === "none";

const groups: Group[] = [
  {
    seeWith: "anomalies.view",
    reviewWith: "anomalies.resolve",
    list: asked === "offline" ? [...offlineAnomalies, ...business] : business,
  },
  { seeWith: "anomalies.errors", reviewWith: "anomalies.errors", list: errorAnomalies },
  {
    seeWith: "anomalies.security",
    reviewWith: "anomalies.security",
    isExclusive: true,
    list: securityAnomalies,
  },
  { seeWith: "backups.manage", reviewWith: "backups.manage", isExclusive: true, list: backupAnomalies },
];

const modeOf = ({ reviewWith, isExclusive }: Group): Pick<Anomaly, "reviewMode"> => {
  if (!permissions.includes(reviewWith)) return { reviewMode: "none" };
  return isExclusive ? { reviewMode: "confirm" } : {};
};

const seen = groups
  .filter(({ seeWith }) => !isEmpty && permissions.includes(seeWith))
  .flatMap((group) => group.list.map((anomaly) => ({ ...anomaly, ...modeOf(group) })));

// Open ones first, then the reviewed or closed ones; newest first in each (the order the server sends).
const timeOf = ({ when }: Anomaly): string => /\d\d:\d\d/.exec(when)?.[0] ?? "";

const byWhen = (one: Anomaly, other: Anomaly): number =>
  Number(Boolean(one.review)) - Number(Boolean(other.review)) ||
  one.daysAgo - other.daysAgo ||
  timeOf(other).localeCompare(timeOf(one));

export const anomalies: Anomaly[] = seen.sort(byWhen);
