// Any path that is not a screen's: the router's default.
import type { JSX } from "preact";
import { Empty } from "@lib/ui/index";

export const NotReadyScreen = (): JSX.Element => <Empty icon="info" title="Todavía no está" />;
