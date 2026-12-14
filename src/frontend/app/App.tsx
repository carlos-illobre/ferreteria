import type { JSX } from "preact";
import { LocationProvider, Route, Router } from "preact-iso";
import { AppFrame } from "./AppFrame";
import { routePath } from "./routePath";
import { screens } from "./screens";
import { NotReadyScreen } from "./NotReadyScreen";

export const App = (): JSX.Element => (
  <LocationProvider>
    <AppFrame>
      <Router>
        {screens.map(({ id, path, Screen }) => (
          <Route key={id} path={routePath(path)} component={Screen} />
        ))}
        <Route default component={NotReadyScreen} />
      </Router>
    </AppFrame>
  </LocationProvider>
);
