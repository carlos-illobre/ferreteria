// RF-GE-10 ADR-0034 §1: deleting the photos for the AI test, for good: they leave the screen once the server says so.
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { deleteAiExamples } from "./api";
import type { Admin } from "./createAdmin";

export interface ExampleActions {
  deleteExamples: () => Promise<void>;
}

export const exampleActions = ({ aiExamples }: Pick<Admin, "aiExamples">): ExampleActions => ({
  deleteExamples: async () => {
    const send = async (key: string): Promise<void> => {
      await deleteAiExamples(key);
      aiExamples.value = [];
    };
    await saveOrRetry(send, {
      text: "No se pudieron borrar las fotos de ejemplo",
      retriedText: "Se borraron las fotos de ejemplo",
    });
    if (!aiExamples.value.length) showToast({ text: "Se borraron las fotos de ejemplo", isOk: true });
  },
});
