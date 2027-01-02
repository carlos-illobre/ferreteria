// The notices of the sheets on their way, on any other screen (CU-04, RF-LP-21).
import { afterEach, expect, it, vi } from "vitest";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { sheetNotices } from "./sheetNotices";

afterEach(() => (toastList.value = []));

const asks = {
  ...{ sheetId: "s1", step: "question" as const },
  notice: { text: "Una pregunta sobre la planilla «x.xlsx»", action: "Contestar" },
};

it("RF-LP-21: says it once, and its button goes to the question", () => {
  const go = vi.fn();
  const tell = sheetNotices(go);
  tell(asks, "/sell");
  tell(asks, "/sell");
  expect(toastList.value).toHaveLength(1);
  lastToast()?.action?.onClick();
  expect(go).toHaveBeenCalledWith("/lists/path/s1");
  tell(
    { ...asks, step: "imported", notice: { text: "Se importó la planilla «x.xlsx»", action: "Ver" } },
    "/sell",
  );
  expect(toastList.value).toHaveLength(2);
});

it("RF-LP-21: nothing where it is seen already, nor when there is nothing to say", () => {
  const tell = sheetNotices(vi.fn());
  tell(asks, "/lists");
  tell({ ...asks, sheetId: "s2" }, "/lists/path/s2");
  tell({ ...asks, sheetId: "s3", notice: null }, "/sell");
  expect(toastList.value).toEqual([]);
});
