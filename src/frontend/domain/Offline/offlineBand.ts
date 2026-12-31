// CU-25 (ADR-0060 §10): what the band at the top says of selling without internet, one thing at a time: the cut, what is being
// sent, how it ended, and then what still waits. null: nothing of this.
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { hoursGone } from "./hoursGone";
import type { KeptHere } from "./keptHere";
import type { LimitPlace } from "./offlineLimit";
import type { Sending, Told } from "./offlineNews";

export interface OfflineNow {
  // The browser says it has no network, or the server does not answer a device that can go on.
  isCut: boolean;
  // Switched on, with all it needs to go on.
  isReady: boolean;
  limit: LimitPlace;
  hours: number;
  // «10:40»: the last answer of the server, and until when it goes on.
  heardAt: string;
  until: string;
  kept: KeptHere;
  sending: Sending | null;
  told: Told | null;
  // It came in during a cut, and may go on without internet now.
  isEntryReady: boolean;
  hasOthers: boolean;
  isRefused: boolean;
  // ISO day.
  yesterday: string;
}

export interface OfflineBand {
  tone: "urgent" | "info" | "success";
  icon: "wifi-off" | "wifi" | "info" | "circle-alert" | "circle-check";
  // In bold, then the rest.
  head: string;
  rest: string;
  action?: { label: string; opens: "list" | "review" | "day" };
}

const salesText = (count: number): string => countText(count, "venta");
const isOne = (count: number): boolean => count === 1;

const listOf = ({ sales }: KeptHere): Pick<OfflineBand, "action"> =>
  sales.length === 0
    ? {}
    : {
        action: {
          label: `${salesText(sales.length)} ${isOne(sales.length) ? "guardada" : "guardadas"}`,
          opens: "list",
        },
      };

const cutTexts = ({ isReady, limit, hours, heardAt, until }: OfflineNow): [string, string] => {
  if (!isReady) return ["Sin conexión.", "Lo que estás cargando queda en pantalla."];
  if (limit === "unknown")
    return [
      "Sin internet, y no sabemos desde cuándo.",
      "Para seguir, compartí un minuto los datos del celular.",
    ];
  if (limit === "over")
    return [`${hoursGone(hours)} sin internet.`, "Para seguir, compartí un minuto los datos del celular."];
  if (limit === "near")
    return [
      `Sin internet: seguí vendiendo hasta las ${until}.`,
      "Para seguir después, compartí un minuto los datos del celular.",
    ];
  return ["Sin internet: seguí vendiendo.", `Precios y stock de las ${heardAt}.`];
};

const ofCut = (now: OfflineNow): OfflineBand | null => {
  if (!now.isCut) return null;
  const [head, rest] = cutTexts(now);
  return { ...{ tone: "urgent", icon: "wifi-off", head, rest }, ...listOf(now.kept) };
};

const ofSending = ({ sending }: OfflineNow): OfflineBand | null =>
  sending && {
    ...{ tone: "success", icon: "wifi", head: sending.isBack ? "Volvió internet." : "" },
    rest: `Mandando ${sending.at} de ${salesText(sending.of)}…`,
  };

const savedText = ({ sales, total, day }: Told, yesterday: string): string =>
  `${isOne(sales) ? "Se guardó" : "Se guardaron"} ${salesText(sales)}${day === yesterday ? " de ayer" : ""} por ${formatMoney(total)}.`;

const reviewText = ({ sales, review }: Told): string => {
  const what = sales > 0 ? String(review) : salesText(review);
  return `${what} ${isOne(review) ? "quedó" : "quedaron"} para revisar.`;
};

const toldAction = ({ sales, review, day }: Told, yesterday: string): Pick<OfflineBand, "action"> => {
  if (review > 0) return { action: { label: isOne(review) ? "Ver cuál" : "Ver cuáles", opens: "review" } };
  return day === yesterday
    ? { action: { label: isOne(sales) ? "Ver cuál" : "Ver cuáles", opens: "day" } }
    : {};
};

const ofTold = ({ told, yesterday }: OfflineNow): OfflineBand | null =>
  told && {
    ...{ tone: "success", icon: "wifi", head: told.isBack ? "Volvió internet." : "" },
    rest: [told.sales > 0 && savedText(told, yesterday), told.review > 0 && reviewText(told)]
      .filter(Boolean)
      .join(" "),
    ...toldAction(told, yesterday),
  };

const ofEntry = ({ isEntryReady }: OfflineNow): OfflineBand | null =>
  isEntryReady
    ? {
        ...{ tone: "success", icon: "circle-check" },
        ...{ head: "Listo: podés seguir sin internet.", rest: "Ya podés cortar los datos del celular." },
      }
    : null;

const neverIn = (count: number): string =>
  isOne(count) ? "No se va a registrar." : "No se van a registrar.";

const ofUnreadable = ({ kept: { unreadable } }: OfflineNow): OfflineBand | null =>
  unreadable.length === 0
    ? null
    : {
        ...{ tone: "urgent", icon: "circle-alert" },
        head: `${salesText(unreadable.length)} no se ${isOne(unreadable.length) ? "puede" : "pueden"} leer.`,
        rest: neverIn(unreadable.length),
        action: { label: "Ver qué pasó", opens: "list" },
      };

const ofClosedAccount = ({ kept: { closedAccount } }: OfflineNow): OfflineBand | null =>
  closedAccount.length === 0
    ? null
    : {
        ...{ tone: "urgent", icon: "circle-alert" },
        head: `${salesText(closedAccount.length)} ${isOne(closedAccount.length) ? "es de una cuenta quitada" : "son de cuentas quitadas"}.`,
        rest: neverIn(closedAccount.length),
        action: { label: "Ver qué pasó", opens: "list" },
      };

// There is internet and the server did not take them.
const ofStuck = ({ kept, isRefused, hasOthers }: OfflineNow): OfflineBand | null => {
  const left = isRefused ? kept.sales.length + (hasOthers ? 0 : kept.others) : 0;
  const count = Math.max(kept.leftBehind, left);
  if (count === 0) return null;
  const [did, stay] = isOne(count) ? ["se pudo", "Sigue guardada"] : ["se pudieron", "Siguen guardadas"];
  return {
    ...{ tone: "urgent", icon: "circle-alert" },
    ...{ head: `${salesText(count)} no ${did} mandar.`, rest: `${stay} en esta compu.` },
    ...listOf(kept),
  };
};

const ofOthers = ({ hasOthers, kept }: OfflineNow): OfflineBand | null =>
  hasOthers && kept.others > 0
    ? {
        ...{ tone: "info", icon: "info" },
        head: "Hay cosas sin mandar de otra persona.",
        rest: "Salen cuando entre en esta compu. Si ya no tiene cuenta, las saca quien puede «Resolver anomalías del negocio».",
      }
    : null;

// The first that has something to say.
const says = [ofCut, ofSending, ofTold, ofEntry, ofUnreadable, ofClosedAccount, ofStuck, ofOthers];

export const offlineBand = (now: OfflineNow): OfflineBand | null => {
  for (const say of says) {
    const band = say(now);
    if (band) return band;
  }
  return null;
};
