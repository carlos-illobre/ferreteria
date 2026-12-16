import type { ParamBlock, ParamCell, ParamGroup } from "@shared/admin/types";

// Every number the app works with, by module (RF-CF-04).
const value = (cell: ParamCell): ParamBlock => ({ type: "value", cell: { min: 0, ...cell } });

const rows = (
  block: { id: string; name: string; desc: string; unit?: string; min?: number },
  cells: [string, number, string?][],
): ParamBlock => ({
  type: "rows",
  id: block.id,
  name: block.name,
  desc: block.desc,
  cells: cells.map(([name, initial, unit], index) => ({
    id: `${block.id}${index}`,
    name,
    initial,
    ...((unit ?? block.unit) ? { unit: unit ?? block.unit } : {}),
    ...(block.min === undefined ? {} : { min: block.min }),
  })),
});

export const paramGroups: ParamGroup[] = [
  {
    id: "prices",
    name: "Precios",
    blocks: [
      rows(
        {
          id: "pcts",
          name: "Porcentajes de ganancia",
          desc: "Los que se ofrecen al vender",
          unit: "%",
          min: 0,
        },
        [
          ["Primero", 300],
          ["Segundo", 200],
          ["Tercero", 100],
          ["Cuarto", 50],
          ["Quinto", 25],
        ],
      ),
      value({
        id: "round",
        name: "Múltiplo de redondeo",
        desc: "El total de cada venta se redondea hacia arriba",
        unit: "$",
        initial: 1000,
      }),
      value({
        id: "manualTh",
        name: "Aviso de precio manual",
        desc: "Diferencia con el sugerido que genera una anomalía",
        unit: "%",
        initial: 30,
      }),
    ],
  },
  {
    id: "sales",
    name: "Ventas",
    blocks: [
      rows(
        {
          id: "pay",
          name: "Recargo o descuento por medio de pago",
          desc: "Con signo menos es un descuento",
          unit: "%",
        },
        [
          ["Efectivo", 0],
          ["Mercado Pago", 0],
          ["Transferencia", 0],
          ["Débito", 0],
          ["Crédito", 10],
          ["Cuenta corriente", 0],
        ],
      ),
      rows(
        {
          id: "step",
          name: "Paso de venta de cada unidad",
          desc: "Para lo que se vende fraccionado",
          min: 0,
        },
        [
          ["Metro", 0.5, "m"],
          ["Kilo", 0.1, "kg"],
          ["Litro", 0.5, "l"],
        ],
      ),
      value({
        id: "paperDays",
        name: "Ventas en papel hasta",
        desc: "Cuántos días atrás se pueden cargar",
        unit: "días",
        initial: 7,
      }),
    ],
  },
  {
    id: "stock",
    name: "Stock",
    blocks: [
      value({
        id: "days",
        name: "Días para medir el inventario",
        desc: "Se mira lo vendido en los últimos días",
        unit: "días",
        initial: 30,
      }),
      value({
        id: "countDiff",
        name: "Diferencia de conteo que avisa",
        desc: "Entre lo contado y lo que dice el sistema",
        unit: "un.",
        initial: 1,
      }),
    ],
  },
  {
    id: "buy",
    name: "Compras",
    blocks: [
      value({
        id: "priceDiff",
        name: "Diferencia de precio en factura que avisa",
        desc: "Contra el costo que tenía el producto",
        unit: "%",
        initial: 2,
      }),
      value({
        id: "late",
        name: "Pedido atrasado después de",
        desc: "Días pasada la fecha esperada",
        unit: "días",
        initial: 2,
      }),
      value({
        id: "aiMax",
        name: "Tope de gasto mensual en IA",
        desc: "Leer fotos y armar lectores. Al 80 % avisa; al 100 % se carga a mano",
        unit: "US$",
        initial: 10,
      }),
    ],
  },
  {
    id: "alerts",
    name: "Avisos",
    blocks: [
      value({
        id: "costUp",
        name: "Aumento de costo que avisa",
        desc: "Cuando un proveedor sube más que esto",
        unit: "%",
        initial: 15,
      }),
      value({
        id: "belowCost",
        name: "Venta por debajo del costo",
        desc: "Avisa si el precio queda debajo del costo por más que esto",
        unit: "%",
        initial: 0,
      }),
      value({
        id: "badRows",
        name: "Filas sin leer que avisan",
        desc: "Parte de la lista que no se pudo leer",
        unit: "%",
        initial: 5,
      }),
      value({
        id: "symbolic",
        name: "Precio simbólico",
        desc: "Un ítem con precio menor se importa como no vendible",
        unit: "$",
        initial: 1,
      }),
    ],
  },
  {
    id: "exp",
    name: "Costos fijos",
    blocks: [
      {
        type: "tags",
        id: "cats",
        name: "Categorías de costos fijos",
        desc: "Inicial: alquiler, sueldos, servicios, impuestos y otros",
      },
    ],
  },
  {
    id: "login",
    name: "Ingreso",
    blocks: [
      value({
        id: "qr",
        name: "Vencimiento del QR",
        desc: "Para entrar desde otro equipo",
        unit: "seg.",
        initial: 60,
      }),
    ],
  },
];

export const expenseCategories = ["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"];
