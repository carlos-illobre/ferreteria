// lineamientos «Ingreso en la computadora» [SI], CU-01: in the build that talks to the backend, every module with a
// mocks/ twin is reached through a switch (tools/vite/demoMocks.ts) that asks here which one answers: the real
// module, or its twin once the sample phone's frame put the mocks in use (demoFrame.ts).
export type DemoModule = Record<string, unknown>;
type Fill = (mock: DemoModule) => void;

let mocks: Record<string, DemoModule> | null = null;
const fills = new Map<string, Fill>();

export const demoSwitch = {
  // The module that answers for a twin's key ("features/sell/api"); undefined: the real one.
  of: (key: string): DemoModule | undefined => mocks?.[key],
  // A switch's values that are not functions take their twin's value when the mocks come into use.
  onUse: (key: string, fill: Fill): void => {
    const mock = mocks?.[key];
    if (mock) fill(mock);
    else fills.set(key, fill);
  },
  use: (all: Record<string, DemoModule>): void => {
    mocks = all;
    fills.forEach((fill, key) => {
      const mock = all[key];
      if (mock) fill(mock);
    });
    fills.clear();
  },
};
