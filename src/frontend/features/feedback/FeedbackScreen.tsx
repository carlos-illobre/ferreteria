// CU-17 RF-EM-01 RF-EM-02 RF-EM-03
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { listReports } from "./api";
import { FeedbackDesktop } from "./components/FeedbackDesktop";
import { FeedbackPhone } from "./components/FeedbackPhone";
import { ShotZoom } from "./components/ShotZoom";
import { FeedbackContext, type FeedbackStore } from "./FeedbackContext";
import { createFeedback } from "./createFeedback";
import { feedbackActions } from "./feedbackActions";
import { followSent } from "./followSent";

// Sugerencias: every error and improvement reported, with its captures, to mark it done or discarded.
export const FeedbackScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const [store, setStore] = useState<FeedbackStore | null>(null);
  useEffect(() => {
    void listReports().then((items) => {
      const feedback = createFeedback(items);
      setStore({ ...feedback, ...feedbackActions(feedback) });
    });
  }, []);
  useEffect(() => (store ? followSent(store) : undefined), [store]);
  if (!store) return null;
  return (
    <FeedbackContext.Provider value={store}>
      {isPhone ? <FeedbackPhone /> : <FeedbackDesktop />}
      <ShotZoom />
    </FeedbackContext.Provider>
  );
};
