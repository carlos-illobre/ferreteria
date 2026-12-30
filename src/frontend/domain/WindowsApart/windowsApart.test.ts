// ADR-0006, RF-GE-02: a window in a file of its own: fetched before it is asked for, drawn once it comes, and, when it cannot
// come, closed with a notice, so the next tap tries again.
// @vitest-environment happy-dom
import { h, render, type ComponentType } from "preact";
import { beforeEach, expect, it, vi } from "vitest";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { windowsApart } from "./windowsApart";

const Camera: ComponentType<{ onClose: () => void }> = () => "Cámara";
const itself = (file: typeof Camera): typeof Camera => file;
const root = document.createElement("div");
const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 60));

beforeEach(() => {
  render(null, root);
  toastList.value = [];
});

it("ADR-0006: fetched ahead, it opens at once", async () => {
  const getWindow = vi.fn(async () => Camera);
  const Window = windowsApart.of(getWindow, itself);
  windowsApart.preload();
  await settle();
  render(h(Window, { onClose: vi.fn() }), root);
  expect(root.textContent).toBe("Cámara");
  await settle();
  expect(getWindow).toHaveBeenCalledOnce();
});

it("ADR-0006: opened before it came, it is drawn when it comes; closed meanwhile, nothing happens", async () => {
  const Window = windowsApart.of(async () => Camera, itself);
  render(h(Window, { onClose: vi.fn() }), root);
  expect(root.textContent).toBe("");
  await settle();
  expect(root.textContent).toBe("Cámara");
  let come: (got: typeof Camera) => void = () => undefined;
  const Late = windowsApart.of(
    () => new Promise<typeof Camera>((resolve) => (come = resolve as typeof come)),
    itself,
  );
  render(h(Late, { onClose: vi.fn() }), root);
  await settle();
  render(null, root);
  await settle();
  come(Camera);
  await settle();
  expect(root.textContent).toBe("");
});

it("RF-GE-02: without a connection it closes and says so; the next tap tries again", async () => {
  const getWindow = vi.fn(async () => Camera).mockRejectedValueOnce(new Error("no network"));
  const Window = windowsApart.of(getWindow, itself);
  const onClose = vi.fn();
  render(h(Window, { onClose }), root);
  await settle();
  expect(onClose).toHaveBeenCalledOnce();
  expect(lastToast()?.text).toBe("No se pudo abrir. Si hay internet, recargá la página.");
  render(null, root);
  render(h(Window, { onClose }), root);
  await settle();
  expect(root.textContent).toBe("Cámara");
});

it("RF-GE-02: one that fails ahead of time, or once closed, says nothing", async () => {
  let fail: (error: Error) => void = () => undefined;
  const Window = windowsApart.of(() => new Promise<typeof Camera>((_, reject) => (fail = reject)), itself);
  windowsApart.preload();
  fail(new Error("no network"));
  await settle();
  const onClose = vi.fn();
  render(h(Window, { onClose }), root);
  await settle();
  render(null, root);
  await settle();
  fail(new Error("no network"));
  await settle();
  expect(onClose).not.toHaveBeenCalled();
  expect(toastList.value).toEqual([]);
});
