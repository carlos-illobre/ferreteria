// CU-04 RF-LP-02 RF-LP-20 RF-LP-21 RF-LP-22 P-32
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLocation, useRoute } from "preact-iso";
import { HttpError } from "@lib/http/HttpError";
import { useNavigate } from "@lib/router/useNavigate";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { HeadActions, useScreenTitle, useViewport, type HeadAction } from "@modules/ui-kit/client/ui/index";
import type { SheetPath } from "@shared/lists/sheetPathTypes";
import { getSheetPath, listenSheetChanged } from "./api";
import { createPath } from "./createPath";
import { pathActions } from "./pathActions";
import { PathContext, type PathStore } from "./PathContext";
import { PathImporting } from "./components/PathImporting";
import { PathQuestion } from "./components/PathQuestion";
import { PathResult } from "./components/PathResult";
import { PathStopped } from "./components/PathStopped";
import { PathWorking } from "./components/PathWorking";
import { SheetMissing } from "./components/SheetMissing";
import { pathTitle } from "./pathTexts";
import { sheetAddress } from "./sheetAddress";
import styles from "./components/Path.module.css";

const steps: Record<Exclude<SheetPath["step"]["kind"], "older">, () => JSX.Element | null> = {
  queued: PathWorking,
  processing: PathWorking,
  importing: PathImporting,
  question: PathQuestion,
  noKey: PathStopped,
  failed: PathStopped,
  imported: PathResult,
};

// It asks for its step again when the server says it moved on.
const useFollow = (store: PathStore): void =>
  useEffect(
    () =>
      listenSheetChanged((changed) => {
        if (changed && changed.sheetId !== store.path.value.sheetId) return;
        if (store.sending.value === null) void store.refresh();
      }),
    [store],
  );

const Actions = ({ store }: { store: PathStore }): JSX.Element => {
  const navigate = useNavigate();
  const { sheetId, step } = store.path.value;
  const see = (): void => navigate(sheetAddress(sheetId));
  const leaving: HeadAction = {
    ...{ label: "Quitar", icon: "trash-2" as const, isDanger: true, onClick: store.discard },
    help: "La planilla no se importa y sale de «Sin terminar». Los precios quedan como están.",
  };
  return (
    <HeadActions
      helpTitle="Esta planilla"
      actions={[
        {
          label: "Ver la planilla",
          icon: "file-spreadsheet",
          help: "Como la mandó el proveedor.",
          onClick: see,
        },
        ...(step.kind === "imported" ? [] : [leaving]),
      ]}
    />
  );
};

const Loaded = ({ store }: { store: PathStore }): JSX.Element | null => {
  const { route } = useLocation();
  const path = store.path.value;
  const { kind } = path.step;
  useScreenTitle(pathTitle(path, useViewport().isPhone.value));
  useFollow(store);
  // An older list is decided in its window, over Planillas.
  const older = `${import.meta.env.BASE_URL}lists?older=${encodeURIComponent(path.sheetId)}`;
  useEffect(() => void (kind === "older" && route(older, true)), [kind]);
  if (kind === "older") return null;
  const Step = steps[kind];
  return (
    // Its prices show with the eye closed too: without them nobody could answer (ADR-0067 §7).
    <div class={styles.screen} data-keep>
      <Actions store={store} />
      <Step key={kind} />
    </div>
  );
};

const load = async (sheetId: string, leave: () => void): Promise<PathStore | null> => {
  try {
    const store = createPath(await getSheetPath(sheetId));
    return { ...store, ...pathActions(store, leave) };
  } catch (error) {
    if (error instanceof HttpError && error.code === "sheet_not_found") return null;
    throw error;
  }
};

// A sheet that is not imported yet: what it asks, one question at a time, and what it ended in.
export const SheetPathScreen = (): JSX.Element | null => {
  const id = decodeURIComponent(useRoute().params["id"] ?? "");
  const navigate = useNavigate();
  const store = useLoaded(() => load(id, () => navigate("/lists")), [id]);
  if (store === undefined) return null;
  if (store === null) return <SheetMissing reason="sheet_not_found" />;
  return (
    <PathContext.Provider value={store}>
      <Loaded key={id} store={store} />
    </PathContext.Provider>
  );
};
