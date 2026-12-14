import "@lib/theme/theme";
import { render } from "preact";
import { App } from "./App";
import { restoreDeepLink } from "./restoreDeepLink";
import { preloadScreens } from "./screens";

restoreDeepLink();
const root = document.getElementById("app");
if (root) render(<App />, root);
// The screens loaded apart are fetched once the first one is up: moving to them is then immediate.
requestIdleCallback(preloadScreens);
