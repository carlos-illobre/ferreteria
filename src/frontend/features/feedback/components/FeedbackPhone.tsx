// CU-17 RF-EM-03
import type { JSX } from "preact";
import { Stack } from "@modules/ui-kit/client/ui/index";
import { FeedbackList } from "./FeedbackList";
import { KindSegmented, StateChips } from "./FeedbackFilters";
import { ReportPage } from "./ReportPage";

// The phone: the kind across, the states under it, the list; a report opens in its page.
export const FeedbackPhone = (): JSX.Element => (
  <Stack>
    <KindSegmented isBlock />
    <StateChips />
    <FeedbackList />
    <ReportPage />
  </Stack>
);
