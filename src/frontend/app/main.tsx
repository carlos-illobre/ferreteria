import "@lib/theme/theme";
import { render } from "preact";
import { App } from "./App";
import { restoreDeepLink } from "./restoreDeepLink";

restoreDeepLink();
const root = document.getElementById("app");
if (root) render(<App />, root);
