// Tests only (ADR-0046): the store of Sugerencias as its screen builds it, on the mock backend, and what a test reads of it.
import { HttpError } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Report } from "@shared/feedback/types";
import { listReports } from "./api";
import { conversationActions } from "./conversationActions";
import { createFeedback } from "./createFeedback";
import type { FeedbackStore } from "./FeedbackContext";
import { feedbackActions } from "./feedbackActions";

export const loadedFeedback = async (): Promise<FeedbackStore> => {
  const feedback = createFeedback(await listReports());
  return { ...feedback, ...feedbackActions(feedback), ...conversationActions(feedback) };
};

export const firstReport = (store: FeedbackStore): Report => store.items.value[0] as Report;

export const refusal = (code: string): HttpError =>
  new HttpError({ kind: "saveFailed", status: 409, code, message: code });

export const notices = (): string[] => toastList.value.map(({ text }) => text);
