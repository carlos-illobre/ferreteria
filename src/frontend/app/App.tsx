import type { JSX } from "preact";
import { LocationProvider, Route, Router } from "preact-iso";
import { routePath } from "./routePath";
import { screens } from "./screens";
import { NotReadyScreen } from "./NotReadyScreen";

export const App = (): JSX.Element => (
  <LocationProvider>
    <Router>
      {screens.map(({ id, path, Screen }) => (
        <Route key={id} path={routePath(path)} component={Screen} />
      ))}
      <Route default component={NotReadyScreen} />
    </Router>
  </LocationProvider>
);
