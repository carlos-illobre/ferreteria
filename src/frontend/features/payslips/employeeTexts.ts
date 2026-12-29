// RF-RS-09 RF-RS-57 RF-RS-60 RF-RS-64: what the accountant fills in of each employee.
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { categories } from "@modules/payslip/shared/commerceScale";
import type { Contents } from "@modules/payslip/shared/settings";
import type { DatumText, Said } from "./datumText";
import { sayers } from "./sayers";

const { money, percent, yesNo } = sayers;
const as = <T>({ content }: Said): T => content as T;

const sayHours = (said: Said): string => {
  const { hours, fullWeek } = as<Contents["hours"]>(said);
  return hours === fullWeek ? `${hours}, jornada completa` : `${formatDecimal(hours)} de ${fullWeek}`;
};
const sayPay = (said: Said): string => {
  const pay = as<Contents["agreedPay"]>(said);
  if (pay.as === "none") return "El del convenio";
  return `${money(pay.cents)} en ${pay.as === "net" ? "mano" : "bruto"}`;
};
const sayKind = (said: Said): string => {
  const kind = as<Contents["agreedKind"]>(said);
  return kind.kind === "onAccount"
    ? "A cuenta de futuros aumentos"
    : `${money(kind.extra)} · Adicional voluntario`;
};
const sayDues = (said: Said): string => {
  const { unionRate, federationRate } = as<Contents["dues"]>(said);
  return `${percent(unionRate)} y ${percent(federationRate)}`;
};

const task = (name: string, why: string): DatumText => ({
  ...{ name, why, fields: [{ key: "", label: name, kind: "yesNo" }], say: yesNo },
});

export const employeeTexts = {
  category: {
    ...{ name: "Categoría", why: "Decide el sueldo básico. La define la tarea que hace.", fields: [] },
    say: (said) => String(categories.find(({ id }) => id === said.content)?.name),
  },
  seniorityFrom: {
    ...{
      name: "Antigüedad desde",
      why: "Suma 1 % por año. Se propone la fecha de ingreso; si cambia, se confirma de nuevo.",
    },
    fields: [{ key: "", label: "Antigüedad desde", kind: "day" }],
    say: (said) => dayMonthYear(as<string>(said)),
  },
  hours: {
    ...{ name: "Horas por semana", why: "Decide si cobra la jornada completa o una parte." },
    fields: [
      { key: "hours", label: "Cuántas trabaja", kind: "hours" },
      { key: "fullWeek", label: "Cuántas son la jornada completa", kind: "hours" },
    ],
    say: sayHours,
  },
  agreedPay: {
    ...{ name: "Sueldo acordado", why: "Si se acordó más que el convenio, acá va cuánto." },
    fields: [
      {
        ...{ key: "as", label: "Qué se acordó", kind: "pick" },
        options: [
          { value: "none", label: "El del convenio" },
          { value: "net", label: "Un importe en mano" },
          { value: "gross", label: "Un importe en bruto" },
        ],
      },
      { key: "cents", label: "Importe por mes", kind: "money", isAsked: (draft) => draft["as"] !== "none" },
    ],
    say: sayPay,
  },
  agreedKind: {
    ...{ name: "Lo que cobra de más", ask: "Qué es lo que cobra de más" },
    ...{ why: "Decide si baja cuando sube el convenio.", fields: [], say: sayKind },
  },
  dues: {
    ...{ name: "Sindicato y FAECYS", ask: "Aportes al sindicato y FAECYS" },
    why: "Se descuentan del sueldo todos los meses.",
    fields: [
      { key: "unionRate", label: "Sindicato", kind: "percent" },
      { key: "federationRate", label: "FAECYS", kind: "percent" },
    ],
    say: sayDues,
  },
  collectsMoney: task("Cobra dinero a los clientes", "El convenio le paga un faltante de caja."),
  dressesWindows: task("Arma vidrieras", "El convenio le paga un adicional."),
  drivesFar: task("Hace viajes largos, como chofer o ayudante", "El convenio le paga los kilómetros."),
  healthInsurer: {
    ...{ name: "Obra social", why: "Es el nombre que sale en el recibo. Vacío, dice solo «Obra social»." },
    empty: "Sin el nombre: el recibo dice solo «Obra social».",
    fields: [{ key: "", label: "Nombre", kind: "text", isOptional: true }],
    say: ({ content }) =>
      content === null ? "Sin el nombre: el recibo dice solo «Obra social»." : String(content),
  },
} satisfies Record<string, DatumText>;
