// The linked phone as the camera of a product's photo for the computer (RF-IN-11, RF-US-04, ADR-0030 §2): only the
// photo of the ask in course is taken, and what the phone does with the asks it hears.
import { h, render } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as api from "./mocks/linkedPhoneApi";
import type { SentPhoto } from "./linkedPhoneApi";
import { nextPhotoAsk } from "./nextPhotoAsk";
import { usePhonePhoto, type PhonePhoto, type PhonePhotoOf } from "./usePhonePhoto";

vi.mock("./mocks/linkedPhoneApi", { spy: true });

const photo = new Blob(["photo"]);
let send = (sent: SentPhoto): void => void sent;
let tell = (isPhoneConnected: boolean): void => void isPhoneConnected;

type Ask = [string, string | null];
const asks = (): Ask[] => vi.mocked(api.askProductPhoto).mock.calls;
const isEnd = ([, productId]: Ask): boolean => productId === null;

// The computer's window, waiting: what it last gave, and how to change what it is given.
const waiting = (
  of: Partial<PhonePhotoOf> = {},
): { last: () => PhonePhoto; show: (next: Partial<PhonePhotoOf>) => void; close: () => Promise<void> } => {
  const ran: PhonePhoto[] = [];
  const root = {} as Element;
  const Probe = (props: PhonePhotoOf): null => {
    ran.push(usePhonePhoto(props));
    return null;
  };
  const show = (next: Partial<PhonePhotoOf>): void =>
    render(h(Probe, { productId: "hammer", isWanted: true, onPhoto: () => undefined, ...of, ...next }), root);
  // Each ask made ends a moment after the window closes, once however many times it went.
  const close = async (): Promise<void> => {
    render(null, root);
    const made = new Set(asks().map(([id]) => id));
    await vi.waitFor(() => expect(asks().filter(isEnd)).toHaveLength(made.size));
  };
  show({});
  return { last: () => ran.at(-1) as PhonePhoto, show, close };
};

const lastAsk = async (count: number): Promise<string> => {
  await vi.waitFor(() => expect(asks()).toHaveLength(count));
  return asks().at(-1)?.[0] ?? "";
};

const listen = (): void => {
  vi.mocked(api.askProductPhoto).mockResolvedValue(undefined);
  vi.mocked(api.listenProductPhoto).mockImplementation((listener) => {
    send = listener;
    return () => undefined;
  });
  vi.mocked(api.listenPresence).mockImplementation((listener) => {
    tell = (isPhoneConnected) => listener({ isPhoneConnected, isComputerConnected: true });
    // A state: the last one comes at once.
    tell(true);
    return () => undefined;
  });
};

afterEach(() => void vi.resetAllMocks());

describe("the computer waiting for the phone's photo", () => {
  it("RF-IN-11: it takes the photo of its own ask, never another's, and ends the ask when it closes", async () => {
    listen();
    const taken: Blob[] = [];
    const wait = waiting({ onPhoto: (sent) => taken.push(sent) });
    const id = await lastAsk(1);
    send({ id: "another", photo: new Blob(["other"]) });
    expect(taken).toEqual([]);
    send({ id, photo });
    expect(taken).toEqual([photo]);
    await wait.close();
    expect(asks()).toEqual([
      [id, "hammer"],
      [id, null],
    ]);
  });

  it("RF-IN-11: for another product it is another ask", async () => {
    listen();
    const wait = waiting();
    const first = await lastAsk(1);
    wait.show({ productId: "saw" });
    await vi.waitFor(() => expect(asks()).toHaveLength(3));
    const saw = asks().find(([, productId]) => productId === "saw");
    expect(saw?.[0]).not.toBe(first);
    await wait.close();
  });

  it("RF-IN-11: the phone's camera closed without a photo is told, and it can be asked again", async () => {
    listen();
    const wait = waiting();
    const id = await lastAsk(1);
    send({ id, photo: null });
    await vi.waitFor(() => expect(wait.last().step).toBe("closed"));
    wait.last().askAgain();
    await vi.waitFor(() => expect(wait.last().step).toBe("waiting"));
    await vi.waitFor(() => expect(asks().filter(([, productId]) => productId === "hammer")).toHaveLength(2));
    await wait.close();
  });

  it("RF-IN-11 ADR-0030 §3: a channel that opens asks the same again, and so does «Pedirla de nuevo»; not once closed on the phone", async () => {
    listen();
    const wait = waiting();
    const id = await lastAsk(1);
    tell(false);
    expect(asks()).toHaveLength(1);
    tell(true);
    wait.last().askAgain();
    expect(asks()).toEqual([
      [id, "hammer"],
      [id, "hammer"],
      [id, "hammer"],
    ]);
    send({ id, photo: null });
    tell(true);
    expect(asks()).toHaveLength(3);
    await wait.close();
  });

  it("RF-GE-02: the phone's camera that could not be asked to open is told", async () => {
    listen();
    vi.mocked(api.askProductPhoto).mockRejectedValue(new Error("offline"));
    const wait = waiting();
    await vi.waitFor(() => expect(wait.last().step).toBe("failed"));
    await wait.close();
  });

  it("RF-IN-11: not waiting, it asks nothing", async () => {
    listen();
    const wait = waiting({ isWanted: false });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(asks()).toEqual([]);
    await wait.close();
  });
});

describe("what the phone's camera is open for", () => {
  const hammer = { id: "1", productName: "Martillo" };

  it("RF-IN-11: an ask opens it, a newer one takes its place and only its own end closes it", () => {
    const saw = { id: "2", productName: "Serrucho" };
    expect(nextPhotoAsk(null, hammer)).toEqual(hammer);
    expect(nextPhotoAsk(hammer, saw)).toEqual(saw);
    expect(nextPhotoAsk(saw, { id: "1", productName: null })).toBe(saw);
    expect(nextPhotoAsk(saw, { id: "2", productName: null })).toBeNull();
    expect(nextPhotoAsk(null, { id: "2", productName: null })).toBeNull();
  });
});
