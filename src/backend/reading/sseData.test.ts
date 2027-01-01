// ADR-0034 §9: the events of a stream, cut anywhere, also inside a letter; and its bound (RNF-30).
import { expect, it, vi } from "vitest";
import { mostStreamBytes, sseData } from "./sseData";

const bodyOf = (chunks: Uint8Array[]): ReadableStream<Uint8Array> =>
  new ReadableStream({
    start: (controller) => {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });

const dataOf = async (chunks: Uint8Array[], onChunk = (): void => undefined): Promise<string[]> => {
  const found: string[] = [];
  for await (const data of sseData(bodyOf(chunks), onChunk)) found.push(data);
  return found;
};

const stream = [
  ": hola",
  "",
  "event: uno",
  'data: {"t":"Ñandú 😀"}',
  "",
  "data:a",
  "data: b",
  "id: 3",
  "",
  "data: cut",
];

it.each([
  ["\n", "\n"],
  ["\r\n", "\r\n"],
  ["\r", "\r"],
])("ADR-0034 §9: with %j, cut in two at every byte", async (_, end) => {
  const bytes = new TextEncoder().encode(stream.join(end));
  for (let at = 0; at <= bytes.length; at += 1)
    expect(await dataOf([bytes.slice(0, at), bytes.slice(at)])).toEqual(['{"t":"Ñandú 😀"}', "a\nb"]);
});

it("ADR-0034 §5: every chunk is heard, though it says nothing", async () => {
  const heard = vi.fn();
  expect(await dataOf([new Uint8Array([58]), new Uint8Array([10])], heard)).toEqual([]);
  expect(heard).toHaveBeenCalledTimes(2);
});

it("RNF-30: a stream without an end is left", async () => {
  await expect(dataOf([new Uint8Array(mostStreamBytes), new Uint8Array(1)])).rejects.toThrow("too long");
});
