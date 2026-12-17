// The name of a month («2026-12» → «diciembre»), as Costos fijos says it; Clientes shortens it («Dic», CU-14).
const names = new Intl.DateTimeFormat("es-AR", { month: "long", timeZone: "UTC" });

export const monthName = (month: string): string => names.format(new Date(`${month}-15T12:00:00.000Z`));
