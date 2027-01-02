// CU-17
// The reports and their filters, for every piece of Sugerencias (read it with useFeedback).
import { createContext } from "preact";
import type { Feedback } from "./createFeedback";
import type { ConversationActions } from "./conversationActions";
import type { FeedbackActions } from "./feedbackActions";

export type FeedbackStore = Feedback & FeedbackActions & ConversationActions;

export const FeedbackContext = createContext<FeedbackStore | null>(null);
