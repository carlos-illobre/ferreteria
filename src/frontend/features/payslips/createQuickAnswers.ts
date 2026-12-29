// RF-RS-67 RNF-08 ADR-0027 §3: the answers given in the rows: each shows at once and is saved when its «Deshacer» goes by. One notice at a time: the
// next answer saves the one before.
import { signal, type Signal } from "@preact/signals";
import type { SaveSetting } from "@shared/payslips/types";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { type WaitingSend, waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { saveSetting } from "./api";
import type { DatumAsk } from "./datumAsk";
import { datumTexts } from "./datumTexts";
import { payrollAttempt, savePayroll } from "./savePayroll";

export interface QuickAnswer {
  content: unknown;
  until: string | null;
}
export type AskedNow = DatumAsk & { month: string };

export interface QuickAnswers {
  // What the row says: the answer just given, until what is stored has it.
  answerTo: (ask: AskedNow) => QuickAnswer | undefined;
  answer: (ask: AskedNow, answer: QuickAnswer) => void;
  // What comes proposed, as it is: saved now, as «Confirmar» does with any other.
  confirm: (ask: AskedNow) => void;
  // Leaving the screen: what waits is saved now.
  leave: () => void;
}

interface Given extends QuickAnswer {
  // The version it was given over: with another one stored, it is old.
  over: number | null;
}

const keyOf = ({ ownerId, setting }: DatumAsk): string => `${ownerId} ${setting}`;

const changeOf = (ask: AskedNow, { content, until }: QuickAnswer): SaveSetting => {
  const { ownerId, setting, version: seen, month: from } = ask;
  // The server checks it as the datum's own.
  return { ownerId, setting, seen, from, content, ...(until && { until }) } as SaveSetting;
};

// The one that waits for its «Deshacer».
const createLast = () => {
  let last: { key: string; waiting: WaitingSend | undefined } | null = null;
  return {
    keep: (key: string): void => void (last = { key, waiting: [...waitingSends].at(-1) }),
    // Of the same row, it never goes; of another one, it goes now. One already sent, or undone, is neither.
    settle: (key?: string): void => {
      if (last?.waiting && waitingSends.has(last.waiting)) {
        if (last.key === key) last.waiting.drop();
        else void last.waiting.send();
      }
      last = null;
    },
  };
};

export const createQuickAnswers = (reload: () => void): QuickAnswers => {
  const given: Signal<ReadonlyMap<string, Given>> = signal(new Map());
  const last = createLast();
  const put = (key: string, one: Given | null): void => {
    const others = [...given.value].filter(([id]) => id !== key);
    given.value = new Map(one ? [...others, [key, one]] : others);
  };
  return {
    answerTo: (ask) => {
      const one = given.value.get(keyOf(ask));
      return one && one.over === ask.version ? one : undefined;
    },
    confirm: (ask) => {
      const { name } = datumTexts[ask.setting];
      last.settle();
      const change = changeOf(ask, { content: ask.content, until: null });
      void savePayroll((action) => saveSetting(change, action), {
        ...{ failed: `No se pudo confirmar «${name}»`, saved: `Se confirmó «${name}»`, reload },
      });
    },
    answer: (ask, answer) => {
      const key = keyOf(ask);
      const { name, say } = datumTexts[ask.setting];
      const change = changeOf(ask, answer);
      last.settle(key);
      put(key, { ...answer, over: ask.version });
      const refused = (): void => put(key, null);
      sendWithUndo({
        toast: { text: `«${name}»: ${say(answer)}`, isOk: true },
        send: payrollAttempt((action) => saveSetting(change, action), { saved: null, reload, refused }),
        undo: () => put(key, null),
        ...{ failedText: `No se pudo guardar «${name}»`, savedText: `Se guardó «${name}»` },
      });
      last.keep(key);
    },
    leave: () => last.settle(),
  };
};
