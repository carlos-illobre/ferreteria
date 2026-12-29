// CU-25 RF-SC-15 RF-SC-16 mocks: the invented anomalies of what was sold without internet, as the server answers them.
import type { Anomaly } from "@shared/anomalies/types";

const common = { kind: "offline", daysAgo: 0, who: "Usuario de prueba", review: null } as const;

export const offlineAnomalies: Anomaly[] = [
  {
    ...common,
    id: "off1",
    title: "Venta sin internet para revisar",
    what: "2 productos · $ 7.000 · Mercado Pago",
    when: "Hoy, 11:19",
    detail: {
      type: "facts",
      note: "Cuando llegó, quien la hizo ya no tenía el permiso «Vender». Se cobró, pero todavía no está registrada: el stock y la caja no la cuentan.",
      facts: [
        ["Hecha", "Hoy, 11:05"],
        ["Llegó", "Hoy, 11:19"],
        ["Cliente", "Constructora Los Álamos"],
        ["Tarugo nylon 8 mm con tope x 100", "3 un. · $ 4.500"],
        ["Cinta aisladora 10 m", "1 un. · $ 2.500"],
      ],
    },
    fix: "Registrar igual",
    alt: "No registrar",
    origin: "",
  },
  {
    ...common,
    id: "off2",
    title: "Venta sin internet con otro total",
    what: "Venta de $ 1.000",
    when: "Hoy, 11:18",
    detail: {
      type: "compare",
      expected: ["Hoy sería", 19_000],
      found: ["Se cobró", 1000],
      note: "El total no sale de los precios, el recargo ni el redondeo. Se registró lo que dijo el dispositivo: revisala con quien la hizo.",
    },
    fix: "Marcar revisada",
    alt: "Ver las ventas",
    origin: "/sales",
  },
];
