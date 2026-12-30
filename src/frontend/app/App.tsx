// The app: the router with every screen inside the frame (ADR-0009), and the dev gallery in development. A change
// made away from the screen opens it again (screenReload, RF-US-24).
import type { JSX } from "preact";
import { lazy, LocationProvider, Route, Router } from "preact-iso";
import { GuardedLocation } from "@lib/router/GuardedLocation";
import { AppFrame } from "./AppFrame";
import { routePath } from "./routePath";
import { screens } from "./screens";
import { NotReadyScreen } from "./NotReadyScreen";
import { screenReload } from "./screenReload";

// Dev only: the gallery of ui-kit/client/ui pieces, without a menu entry; the production build drops it.
const devRoutes = import.meta.env.DEV
  ? [
      <Route
        key="dev-ui"
        path={routePath("/dev/ui")}
        component={lazy(() => import("./dev/UiGallery").then((m) => m.UiGallery))}
      />,
    ]
  : [];

export const App = (): JSX.Element => (
  <LocationProvider>
    <GuardedLocation>
      <AppFrame>
        <Router key={screenReload.value}>
          {screens.map(({ id, path, Screen }) => (
            <Route key={id} path={routePath(path)} component={Screen} />
          ))}
          {devRoutes}
          <Route default component={NotReadyScreen} />
        </Router>
      </AppFrame>
    </GuardedLocation>
  </LocationProvider>
);
