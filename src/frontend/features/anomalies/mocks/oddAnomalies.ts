// S5 mocks: the list as some states of the visual tests and the captures need it. /anomalies?anomalies=many adds 60
// older reviewed ones, so «Ver más antiguas» shows (SRV-10); ?anomalies=odd puts first a sheet whose name hides its
// real end with a direction mark (UI-3) and one with a name of 255 letters without spaces (UI-4). Invented data.
import { addDays } from "@modules/es-ar/shared/addDays";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { Anomaly } from "@shared/anomalies/types";

const sheet = (id: string, name: string): Anomaly => ({
  id,
  kind: "parser",
  title: "Llegó una planilla que no sabemos leer",
  what: `${name} · proveedor nuevo`,
  when: "Hoy, 10:50",
  daysAgo: 0,
  who: "Usuario de prueba",
  detail: {
    type: "parser",
    note: "Ferrebress todavía no sabe leer este formato.",
    facts: [
      ["Archivo", name],
      ["Filas", "12"],
    ],
  },
  fix: "Pedir el lector nuevo",
  alt: "Descartar la planilla",
  origin: "/lists",
  review: null,
});

// «factura» + U+202E (right-to-left override) + «gnp.exe»: drawn as it comes, it reads «facturaexe.png».
const odd: Anomaly[] = [
  sheet("odd1", "factura\u202Egnp.exe"),
  sheet("odd2", `lista-${"precios".repeat(35)}-${"x".repeat(5)}.xlsx`.slice(0, 255)),
];

// The newest of them on 31/10 (41 days before the captures' 11/12), each one a day older.
const older = (at: number): Anomaly => ({
  id: `old${at}`,
  kind: "cash",
  title: "Diferencia en el cierre de caja",
  what: `Efectivo · faltan ${formatMoney((at + 1) * 100)}`,
  when: `${dayMonth(addDays("2026-10-31", -at))}, 20:00`,
  daysAgo: 41 + at,
  who: "Usuario de prueba",
  detail: null,
  fix: "Marcar revisada",
  alt: "Ver la caja",
  origin: "/sales",
  review: { label: "Revisada en octubre", comment: "Ya se contó otra vez" },
});

const asked = (): string | null => new URLSearchParams(globalThis.location?.search).get("anomalies");

export const oddAnomalies = (): { first: Anomaly[]; last: Anomaly[] } => ({
  first: asked() === "odd" ? odd : [],
  last: asked() === "many" ? Array.from({ length: 60 }, (_, at) => older(at)) : [],
});
