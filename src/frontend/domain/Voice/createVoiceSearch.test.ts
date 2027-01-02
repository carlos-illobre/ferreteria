// RF-VE-21 ADR-0066 §3: from the tap on the microphone to the search, with the finder's own way of searching.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { products } from "../mocks/products";
import { matches } from "../ProductFinder/searchProducts";
import { wordsOf } from "../ProductFinder/typedWord";
import { createVoiceSearch, type VoiceSearch, type VoiceSearchHost } from "./createVoiceSearch";
import { type FakeRecognition, fakeRecognitions } from "./fakeRecognitionFixtures";

let made: FakeRecognition[];
let voice: VoiceSearch;
const finder = {
  finds: (query: string): boolean => products.some((product) => matches(product, wordsOf(query))),
  onWords: vi.fn<VoiceSearchHost["onWords"]>(),
  onSearch: vi.fn<VoiceSearchHost["onSearch"]>(),
  onOver: vi.fn<VoiceSearchHost["onOver"]>(),
};
const last = (): FakeRecognition => made.at(-1) as FakeRecognition;
// said: the ways the dictation understood it.
const say = async (...said: string[]): Promise<void> => {
  voice.toggle();
  last().onstart?.();
  last().hears(said);
  last().onend?.();
  await isOver();
};
const isOver = (): Promise<void> => vi.waitFor(() => expect(voice.state.value).toBe("off"));

beforeEach(() => {
  vi.stubGlobal("navigator", { onLine: true });
  made = fakeRecognitions();
  vi.clearAllMocks();
  toastList.value = [];
  voice = createVoiceSearch(() => finder);
});
afterEach(() => vi.unstubAllGlobals());

describe("createVoiceSearch", () => {
  it("RF-VE-21: never by itself; a tap listens, the box shows the words, and at the end it searches", async () => {
    expect([made.length, voice.state.value]).toEqual([0, "off"]);
    voice.toggle();
    expect(voice.state.value).toBe("asking");
    last().onstart?.();
    expect(voice.state.value).toBe("listening");
    last().hears(["silicona"]);
    expect(finder.onSearch).not.toHaveBeenCalled();
    last().hears(["silicona doscientos ochenta mililitros"]);
    last().onend?.();
    // What was said stays in the box while it is looked for.
    expect([voice.state.value, finder.onWords.mock.lastCall?.[0]]).toEqual([
      "searching",
      "silicona doscientos ochenta mililitros",
    ]);
    await isOver();
    expect(finder.onWords.mock.calls.map(([words]) => words)).toEqual([
      "",
      "silicona",
      "silicona doscientos ochenta mililitros",
      null,
    ]);
    expect(finder.onSearch).toHaveBeenCalledExactlyOnceWith("silicona 280 ml");
    expect(voice.state.value).toBe("off");
  });

  it.each([
    [["cinta tres eme azul veinte metros"], "cinta 3M azul 20 m"],
    [["disco de ciento quince por un milímetro"], "disco 115 x 1 mm"],
    // Said as in inches; the catalog writes it with a comma.
    [["cable dos y medio"], "cable 2,5"],
    [["adhesivos de contacto"], "adhesivos contacto"],
    // The second way it was understood.
    [["filicona acética", "silicona acética"], "silicona acética"],
    // Nothing has it: what was understood first stays to be corrected.
    [["martillo bolita", "martillo bolitas"], "martillo bolita"],
  ])("RF-VE-21: %j searches «%s»", async (said, query) => {
    await say(...said);
    expect(finder.onSearch).toHaveBeenCalledExactlyOnceWith(query);
  });

  it("RF-VE-21: another tap ends it with what was said; dropped, it searches nothing", () => {
    voice.toggle();
    last().onstart?.();
    voice.toggle();
    expect(last().stop).toHaveBeenCalledOnce();
    voice.drop();
    expect([last().abort.mock.calls.length, voice.state.value]).toEqual([1, "off"]);
    expect([finder.onSearch.mock.calls, toastList.value]).toEqual([[], []]);
    voice.drop();
    expect(made).toHaveLength(1);
  });

  it("RF-VE-21 RF-TE-13: ending it never starts it: an Enter that comes as the dictation ends", async () => {
    voice.finish();
    expect(made).toHaveLength(0);
    voice.toggle();
    last().onstart?.();
    voice.finish();
    expect(last().stop).toHaveBeenCalledOnce();
    last().hears(["silicona"]);
    last().onend?.();
    // Searching: neither Enter nor a late tap listens again.
    voice.finish();
    voice.toggle();
    await isOver();
    voice.finish();
    expect([made.length, finder.onSearch.mock.calls]).toEqual([1, [["silicona"]]]);
    // Whoever watches the box knows it ended by itself.
    expect(finder.onOver).toHaveBeenCalledOnce();
  });

  it("RF-VE-21: dropped while it searches, nothing is searched and the box goes back", async () => {
    voice.toggle();
    last().onstart?.();
    last().hears(["silicona"]);
    last().onend?.();
    voice.drop();
    expect([voice.state.value, finder.onWords.mock.lastCall]).toEqual(["off", [null]]);
    await new Promise((done) => setTimeout(done, 20));
    expect([finder.onSearch.mock.calls, finder.onOver.mock.calls]).toEqual([[], []]);
  });

  it.each([
    ["no-speech", "No te escuché. Tocá el micrófono y probá de nuevo."],
    ["network", "No se pudo escuchar. Probá de nuevo o escribí lo que buscás."],
  ])("RF-VE-21: «%s» is told, and what was typed stays", (error, text) => {
    voice.toggle();
    last().fails(error);
    expect(lastToast()?.text).toBe(text);
    expect(finder.onWords).toHaveBeenLastCalledWith(null);
    expect([finder.onSearch.mock.calls, voice.barred.value]).toEqual([[], null]);
  });

  it("RF-VE-21: the network gone is told; «buscá», and nothing else, is silence", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    voice.toggle();
    last().fails("network");
    expect(lastToast()?.text).toBe("Sin internet no se puede buscar por voz. Escribí lo que buscás.");
    await say("buscá");
    expect(lastToast()?.text).toBe("No te escuché. Tocá el micrófono y probá de nuevo.");
    expect(finder.onSearch).not.toHaveBeenCalled();
  });

  it.each([
    ["not-allowed", "blocked"],
    ["audio-capture", "missing"],
  ])(
    "RF-VE-21 RF-GE-06: «%s» opens its window; trying again closes it, and so does closing it",
    (error, why) => {
      voice.toggle();
      last().fails(error);
      expect([voice.barred.value, toastList.value]).toEqual([why, []]);
      voice.toggle();
      expect([voice.barred.value, voice.state.value]).toEqual([null, "asking"]);
      last().fails(error);
      voice.closeBarred();
      expect(voice.barred.value).toBeNull();
    },
  );
});
