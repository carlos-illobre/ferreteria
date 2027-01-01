// CU-17
// Four pending, one done, one discarded. People are invented; the captures are drawn (no image).
import type { Report } from "@shared/feedback/types";

// Nobody edited them nor wrote under them yet.
const untouched = { version: 0, edit: null, comments: [], hasNews: false };

export const reports: Report[] = [
  {
    ...untouched,
    id: "r1",
    kind: "error",
    state: "open",
    message:
      "Cobré con Mercado Pago y el total no cambió hasta que toqué otro medio y volví. Pasó dos veces hoy.",
    from: "Vender",
    fromPath: "/sell",
    who: "usuario2@ejemplo.com",
    when: "Hoy, 10:12",
    shots: [{ name: "Vender", url: null }],
  },
  {
    ...untouched,
    id: "r2",
    kind: "idea",
    state: "open",
    message:
      "Que en Inventario se pueda pasar al siguiente sugerido sin guardar, cuando el producto no está en el estante.",
    from: "Inventario",
    fromPath: "/count",
    who: "usuario3@ejemplo.com",
    when: "Hoy, 09:40",
    shots: [
      { name: "Inventario", url: null },
      { name: "Foto 1", url: null },
    ],
  },
  {
    ...untouched,
    id: "r3",
    kind: "error",
    state: "open",
    message:
      "La planilla nueva de 3GE se importó, pero los precios parecen sin IVA: el cemento quedó más barato que antes.",
    from: "Planillas",
    fromPath: "/lists",
    who: "usuario1@ejemplo.com",
    when: "Ayer, 17:25",
    shots: [{ name: "Listas de precios", url: null }],
  },
  {
    ...untouched,
    id: "r4",
    kind: "idea",
    state: "open",
    message: "Ver el teléfono del cliente en su cuenta corriente, para llamarlo cuando debe hace mucho.",
    from: "Cliente",
    fromPath: "/customers",
    who: "usuario2@ejemplo.com",
    when: "Ayer, 12:03",
    shots: [],
  },
  {
    ...untouched,
    id: "r5",
    kind: "idea",
    state: "done",
    message: "Que al buscar aparezca primero lo que más se vende.",
    from: "Productos",
    fromPath: "/catalog",
    who: "usuario1@ejemplo.com",
    when: "Lunes, 11:30",
    shots: [{ name: "Productos", url: null }],
  },
  {
    ...untouched,
    id: "r6",
    kind: "error",
    state: "gone",
    message: "No encontraba cómo escanear en la computadora.",
    from: "Inventario",
    fromPath: "/count",
    who: "usuario3@ejemplo.com",
    when: "Lunes, 09:12",
    shots: [{ name: "Inventario", url: null }],
  },
];
