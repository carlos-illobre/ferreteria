// CU-04 RF-LP-02 RF-LP-20 RF-LP-21 ADR-0067 §7: what a person does with a sheet on its way: answers its question, decides, or takes it away. Each
// answer brings the next step; once the last question is answered it is imported. What fails says so with «Reintentar» and
// leaves the question as it was (RF-GE-02); somebody else who answered first, too, and the question of now comes (409).
import { batch } from "@preact/signals";
import { HttpError } from "@lib/http/HttpError";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { AnswerSheet, DecideSheet, SheetPath, SheetQuestion } from "@shared/lists/sheetPathTypes";
import { answerSheet, decideSheet, discardSheet, getSheetPath, undoAnswer } from "./api";
import type { Path } from "./createPath";

type Answer = AnswerSheet["answer"];

export interface PathActions {
  // One tap answers.
  choose: (optionId: string) => void;
  // «No sé»: it stays for whoever may import lists.
  sayUnknown: () => void;
  // «Ninguno de estos», in a few words.
  tell: () => void;
  // The cell pointed at.
  usePointed: () => void;
  decide: (decision: DecideSheet["decision"]) => void;
  // «Deshacer» the last answer, until the list is imported.
  undo: () => void;
  seeAnotherProduct: () => void;
  discard: () => void;
  // The step of now: the server said it moved on.
  refresh: () => Promise<void>;
}

const movedOnCodes: readonly (string | null)[] = ["sheet_moved_on", "sheet_not_found"];

const show = (store: Path, path: SheetPath): void =>
  batch(() => {
    store.path.value = path;
    store.product.value = 0;
    store.told.value = null;
    store.pointed.value = null;
  });

const questionOf = ({ path }: Path): SheetQuestion | null =>
  path.value.step.kind === "question" ? path.value.step.question : null;

const bring = async (store: Path): Promise<void> => {
  const { sheetId } = store.path.value;
  const before = questionOf(store)?.id;
  const path = await getSheetPath(sheetId, store.product.value);
  // The same question still: what is being written stays.
  if (path.step.kind === "question" && path.step.question.id === before) store.path.value = path;
  else show(store, store.product.value ? await getSheetPath(sheetId) : path);
};

// Without an answer, the screen keeps what it had; gone, it leaves.
const refresh = async (store: Path, leave: () => void): Promise<void> => {
  try {
    await bring(store);
  } catch (error) {
    if (error instanceof HttpError && error.code === "sheet_not_found") leave();
  }
};

interface Sending {
  // What is being sent, to show it.
  name: string;
  // What to say when it comes late, by the step there is now.
  late: (now: SheetPath) => string;
  send: (key: string) => Promise<SheetPath>;
}

const sendWith =
  (store: Path, leave: () => void) =>
  ({ name, send, late }: Sending): void => {
    if (store.sending.value !== null) return;
    store.sending.value = name;
    const save = async (key: string): Promise<void> => show(store, await send(key));
    // Nothing to try again: it is another question now, or the sheet is gone.
    const settle = (error: unknown): boolean => {
      if (!(error instanceof HttpError) || !movedOnCodes.includes(error.code)) return false;
      void refresh(store, leave).then(() => showToast({ text: late(store.path.value), icon: "info" }));
      return true;
    };
    const texts = { text: "No se pudo guardar la respuesta", retriedText: "Se guardó la respuesta" };
    void saveOrRetry(save, { ...texts, isClosable: true, settle }).finally(
      () => void (store.sending.value = null),
    );
  };

const answeredLate = (): string => "Otra persona ya contestó esa pregunta";
const undoneLate = ({ step }: SheetPath): string =>
  step.kind === "imported"
    ? "Ya se importó: no se puede deshacer"
    : "Ya hay otra respuesta después de la tuya: no se puede deshacer";

const discardPath = ({ path }: Path, leave: () => void): void => {
  const { sheetId, file } = path.value;
  const save = async (key: string): Promise<void> => {
    await discardSheet(sheetId, key);
    leave();
    showToast({ text: `No se importó «${file}»` });
  };
  const texts = { text: "No se pudo quitar la planilla", retriedText: "Se quitó la planilla" };
  void saveOrRetry(save, { ...texts, isClosable: true });
};

const cellOf = ({ piece }: SheetQuestion, place: number): Answer | null => {
  const column = piece?.columns[place];
  if (!piece || !column || piece.onRow === null) return null;
  return { kind: "cell", tab: piece.tab, row: piece.onRow, column: column.at };
};

const seeProduct = async (store: Path): Promise<void> => {
  const product = store.product.value + 1;
  const path = await getSheetPath(store.path.value.sheetId, product).catch(() => null);
  if (!path) return void showToast({ text: "No se pudo traer otro producto", icon: "wifi-off" });
  show(store, path);
  store.product.value = product;
};

// leave: back to Planillas, when the sheet is no longer there.
export const pathActions = (store: Path, leave: () => void): PathActions => {
  const send = sendWith(store, leave);
  const { sheetId } = store.path.value;
  const answer = (name: string, said: Answer | null): void => {
    const question = questionOf(store);
    if (!question || !said) return;
    const body = { sheetId, questionId: question.id, product: store.product.value, answer: said };
    send({ name, late: answeredLate, send: (key) => answerSheet(body, key) });
  };
  return {
    choose: (id) => answer(id, { kind: "option", id }),
    sayUnknown: () => answer("unknown", { kind: "unknown" }),
    tell: () => answer("other", { kind: "other", text: (store.told.value ?? "").trim() }),
    usePointed: () => {
      const [question, place] = [questionOf(store), store.pointed.value];
      if (question && place !== null) answer("cell", cellOf(question, place));
    },
    decide: (decision) =>
      send({ name: decision, late: answeredLate, send: (key) => decideSheet({ sheetId, decision }, key) }),
    undo: () => {
      const answerId = store.path.value.undo?.id;
      if (answerId === undefined) return;
      send({ name: "undo", late: undoneLate, send: (key) => undoAnswer({ sheetId, answerId }, key) });
    },
    seeAnotherProduct: () => void seeProduct(store),
    discard: () => discardPath(store, leave),
    refresh: () => refresh(store, leave),
  };
};
