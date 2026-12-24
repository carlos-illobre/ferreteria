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

// A screen that no longer exists shows as it was declared.
const nameOf = (screen: string): string => screenNames[screen] ?? screen;

const errorDetail = (data: v.InferOutput<typeof screenErrorData>): AnomalyDetail => ({
  type: "facts",
  note: "La pantalla de alguien tuvo un error y lo mandó sola, sin mostrarle nada a la persona.",
  facts: [
    ["Pantalla", nameOf(data.screen)],
    ["Versión", data.version],
  ],
  code: [
    `${data.name}: ${data.message}`,
    `${data.screen} · ${data.cause}`,
    ...data.frames.map(
      ({ fn, file, line, column }) => `${fn} · ${file.replace(/^\//, "")}:${line}:${column}`,
    ),
  ],
});

const others = ({ times }: LookFacts): AnomalyLook => {
  const limit = securityLimits.newScreenErrorsPerDay;
  return reviewOnly(
    {
      kind: "error",
      title: "Otros errores de pantalla",
      what: `Más de ${limit} errores distintos en un día`,
      ...{ alt: "", origin: "" },
    },
    {
      type: "facts",
      note: `Cuando en un día llegan más de ${limit} errores distintos, los siguientes se juntan acá, así la lista no crece sin fin.`,
      facts: [
        ["Distintos ese día", String(limit)],
        ["Juntados acá", String(times)],
      ],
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
      what: `En ${nameOf(facts.subject)}`,
      ...{ alt: "", origin: "" },
    },
    error && errorDetail(error),
  );
};

const reportFlood: Look = ({ who, times, on }) => {
  const limit = securityLimits.screenErrorsPerSessionHour;
  return reviewOnly(
    {
      kind: "security",
      title: "Demasiados reportes de errores desde una cuenta",
      what: `${who} · ${times} de más ${on}`,
      ...{ alt: "Ver las cuentas", origin: "/admin" },
    },
    {
      type: "facts",
      note: `Una cuenta mandó más de ${limit} reportes de errores en una hora y los de más no se guardaron. Puede ser una pantalla rota en ese dispositivo, o alguien queriendo llenar la lista.`,
      facts: [
        ["Cuenta", who],
        ["Tope por hora", `${limit} reportes`],
        ["No se guardaron", String(times)],
      ],
    },
  );
};

export const screenErrorLooks = { screenError, reportFlood } satisfies Partial<
  Record<keyof typeof genericKindIds, Look>
>;
