// P-21 RF-AU-19: an entry opened, the same beside the list (computer) and in its page (phone).
import type { JSX } from "preact";
import { CardBody } from "@modules/ui-kit/client/ui/index";
import type { ActivityEntry } from "@shared/audit/types";
import { ActivityFacts } from "./ActivityFacts";
import { ActivityHead } from "./ActivityHead";

export const EntryBody = ({ entry }: { entry: ActivityEntry }): JSX.Element => (
  <CardBody gap="s4">
    <ActivityHead entry={entry} />
    <ActivityFacts entry={entry} />
  </CardBody>
);
