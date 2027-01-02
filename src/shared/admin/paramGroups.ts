// The parameters of Administración by module, as the screen shows them (CU-02, RF-CF-04): the names, units and
// order live here; the initial value, the minimum and the maximum, only in the catalogue.
import { paramCatalog } from "./paramCatalog";
import type { ParamBlock, ParamCell, ParamGroup, ParamId } from "./types";

const cellOf = (id: ParamId, name: string, more: { desc?: string; unit?: string }): ParamCell => ({
  id,
  name,
  ...more,
  ...paramCatalog[id],
});

const value = (id: ParamId, name: string, more: { unit?: string; desc: string }): ParamBlock => ({
  type: "value",
  cell: cellOf(id, name, more),
});

// A set of values under one name: each one [id, name, unit].
const rows = (
  block: { id: string; name: string; desc: string },
  cells: [ParamId, string, string][],
): ParamBlock => ({
  type: "rows",
  ...block,
  cells: cells.map(([id, name, unit]) => cellOf(id, name, { unit })),
});

const prices: ParamBlock[] = [
  rows({ id: "pcts", name: "Porcentajes de ganancia", desc: "Los que se ofrecen al vender" }, [
    ["pcts0", "Primero", "%"],
    ["pcts1", "Segundo", "%"],
    ["pcts2", "Tercero", "%"],
    ["pcts3", "Cuarto", "%"],
    ["pcts4", "Quinto", "%"],
  ]),
  value("vat", "IVA", {
    unit: "%",
    desc: "El de los productos cuya lista no dice su porcentaje. Entre 0 y 100",
  }),
  value("round", "Múltiplo de redondeo", {
    unit: "$",
    desc: "El total de cada venta se redondea hacia arriba",
  }),
  value("manualTh", "Aviso de precio manual", {
    unit: "%",
    desc: "Diferencia con el sugerido que genera una anomalía",
  }),
];

const sales: ParamBlock[] = [
  rows(
    { id: "pay", name: "Recargo o descuento por medio de pago", desc: "Con signo menos es un descuento" },
    [
      ["pay0", "Efectivo", "%"],
      ["pay1", "Mercado Pago", "%"],
      ["pay2", "Transferencia", "%"],
      ["pay3", "Débito", "%"],
      ["pay4", "Crédito", "%"],
      ["pay5", "Cuenta corriente", "%"],
    ],
  ),
  rows({ id: "step", name: "Paso de venta de cada unidad", desc: "Para lo que se vende fraccionado" }, [
    ["step0", "Metro", "m"],
    ["step1", "Kilo", "kg"],
    ["step2", "Litro", "l"],
  ]),
  value("paperDays", "Ventas en papel hasta", { unit: "días", desc: "Cuántos días atrás se pueden cargar" }),
  value("offlineHours", "Vender sin internet hasta", {
    unit: "horas",
    desc: "Desde la última vez que hubo internet. Entre 1 y 24",
  }),
];

const stock: ParamBlock[] = [
  value("days", "Días para medir el inventario", {
    unit: "días",
    desc: "Se mira lo vendido en los últimos días",
  }),
  value("countDiff", "Diferencia de conteo que avisa", {
    unit: "un.",
    desc: "Entre lo contado y lo que dice el sistema",
  }),
];

const buy: ParamBlock[] = [
  value("priceDiff", "Diferencia de precio en factura que avisa", {
    unit: "%",
    desc: "Contra el costo que tenía el producto",
  }),
  value("late", "Pedido atrasado después de", { unit: "días", desc: "Días pasada la fecha esperada" }),
  value("aiMax", "Tope de gasto mensual en IA", {
    unit: "US$",
    desc: "Estimado como cuenta paga. Al 80 % avisa; al 100 % se carga a mano",
  }),
];

const alerts: ParamBlock[] = [
  value("costUp", "Aumento de costo que avisa", { unit: "%", desc: "Cuando un proveedor sube más que esto" }),
  value("belowCost", "Venta por debajo del costo", {
    unit: "%",
    desc: "Avisa si el precio queda debajo del costo por más que esto",
  }),
  value("badRows", "Filas sin leer que avisan", { unit: "%", desc: "Parte de la lista que no se pudo leer" }),
  value("symbolic", "Precio simbólico", {
    unit: "$",
    desc: "Un ítem con precio menor se importa como no vendible",
  }),
  // RF-AN-10: its unit is in the name, so the initial never reads «1 años».
  value("errorYears", "Años que se guardan los errores revisados", {
    desc: "Los de la aplicación, en Anomalías; después se borran solos. Entre 1 y 10",
  }),
];

// RF-RE-03: the categories are names, not numbers; Administración keeps them too.
const categories: ParamBlock = {
  type: "tags",
  id: "cats",
  name: "Categorías de costos fijos",
  desc: "Inicial: alquiler, sueldos, servicios, impuestos y otros",
};

// RF-PN-07, RF-PN-13: the earlier versions kept of each diagram; past 50 the BPMN module keeps 50 (clampBpmnLimits).
// Size, elements and total room are security numbers: they have no field (securityLimits.ts).
const processes: ParamBlock[] = [
  value("diagramVersions", "Versiones anteriores que se guardan", {
    unit: "versiones",
    desc: "De cada diagrama, entre 0 y 50",
  }),
];

const groups: Omit<ParamGroup, "permission">[] = [
  { id: "prices", name: "Precios", desc: "Con qué números se arma el precio de venta", blocks: prices },
  { id: "sales", name: "Ventas", desc: "Cómo se cobra y qué se puede vender", blocks: sales },
  { id: "stock", name: "Stock", desc: "Cómo se mide el inventario y cuándo avisa", blocks: stock },
  { id: "buy", name: "Compras", desc: "Las facturas, los pedidos y la lectura de fotos", blocks: buy },
  { id: "alerts", name: "Avisos", desc: "Desde cuándo algo queda anotado en Anomalías", blocks: alerts },
  { id: "exp", name: "Costos fijos", desc: "Cómo se ordenan al anotarlos", blocks: [categories] },
];
const ofSystem = {
  ...{ id: "processes", name: "Procesos", blocks: processes },
  desc: "Los diagramas de cómo se trabaja en el negocio",
};

export const paramGroups: ParamGroup[] = [
  ...groups.map((group) => ({ ...group, permission: "params.business" })),
  { ...ofSystem, permission: "params.edit" },
];
