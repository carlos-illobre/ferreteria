// CU-03 RF-AN-03 RF-AN-05 RF-AN-06 mocks: the invented anomalies of the other permissions: the app's unexpected
// errors, security and the backups. Accounts and errors are invented.
import type { Anomaly } from "@shared/anomalies/types";

// What the app does by itself shows as Ferrebress (ADR-0052 §4); a screen error keeps nobody (§5).
const app = "Ferrebress";

const toAdmin = { fix: "Marcar revisada", alt: "Ver las copias", origin: "/backups" };
const toAccounts = { fix: "Marcar revisada", alt: "Ver las cuentas", origin: "/users" };
const onlyReview = { fix: "Marcar revisada", alt: "", origin: "" };

// RF-AN-05: unexpected errors, each with how many times it happened (RF-AN-06).
export const errorAnomalies: Anomaly[] = [
  {
    id: "e1",
    kind: "error",
    title: "Error inesperado en el servidor",
    what: "Al cobrar una venta",
    when: "Hoy, 08:12",
    daysAgo: 0,
    who: app,
    repeats: { times: 12, last: "hoy 10:05" },
    detail: {
      type: "facts",
      note: "Algo falló en el servidor al cobrar. Quien cobraba vio «No se pudo guardar» y pudo reintentar. Pasale el detalle a quien arregla la aplicación.",
      facts: [
        ["Dónde", "Al cobrar una venta"],
        ["Versión", "1.42.0"],
      ],
      code: [
        "TypeError: Cannot read properties of undefined (reading 'total')",
        "POST /api/sell/charge · 500",
        "chargeSale · backend/sell/chargeSale.ts",
        "pricedLines · backend/sell/pricedLines.ts",
        "roundTotal · shared/sell/pricing.ts",
      ],
    },
    ...onlyReview,
    review: null,
  },
  {
    id: "e2",
    kind: "error",
    title: "Error inesperado en la pantalla",
    what: "En Vender",
    when: "Ayer, 17:40",
    daysAgo: 1,
    who: "Alguien que entró",
    repeats: { times: 3, last: "hoy 09:31" },
    detail: {
      type: "facts",
      note: "La pantalla de alguien tuvo un error y lo mandó sola, sin mostrarle nada a la persona.",
      facts: [
        ["Pantalla", "Vender"],
        ["Versión", "1.42.0"],
      ],
      code: [
        "TypeError: Cannot read properties of null (reading 'focus')",
        "/sell · error",
        "Pe · assets/sell-4f2a.js:1:20431",
        "Kt · assets/index-9b1c.js:1:8812",
      ],
    },
    ...onlyReview,
    review: null,
  },
  {
    id: "e3",
    kind: "error",
    title: "Otros errores de pantalla",
    what: "Más de 50 errores distintos en un día",
    when: "Martes, 11:20",
    daysAgo: 3,
    who: "Alguien que entró",
    repeats: { times: 64, last: "martes 18:02" },
    detail: {
      type: "facts",
      note: "Cuando en un día llegan más de 50 errores distintos, los siguientes se juntan acá, así la lista no crece sin fin.",
      facts: [
        ["Distintos ese día", "50"],
        ["Juntados acá", "64"],
      ],
    },
    ...onlyReview,
    review: null,
  },
];

// RF-AN-03 RF-AU-11 RF-AU-13 RF-AN-07: what may be an attack.
export const securityAnomalies: Anomaly[] = [
  {
    id: "s1",
    kind: "security",
    title: "Pedido que la pantalla no ofrece",
    what: "usuario2@ejemplo.com · 3 pedidos hoy",
    when: "Hoy, 09:48",
    daysAgo: 0,
    who: "usuario2@ejemplo.com",
    repeats: { times: 3, last: "hoy 09:52" },
    detail: {
      type: "facts",
      note: "Llegaron pedidos que la pantalla nunca le ofrece a esta cuenta: puede ser alguien probando la aplicación por fuera, o una sesión robada. No se hizo nada.",
      facts: [
        ["Cuenta", "usuario2@ejemplo.com"],
        ["Qué pidió", "Dar el rol Administrador (2) · Cambiar los parámetros (1)"],
        ["Motivo", "No tiene esos permisos"],
      ],
    },
    ...toAccounts,
    review: null,
  },
  {
    id: "s2",
    kind: "security",
    title: "Demasiados reportes de errores desde una cuenta",
    what: "usuario3@ejemplo.com · 45 hoy",
    when: "Hoy, 07:15",
    daysAgo: 0,
    who: "usuario3@ejemplo.com",
    repeats: { times: 45, last: "hoy 07:58" },
    detail: {
      type: "facts",
      note: "Una cuenta mandó más de 20 reportes de errores en una hora y los de más no se guardaron. Puede ser una pantalla rota en ese dispositivo, o alguien queriendo llenar la lista.",
      facts: [
        ["Cuenta", "usuario3@ejemplo.com"],
        ["Tope por hora", "20 reportes"],
        ["No se guardaron", "25"],
      ],
    },
    ...toAccounts,
    review: null,
  },
  {
    id: "s3",
    kind: "security",
    title: "Registro cambiado por fuera de la aplicación",
    what: "Desde la entrada 18.240 de Actividad",
    when: "Miércoles, 03:00",
    daysAgo: 2,
    who: app,
    detail: {
      type: "facts",
      note: "La revisión del registro encontró una entrada que no coincide: alguien cambió la base sin pasar por la aplicación. Compará con una copia de seguridad de antes de esa fecha.",
      facts: [
        ["Desde la entrada", "18.240"],
        ["Lo encontró", "La revisión del día"],
      ],
    },
    ...onlyReview,
    review: null,
  },
];

