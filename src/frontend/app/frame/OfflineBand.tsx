// CU-25 RF-SC-07 RF-SC-11 RF-SC-12 RF-SC-14 RF-SC-24 RF-SC-32 RF-SC-34 RF-SC-36 (ADR-0060 §10): the band at the top while this
// device can go on without internet, in place of the connection's, with the list it opens and the question at «Salir».
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { enteredInCut } from "@domain/Offline/enteredInCut";
import { offlineBand, type OfflineBand as Band, type OfflineNow } from "@domain/Offline/offlineBand";
import { offlineNews } from "@domain/Offline/offlineNews";
import { useNavigate } from "@lib/router/useNavigate";
import { Banner, Button } from "@modules/ui-kit/client/ui/index";
import { keptListOpen } from "./keptListOpen";
import { KeptList } from "./KeptList";
import { OfflineLeave } from "./OfflineLeave";
import { useBackOnline } from "./useBackOnline";
import { useOfflineNow } from "./useOfflineNow";

// Long enough to read an amount; what asks for something stays until it is touched.
const TOLD_MS = 12_000;
const READY_MS = 60_000;

const useGoneAfter = (isShown: boolean, ms: number, seen: () => void): void =>
  useEffect(() => {
    if (!isShown) return;
    const timer = setTimeout(seen, ms);
    return () => clearTimeout(timer);
  }, [isShown]);

type Opens = NonNullable<Band["action"]>["opens"];
const asks: Record<Opens, string | null> = { list: null, review: "anomalies.view", day: "sales.view" };

const useOpen = (yesterday: string): ((opens: Opens) => void) => {
  const navigate = useNavigate();
  const goTo = (path: string): void => {
    offlineNews.seen();
    navigate(path);
  };
  return (opens) => {
    if (opens === "list") keptListOpen.value = true;
    else goTo(opens === "review" ? "/anomalies" : `/sales?day=${yesterday}`);
  };
};

// null: there is nothing to open, or they may not.
const openable = (band: Band | null): NonNullable<Band["action"]> | null => {
  if (!band?.action) return null;
  const permission = asks[band.action.opens];
  return permission === null || canDo(permission) ? band.action : null;
};

const back: Band = { tone: "success", icon: "wifi", head: "Volvió la conexión.", rest: "" };

// The band, and the one before while it closes.
const useBand = (now: OfflineNow): { band: Band | null; shown: Band } => {
  const isBack = useBackOnline(now.isCut);
  const band = offlineBand(now) ?? (isBack ? back : null);
  const last = useRef<Band>(back);
  if (band) last.current = band;
  return { band, shown: last.current };
};

const useEnds = ({ told, isEntryReady }: OfflineNow, canOpen: boolean): void => {
  const asksForSomething = canOpen && told !== null && told.review > 0;
  useGoneAfter(told !== null && !asksForSomething, TOLD_MS, offlineNews.seen);
  useGoneAfter(isEntryReady, READY_MS, enteredInCut.seen);
};

export const OfflineBand = (): JSX.Element => {
  const now = useOfflineNow();
  const { band, shown } = useBand(now);
  const action = openable(band);
  const open = useOpen(now.yesterday);
  useEnds(now, action !== null);
  return (
    <>
      <Banner
        isShown={band !== null}
        tone={shown.tone}
        icon={shown.icon}
        action={
          action && (
            <Button size="sm" onClick={() => open(action.opens)}>
              {action.label}
            </Button>
          )
        }
      >
        {shown.head && <b>{shown.head}</b>} {shown.rest}
      </Banner>
      <KeptList />
      <OfflineLeave />
    </>
  );
};
