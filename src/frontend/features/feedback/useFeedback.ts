import { useStore } from "@lib/store/useStore";
import { FeedbackContext, type FeedbackStore } from "./FeedbackContext";

export const useFeedback = (): FeedbackStore => useStore(FeedbackContext);
