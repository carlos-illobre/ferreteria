// ADR-0060 §2 (RF-SC-10): what the application needs to open without a network.
import { expect, it } from "vitest";
import { createCopy } from "./createCopy";
import { deviceKey, testDevice } from "./queueFixtures";

it("RF-SC-10: the same sign-in reads the last one it kept", async () => {
  const { db, keeper } = await testDevice();
  const copy = createCopy(db, keeper.read);
  expect(await copy.read()).toBeUndefined();
  await keeper.keep(deviceKey("k1"));
  expect(await copy.read()).toBeUndefined();
  await copy.keep({ who: "one" });
  await copy.keep({ who: "one", may: ["sell"] });
  expect(await copy.read()).toEqual({ who: "one", may: ["sell"] });
  await copy.forget();
  expect(await copy.read()).toBeUndefined();
});

it("RF-SC-21: another sign-in does not open it, without a key none is kept, and «Salir» takes it", async () => {
  const { db, keeper } = await testDevice();
  const copy = createCopy(db, keeper.read);
  await copy.keep("nobody's");
  await keeper.keep(deviceKey("k1"));
  expect(await copy.read()).toBeUndefined();
  await copy.keep("k1's");
  await keeper.keep(deviceKey("k2"));
  expect(await copy.read()).toBeUndefined();
  await keeper.keep(deviceKey("k3"));
  await copy.keep("k3's");
  await keeper.forget();
  expect(await copy.read()).toBeUndefined();
});
