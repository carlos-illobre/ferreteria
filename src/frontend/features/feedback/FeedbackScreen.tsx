// CU-17 RF-EM-01 RF-EM-02 RF-EM-03
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { listReports } from "./api";
import { FeedbackDesktop } from "./components/FeedbackDesktop";
import { FeedbackPhone } from "./components/FeedbackPhone";
import { ShotZoom } from "./components/ShotZoom";
import { FeedbackContext, type FeedbackStore } from "./FeedbackContext";
import { createFeedback } from "./createFeedback";
import { feedbackActions } from "./feedbackActions";
import { followSent } from "./followSent";

const loadFeedback = async (): Promise<FeedbackStore> => {
  const feedback = createFeedback(await listReports());
  return { ...feedback, ...feedbackActions(feedback) };
};

// Sugerencias: every error and improvement reported, with its captures, to mark it done or discarded.
export const FeedbackScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const store = useLoaded(loadFeedback);
  useEffect(() => (store ? followSent(store) : undefined), [store]);
  if (!store) return null;
  return (
    <FeedbackContext.Provider value={store}>
      {isPhone ? <FeedbackPhone /> : <FeedbackDesktop />}
      <ShotZoom />
    </FeedbackContext.Provider>
  );
};
