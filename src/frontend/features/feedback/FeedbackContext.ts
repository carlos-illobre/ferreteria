import { createContext } from "preact";
import type { Feedback } from "./createFeedback";
import type { FeedbackActions } from "./feedbackActions";

export type FeedbackStore = Feedback & FeedbackActions;

// The reports and their filters, for every piece of Sugerencias (read it with useFeedback).
export const FeedbackContext = createContext<FeedbackStore | null>(null);
