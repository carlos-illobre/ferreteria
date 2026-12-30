// RF-CF-27: with the key changed, the anomaly of the one about to expire closes: the menu's number is asked again.
import { afterEach, expect, it, vi } from "vitest";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { asking } from "./secretsTestStore";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
  openAnomalyCount.value = 0;
});

it("RF-CF-27: a key kept brings the menu's number; not answered, it stays", async () => {
  openAnomalyCount.value = 3;
  vi.mocked(api.getOpenAnomalyCount).mockResolvedValueOnce(2);
  await (await asking("load")).save("github_pat_inventado1234");
  await vi.waitFor(() => expect(openAnomalyCount.value).toBe(2));
  vi.mocked(api.getOpenAnomalyCount).mockRejectedValueOnce(new Error("down"));
  await (await asking("delete", "default")).remove();
  await vi.waitFor(() => expect(api.getOpenAnomalyCount).toHaveBeenCalledTimes(2));
  expect(openAnomalyCount.value).toBe(2);
});
