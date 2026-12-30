// RF-CF-27: how a key about to expire, or expired, shows: its day, what stops working and the way to the steps to renew it
// (/secrets?renew, which opens their window).
import type { AnomalyType } from "@shared/anomalies/types";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { secretAnomalyKinds as kinds } from "@shared/secrets/secretAnomalyKinds";
import { secretCatalog } from "@shared/secrets/secretCatalog";
import { parsed, reviewOnly, type Look } from "./anomalyLook";

const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

const keyExpiring: Look = ({ subject, data }) => {
  const shown = {
    ...{ kind: "security" as const, title: kinds.keyExpiring.title, what: subject },
    ...{ alt: "Cómo renovarla", origin: "/secrets?renew" },
  } as const;
  const facts = parsed(kinds.keyExpiring.data, data);
  if (!facts) return reviewOnly(shown);
  const { name, stops } = secretCatalog[facts.secret];
  const day = dayMonthYear(facts.day);
  const what = `${capital(name)} · ${facts.isPast ? "venció" : "vence"} el ${day}`;
  if (facts.isPast)
    return reviewOnly(
      { ...shown, title: "Clave vencida", what },
      {
        type: "facts",
        note: `Venció: ${stops}. Hay que cargar una nueva. Los pasos están en «Cómo renovarla».`,
        facts: [["Venció el", day]],
      },
    );
  return reviewOnly(
    { ...shown, what },
    {
      type: "facts",
      note: `Cuando venza, ${stops}. Renovala antes de ese día. Los pasos están en «Cómo renovarla».`,
      facts: [["Vence el", day]],
    },
  );
};

export const secretLooks = { keyExpiring } satisfies Partial<Record<AnomalyType, Look>>;
