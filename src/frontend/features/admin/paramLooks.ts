// CU-02 RF-CF-04: how each section of Parámetros is drawn, and the other words people look for its values by, besides
// their name and description («interés» for the surcharge).
import type { IconName } from "@modules/ui-kit/client/ui/index";

export const sectionIcons: Record<string, IconName> = {
  prices: "badge-percent",
  sales: "shopping-cart",
  stock: "warehouse",
  buy: "receipt-text",
  alerts: "triangle-alert",
  exp: "calendar-clock",
  hours: "clock",
  processes: "workflow",
  public: "globe",
};

export const shopHoursName = "Horario del local";
export const shopHoursDesc =
  "Los días y horas de atención. Las copias de seguridad se hacen en este horario y al cierre";

// By the id of the block: a set's own, or its only value's.
export const otherWords: Record<string, string> = {
  pcts: "margen markup remarcar utilidad",
  vat: "impuesto impuestos alícuota alícuotas tasa",
  round: "redondear centavos vuelto",
  manualTh: "precio a mano descuento rebaja",
  pay: "interés intereses tarjeta cuotas posnet comisión QR billetera fiado contado",
  step: "cantidad fracción medio cuarto corte suelto balanza",
  paperDays: "talonario cuaderno atrasadas diferidas corte de luz",
  offlineHours: "sin conexión wifi corte",
  days: "período rotación",
  countDiff: "recuento faltante sobrante stock",
  priceDiff: "remito proveedor aumento",
  late: "demora entrega proveedor",
  aiMax: "inteligencia artificial dólares límite presupuesto",
  costUp: "inflación suba lista proveedor",
  belowCost: "pérdida perder plata margen",
  badRows: "planilla importar lista errores",
  symbolic: "precio cero lista importar",
  errorYears: "fallas historial borrar",
  cats: "gastos alquiler sueldos servicios impuestos",
  hours:
    "abre abierto apertura cierra cerrado cierre feriado lunes martes miércoles jueves viernes sábado domingo fin de semana",
  diagramVersions: "historial diagrama",
  public: "correo mail email contacto privacidad consultas",
};
