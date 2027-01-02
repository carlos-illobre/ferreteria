// RF-VE-21 RNF-11: trying the ways to write what was said never freezes the page.
import { afterEach, expect, it, vi } from "vitest";
import { firstFound } from "./firstFound";

const ways = Array.from({ length: 41 }, (_, at) => `way ${at}`);
afterEach(() => void vi.restoreAllMocks());

it("RF-VE-21: the first one that finds something, and nothing after it is tried", async () => {
  const finds = vi.fn((query: string) => query === "way 2");
  await expect(firstFound(ways, { finds, isDropped: () => false })).resolves.toBe("way 2");
  expect(finds).toHaveBeenCalledTimes(3);
});

it("RF-VE-21: between two tries the page draws and hears", async () => {
  const order: string[] = [];
  const finds = (query: string): boolean => {
    order.push(query);
    setTimeout(() => order.push("page"));
    return query === "way 1";
  };
  await firstFound(ways, { finds, isDropped: () => false });
  expect(order.slice(0, 3)).toEqual(["way 0", "page", "way 1"]);
});

it("RF-VE-21: with nothing found it gives up after some tries, or some time: the likeliest first stays", async () => {
  const finds = vi.fn(() => false);
  await expect(firstFound(ways, { finds, isDropped: () => false })).resolves.toBe("way 0");
  expect(finds).toHaveBeenCalledTimes(20);
  // A slow phone: each try takes 300 ms.
  let now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const slow = vi.fn(() => {
    now += 300;
    return false;
  });
  await firstFound(ways, { finds: slow, isDropped: () => false });
  expect(slow).toHaveBeenCalledTimes(3);
});

it("RF-VE-21: dropped, it stops and gives nothing; neither with nothing to try", async () => {
  let isDropped = false;
  const finds = vi.fn(() => {
    isDropped = true;
    return false;
  });
  await expect(firstFound(ways, { finds, isDropped: () => isDropped })).resolves.toBeNull();
  expect(finds).toHaveBeenCalledOnce();
  await expect(firstFound([], { finds, isDropped: () => false })).resolves.toBeNull();
});
