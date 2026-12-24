// CU-03, RF-AN-05 to RF-AN-07 (ADR-0052 §5): how what the screens report shows, as approved: an uncaught error, with
// where the code failed for whoever fixes the application; «Otros errores de pantalla», where the new ones of a day go
// past the limit; and the account that sent more reports than allowed.
import type * as v from "valibot";
import {
  otherScreenErrorsKey,
  screenErrorData,
  type genericKindIds,
} from "@modules/anomalies/shared/genericKinds";
import { screenNames } from "@shared/anomalies/screenNames";
import type { AnomalyDetail } from "@shared/anomalies/types";
import { securityLimits } from "@shared/security/securityLimits";
import { parsed, reviewOnly, type AnomalyLook, type Look, type LookFacts } from "./anomalyLook";

type ScreenError = v.InferOutput<typeof screenErrorData>;

// The report names its screen: one the application does not have is never shown in the list as it came (S5 UI-9).
const placeOf = (screen: string): string => {
  const name = screenNames[screen];
  return name ? `En ${name}` : "En una pantalla que ya no existe";
};

const codeOf = (data: ScreenError): string[] => [
  `${data.name}: ${data.message}`,
  `${data.screen} · ${data.cause}`,
  ...data.frames.map(({ fn, file, line, column }) => `${fn} · ${file.replace(/^\//, "")}:${line}:${column}`),
];

const errorDetail = (data: ScreenError): AnomalyDetail => ({
  type: "facts",
  note: "La pantalla de alguien tuvo un error y lo mandó sola, sin mostrarle nada a la persona.",
  facts: [
    ["Pantalla", screenNames[data.screen] ?? "Ya no existe"],
    ["Versión", data.version],
  ],
  code: codeOf(data),
});

// S5 SRV-4: the last one that came here is in its detail, so a real error among them can still be fixed.
const others = ({ times, data }: LookFacts): AnomalyLook => {
  const { newScreenErrorsPerDay: limit, newScreenErrorsPerAccountDay: ofOne } = securityLimits;
  const last = parsed(screenErrorData, data);
  return reviewOnly(
    {
      kind: "error",
      title: "Otros errores de pantalla",
      what: "Los que pasaron el tope de errores distintos por día",
      ...{ alt: "", origin: "" },
    },
    {
      type: "facts",
      note: `Cuando en un día llegan más de ${limit} errores distintos, o más de ${ofOne} de una misma cuenta, los siguientes se juntan acá, así la lista no crece sin fin. En el detalle está el último.`,
      facts: [
        ["Distintos por día", String(limit)],
        ["Juntados acá", String(times)],
      ],
      ...(last ? { code: codeOf(last) } : {}),
    },
  );
};

const screenError: Look = (facts) => {
  if (facts.subject === otherScreenErrorsKey) return others(facts);
  const error = parsed(screenErrorData, facts.data);
  return reviewOnly(
    {
      kind: "error",
      title: "Error inesperado en la pantalla",
      what: placeOf(facts.subject),
      ...{ alt: "", origin: "" },
    },
    error && errorDetail(error),
  );
};

const reportFlood: Look = ({ who, times, on }) => {
  const { screenErrorsPerAccountHour: ofHour, newScreenErrorsPerAccountDay: ofDay } = securityLimits;
  return reviewOnly(
    {
      kind: "security",
      title: "Demasiados reportes de errores desde una cuenta",
      what: `${who} · ${times} de más ${on}`,
      ...{ alt: "Ver las cuentas", origin: "/admin" },
    },
    {
      type: "facts",
      note: `Una cuenta mandó más de ${ofHour} reportes de errores en una hora, o más de ${ofDay} errores distintos en un día. Puede ser una pantalla rota en ese dispositivo, o alguien queriendo llenar la lista.`,
      facts: [
        ["Cuenta", who],
        ["Tope por hora", `${ofHour} reportes`],
        ["Tope por día", `${ofDay} errores distintos`],
        ["De más", String(times)],
      ],
    },
  );
};

export const screenErrorLooks = { screenError, reportFlood } satisfies Partial<
  Record<keyof typeof genericKindIds, Look>
>;
