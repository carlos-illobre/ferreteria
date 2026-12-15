import { useContext } from "preact/hooks";
import { FeedbackContext, type FeedbackStore } from "./FeedbackContext";

export const useFeedback = (): FeedbackStore => useContext(FeedbackContext) as FeedbackStore;
