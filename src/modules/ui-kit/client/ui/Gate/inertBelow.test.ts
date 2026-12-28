// RF-US-10 RF-US-29 (S11 UI-11b): under a gate that cannot be closed (the expired session, confirming who acts) nothing
// can be used: neither what was on the page nor a window that opens a moment later.
// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { inertBelow } from "./inertBelow";

const add = (): HTMLElement => document.body.appendChild(document.createElement("div"));
const seen = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

afterEach(() => document.body.replaceChildren());

describe("inertBelow", () => {
  it("S11 UI-11b: holds what is there and what is added while it is up, and gives it all back", async () => {
    const [app, gate] = [add(), add()];
    const letGo = inertBelow([gate]);
    const late = add();
    await seen();
    expect([app.inert, gate.inert, late.inert]).toEqual([true, false, true]);
    letGo();
    expect([app.inert, late.inert]).toEqual([false, false]);
    const after = add();
    await seen();
    expect(after.inert).toBe(false);
  });

  it("what was inert before stays so (the copy of a window on its way out)", () => {
    const [copy, gate] = [add(), add()];
    copy.inert = true;
    document.body.append(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
    inertBelow([gate])();
    expect(copy.inert).toBe(true);
  });

  it("with two gates only the one on top can be used, whichever goes first", () => {
    const [app, confirm, session] = [add(), add(), add()];
    const letConfirmGo = inertBelow([confirm]);
    const letSessionGo = inertBelow([session]);
    expect([app.inert, confirm.inert, session.inert]).toEqual([true, true, false]);
    letConfirmGo();
    expect([app.inert, session.inert]).toEqual([true, false]);
    letSessionGo();
    expect([app.inert, confirm.inert]).toEqual([false, false]);
  });
});
