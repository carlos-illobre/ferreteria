// CU-17: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { FeedbackContext, type FeedbackStore } from "./FeedbackContext";

export const useFeedback = (): FeedbackStore => useStore(FeedbackContext);
