// CU-17 RF-EM-01 RF-EM-02 RF-EM-03 RF-EM-05 RF-EM-06 RF-EM-07
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useUnsaved } from "@lib/router/useUnsaved";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { listReports } from "./api";
import { EditComment } from "./components/EditComment";
import { EditReport } from "./components/EditReport";
import { FeedbackDesktop } from "./components/FeedbackDesktop";
import { FeedbackPhone } from "./components/FeedbackPhone";
import { ShotZoom } from "./components/ShotZoom";
import { FeedbackContext, type FeedbackStore } from "./FeedbackContext";
import { conversationActions } from "./conversationActions";
import { createFeedback } from "./createFeedback";
import { feedbackActions } from "./feedbackActions";
import { followSent } from "./followSent";

const loadFeedback = async (): Promise<FeedbackStore> => {
  const feedback = createFeedback(await listReports());
  return { ...feedback, ...feedbackActions(feedback), ...conversationActions(feedback) };
};

// Sugerencias: every error and improvement reported, with its captures and what was said about it, to mark it done or
// discarded; whoever does not review them, the ones they sent.
export const FeedbackScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const store = useLoaded(loadFeedback);
  useEffect(() => (store ? followSent(store) : undefined), [store]);
  useUnsaved(() => Boolean(store?.hasDraft()));
  if (!store) return null;
  return (
    <FeedbackContext.Provider value={store}>
      {isPhone ? <FeedbackPhone /> : <FeedbackDesktop />}
      <ShotZoom />
      <EditReport />
      <EditComment />
    </FeedbackContext.Provider>
  );
};
