// CU-03, RF-AN-03, RF-AN-05, RF-AN-06, RF-AU-11 (ADR-0052 §4 and §6): how the anomalies module's kinds show, as
// approved: an unexpected error of the server, with where the code failed for whoever fixes the application, and a
// request the screens never make, with what was asked and why it was refused.
import type * as v from "valibot";
import {
  serverErrorData,
  suspiciousRequestData,
  type genericKindIds,
} from "@modules/anomalies/shared/genericKinds";
import type { suspiciousCodes } from "@backend/app/suspiciousCodes";
import type { AnomalyDetail } from "@shared/anomalies/types";
import { parsed, reviewOnly, type Look } from "./anomalyLook";
import { requestWords } from "./requestWords";

const capitalized = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

type ServerError = v.InferOutput<typeof serverErrorData>;

// What the screen said, by what failed: opening it, reading a photo (the only work somebody waits for) or an action.
const toldOf = (where: string): string => {
  if (where.startsWith("GET ")) return "No se pudo cargar";
  return where.startsWith("POST ") ? "No se pudo guardar" : "No se pudo leer la foto";
};

// Nobody waited for what the server does by itself (status 0).
const seenBy = ({ where, status }: ServerError): string =>
  status === 0
    ? "Nadie vio nada en la pantalla."
    : `Quien lo hacía vio «${toldOf(where)}» y pudo reintentar.`;

const errorDetail = (data: ServerError): AnomalyDetail => {
  const { where, name, message, status, version, frames } = data;
  const words = requestWords(where);
  return {
    type: "facts",
    note: `Algo falló en el servidor al ${words}. ${seenBy(data)} Pasale el detalle a quien arregla la aplicación.`,
    facts: [
      ["Dónde", `Al ${words}`],
      // The deployed commit, as its short name.
      ["Versión", version.slice(0, 7)],
    ],
    code: [
      `${name}: ${message}`,
      status === 0 ? where : `${where} · ${status}`,
      ...frames.map(({ fn, file }) => `${fn} · ${file}`),
    ],
  };
};

const serverError: Look = ({ subject, data }) => {
  const error = parsed(serverErrorData, data);
  return reviewOnly(
    {
      kind: "error",
      title: "Error inesperado en el servidor",
      what: `Al ${requestWords(subject)}`,
      alt: "",
      origin: "",
    },
    error && errorDetail(error),
  );
};

// Why each was refused, in words: the codes of suspiciousCodes.
const reasons: Record<(typeof suspiciousCodes)[number], string> = {
  no_permission: "No tiene esos permisos",
  not_own_permission: "Quiso dar un permiso que no tiene",
  own_super_admin: "Quiso sacarse el rol SuperAdministrador",
  exclusive_permission: "Quiso poner en un rol un permiso exclusivo",
  unknown_permission: "Nombró un permiso que no existe",
  needs_permission: "Quiso guardar un permiso sin los que necesita",
  invalid_body: "Mandó datos que la pantalla nunca manda",
  invalid_query: "Pidió datos como la pantalla nunca los pide",
  idempotency_key_reused: "Repitió la marca de un pedido en otro distinto",
};

type Suspicious = v.InferOutput<typeof suspiciousRequestData>;
type Requests = Suspicious["requests"];

// «Dar un rol (2) · Cambiar los parámetros (1)»: what a permission refused first, as the module keeps them; and how
// many did not fit.
const askedText = ({ requests, others }: Suspicious): string => {
  const times = new Map<string, number>();
  for (const request of requests) {
    const words = capitalized(requestWords(request.where));
    times.set(words, (times.get(words) ?? 0) + request.times);
  }
  if (others > 0) times.set("Otros pedidos", others);
  return [...times].map(([words, count]) => `${words} (${count})`).join(" · ");
};

const reasonsText = (requests: Requests): string => {
  const known: Record<string, string | undefined> = reasons;
  return [...new Set(requests.map(({ code }) => known[code] ?? code))].join(" · ");
};

// S5 SRV-2: past what is counted in an hour, the anomaly says that more came.
const cappedFact = ({ isCapped }: Suspicious): [string, string][] =>
  isCapped ? [["Ojo", "Llegaron muchos más de los que se cuentan por hora"]] : [];

const suspiciousRequest: Look = ({ data, who, times, on }) => {
  const suspicious = parsed(suspiciousRequestData, data);
  return reviewOnly(
    {
      kind: "security",
      title: "Pedido que la pantalla no ofrece",
      what: `${who} · ${times} ${times === 1 ? "pedido" : "pedidos"} ${on}`,
      alt: "Ver las cuentas",
      origin: "/admin",
    },
    suspicious && {
      type: "facts",
      note: "Llegaron pedidos que la pantalla nunca le ofrece a esta cuenta: puede ser alguien probando la aplicación por fuera, o una sesión robada. No se hizo nada.",
      facts: [
        ["Cuenta", who],
        ["Qué pidió", askedText(suspicious)],
        ["Motivo", reasonsText(suspicious.requests)],
        ...cappedFact(suspicious),
      ],
    },
  );
};

export const genericLooks = { serverError, suspiciousRequest } satisfies Partial<
  Record<keyof typeof genericKindIds, Look>
>;
