// RF-US-31: an account taken away while its device is open: it forgets everything first and leaves once, however many
// times it hears it.
import { beforeEach, expect, it, vi } from "vitest";
import { isTopPage } from "@lib/frame/isTopPage";
import { forgetWork } from "./personsWork";
import { createRemovedAccount } from "./removedAccount";

vi.mock("@lib/frame/isTopPage");
vi.mock("./personsWork", () => ({ forgetWork: vi.fn() }));

const toIngreso = vi.fn();
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(isTopPage).mockReturnValue(true);
});

it("heard from the channel and from the requests, it opens Ingreso once, with everything forgotten", async () => {
  const forgotten = { done: (): void => undefined };
  vi.mocked(forgetWork).mockReturnValue(new Promise<void>((done) => (forgotten.done = () => done())));
  const removed = createRemovedAccount(toIngreso);
  const heard = [removed.leave(), removed.leave()];
  expect(toIngreso).not.toHaveBeenCalled();
  forgotten.done();
  await Promise.all([...heard, removed.leave()]);
  expect(toIngreso).toHaveBeenCalledOnce();
});

it("somebody else in on the same page may be taken away too", async () => {
  const removed = createRemovedAccount(toIngreso);
  await removed.leave();
  removed.signedIn();
  await removed.leave();
  expect(toIngreso).toHaveBeenCalledTimes(2);
});

it("the sample phone inside Ingreso stays where it is", async () => {
  vi.mocked(isTopPage).mockReturnValue(false);
  await createRemovedAccount(toIngreso).leave();
  expect(forgetWork).toHaveBeenCalledOnce();
  expect(toIngreso).not.toHaveBeenCalled();
});
