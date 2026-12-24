// RF-US-14: the public demo, the GitHub Pages build with invented data (ADR-0015). Two build-time values, never
// literals in the code: VITE_PUBLIC_DEMO=1 (set only by frontend-pages.yml) turns the build into the demo;
// VITE_PUBLIC_DEMO_URL (deploy.yml, from the repository) is where the real Ingreso sends whoever wants to try it.
import { isTopPage } from "@lib/frame/isTopPage";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";

// The sample phone of the computer's Ingreso is the app in a frame: it is not the demo, it shows no notice.

const isDemoBuild = (): boolean => import.meta.env.VITE_PUBLIC_DEMO === "1";

// Whatever the demo kept in this browser (preferences, the sale in progress, the open menus): only this build's
// own keys (ui-kit/client/storage), never those of the other sites that share the github.io origin.
const forget = (): void => {
  localValue.forgetAll();
  sessionValue.forgetAll();
};

export const publicDemo = {
  isOn: (): boolean => isDemoBuild() && isTopPage(),
  // «Probar la demo» on the real Ingreso: only with the address set at build time, never inside the demo itself.
  link: (): string | null => (isDemoBuild() ? null : import.meta.env.VITE_PUBLIC_DEMO_URL || null),
  // «Empezar de nuevo»: a clean demo for the next person, from its Ingreso; loading the page again also resets
  // what the screens and the mocks hold in memory.
  restart: (): void => {
    forget();
    location.assign(import.meta.env.BASE_URL);
  },
};
