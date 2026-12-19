// lineamientos «Ingreso en la computadora» [SI]: what the sample phone's frame (demoFrame.ts) loads apart before it
// starts: it keeps the frame apart (demoApart.ts) and puts every mocks/ twin in use (demoSwitch.ts). The build that
// talks to the backend writes this module (tools/vite/demoMocks.ts); in mocks mode every module already is its
// twin, so there is nothing more to put in use.
import { demoApart } from "./demoApart";

export const demoMocks = (): void => demoApart();