// ADR-0048 §11.10: what failed or should not have happened with the copies.
export const backupAnomalies: Anomaly[] = [
  {
    id: "b1",
    kind: "backup",
    title: "Una copia achicó mucho",
    what: "Copia de las 06:00",
    when: "Hoy, 06:00",
    daysAgo: 0,
    who: app,
    detail: {
      type: "compare",
      expected: ["Copia anterior", "48 MB"],
      found: ["Esta copia", "11 MB"],
      note: "Achicó 77 %. Puede ser que se hayan borrado muchos datos, o un ataque que los cifró. Revisalo antes de que se borren las copias viejas.",
    },
    ...toAdmin,
    review: null,
  },
  {
    id: "b2",
    kind: "backup",
    title: "Falló una copia de seguridad",
    what: "Copia de las 12:00 · poco espacio en el servidor",
    when: "Ayer, 12:00",
    daysAgo: 1,
    who: app,
    detail: {
      type: "facts",
      note: "No se pudo armar la copia: quedaba menos del 10 % libre en el servidor. Las copias anteriores siguen en Google Drive.",
      facts: [
        ["Motivo", "Poco espacio libre en el servidor (7 %)"],
        ["Última copia buena", "Ayer, 10:00"],
      ],
    },
    ...toAdmin,
    review: null,
  },
  {
    id: "b3",
    kind: "backup",
    title: "Hay cambios sin copiar hace 5 horas",
    what: "Desde ayer, 16:00",
    when: "Ayer, 21:00",
    daysAgo: 1,
    who: app,
    detail: {
      type: "facts",
      note: "Hubo ventas y cambios que todavía no están en ninguna copia. El aviso salta pasadas las 4 horas.",
      facts: [
        ["Última copia buena", "Ayer, 16:00"],
        ["Aviso a las", "4 horas"],
      ],
    },
    ...toAdmin,
    review: null,
  },
  {
    id: "b4",
    kind: "backup",
    title: "Desapareció una copia de Google Drive",
    what: "Copia diaria del 08/12",
    when: "Miércoles, 23:10",
    daysAgo: 2,
    who: app,
    detail: {
      type: "facts",
      note: "La aplicación no la sacó: alguien la borró en Google Drive, o usó el acceso de la aplicación para hacerlo.",
      facts: [
        ["Copia", "Diaria del 08/12"],
        ["Se vio que faltaba", "Miércoles, 23:10"],
      ],
    },
    ...toAdmin,
    review: null,
  },
  {
    id: "b5",
    kind: "backup",
    title: "La prueba de restauración falló",
    what: "Prueba del domingo",
    when: "Domingo, 18:00",
    daysAgo: 5,
    who: app,
    detail: {
      type: "facts",
      note: "La copia que se bajó de Google Drive no es igual a la que se subió: no se podría restaurar.",
      facts: [
        ["Copia probada", "Diaria del 06/12"],
        ["Motivo", "No coincide con la que se subió"],
      ],
    },
    ...toAdmin,
    review: null,
  },
  {
    id: "b6",
    kind: "backup",
    title: "Google desconectó Drive",
    what: "Las copias no se hacían",
    when: "Lunes, 10:00",
    daysAgo: 4,
    who: app,
    detail: null,
    ...toAdmin,
    review: { label: "Revisada el lunes", comment: "Lo volví a conectar desde Administración." },
  },
];
