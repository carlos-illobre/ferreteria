// The linked phone as the camera of the computer (RF-GE-19, RF-US-04, ADR-0030 §2 §3): only the photo of the ask in course
// is taken and an ask that ended stays ended.
import { h, render } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AskPhoto } from "@shared/phonePhoto/types";
import * as api from "./mocks/linkedPhoneApi";
import type { SentPhoto } from "./linkedPhoneApi";
import { usePhonePhoto, type PhonePhoto, type PhonePhotoOf } from "./usePhonePhoto";

vi.mock("./mocks/linkedPhoneApi", { spy: true });

const photo = new Blob(["photo"]);
const hammer = { purpose: "product", productId: "hammer" } as const;
let send = (sent: SentPhoto): void => void sent;
let tell = (isPhoneConnected: boolean): void => void isPhoneConnected;

const asks = (): AskPhoto[] => vi.mocked(api.askPhonePhoto).mock.calls.map(([ask]) => ask);
const isEnd = ({ isOpen }: AskPhoto): boolean => !isOpen;

interface Waiting {
  last: () => PhonePhoto;
  show: (next: Partial<PhonePhotoOf>) => void;
  close: () => Promise<void>;
}

// The computer's window, waiting: what it last gave, and how to change what it is given.
const waiting = (of: Partial<PhonePhotoOf> = {}): Waiting => {
  const ran: PhonePhoto[] = [];
  const root = {} as Element;
  const Probe = (props: PhonePhotoOf): null => {
    ran.push(usePhonePhoto(props));
    return null;
  };
  const base: PhonePhotoOf = { ...hammer, isWanted: true, onPhoto: () => undefined, ...of };
  const show = (next: Partial<PhonePhotoOf>): void => render(h(Probe, { ...base, ...next }), root);
  // Each ask made ends a moment after the window closes, once however many times it went.
  const close = async (): Promise<void> => {
    render(null, root);
    const made = new Set(asks().map(({ id }) => id));
    await vi.waitFor(() => expect(asks().filter(isEnd)).toHaveLength(made.size));
  };
  show({});
  return { last: () => ran.at(-1) as PhonePhoto, show, close };
};

const lastAsk = async (count: number): Promise<string> => {
  await vi.waitFor(() => expect(asks()).toHaveLength(count));
  return asks().at(-1)?.id ?? "";
};

const listen = (): void => {
  vi.mocked(api.askPhonePhoto).mockResolvedValue(undefined);
  vi.mocked(api.listenPhonePhoto).mockImplementation((listener) => {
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
  it("RF-GE-19: it takes the photo of its own ask, never another's nor of something else, and ends it when it closes", async () => {
    listen();
    const taken: Blob[] = [];
    const wait = waiting({ onPhoto: (sent) => taken.push(sent) });
    const id = await lastAsk(1);
    send({ id: "another", purpose: "product", photo });
    send({ id, purpose: "invoice", photo });
    expect(taken).toEqual([]);
    send({ id, purpose: "product", photo });
    expect(taken).toEqual([photo]);
    await wait.close();
    expect(asks()).toEqual([
      { ...hammer, id, isOpen: true },
      { ...hammer, id, isOpen: false },
    ]);
  });

  it("RF-GE-19: for another product, or another document, it is another ask", async () => {
    listen();
    const wait = waiting();
    const first = await lastAsk(1);
    wait.show({ purpose: "invoice", productId: null });
    await vi.waitFor(() => expect(asks()).toHaveLength(3));
    expect(asks().find(({ purpose }) => purpose === "invoice")?.id).not.toBe(first);
    await wait.close();
  });

  it("RF-GE-19: the phone's camera closed without a photo is told, and it can be asked again", async () => {
    listen();
    const wait = waiting();
    const id = await lastAsk(1);
    send({ id, purpose: "product", photo: null });
    await vi.waitFor(() => expect(wait.last().step).toBe("closed"));
    wait.last().askAgain();
    await vi.waitFor(() => expect(wait.last().step).toBe("waiting"));
    await vi.waitFor(() => expect(asks().filter(({ isOpen }) => isOpen)).toHaveLength(2));
    await wait.close();
  });

  it("ADR-0030 §3: a channel that opens asks the same again, and so does «Pedirla de nuevo»; not once closed on the phone", async () => {
    listen();
    const wait = waiting();
    const id = await lastAsk(1);
    tell(false);
    expect(asks()).toHaveLength(1);
    tell(true);
    wait.last().askAgain();
    expect(asks()).toEqual(Array(3).fill({ ...hammer, id, isOpen: true }));
    send({ id, purpose: "product", photo: null });
    tell(true);
    expect(asks()).toHaveLength(3);
    await wait.close();
  });

  it("RF-GE-02: the phone's camera that could not be asked to open is told", async () => {
    listen();
    vi.mocked(api.askPhonePhoto).mockRejectedValue(new Error("offline"));
    const wait = waiting();
    await vi.waitFor(() => expect(wait.last().step).toBe("failed"));
    await wait.close();
  });

  it("RF-GE-19: not waiting, it asks nothing", async () => {
    listen();
    const wait = waiting({ isWanted: false });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(asks()).toEqual([]);
    await wait.close();
  });
});

describe("an ask that ended", () => {
  it("RF-GE-19: the end waits for every ask made, also a slow first one, or the phone's camera would open again", async () => {
    listen();
    let arrive = (): void => undefined;
    vi.mocked(api.askPhonePhoto).mockReturnValueOnce(new Promise((resolve) => (arrive = resolve)));
    const wait = waiting();
    await lastAsk(1);
    wait.last().askAgain();
    const closed = wait.close();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(asks().filter(isEnd)).toEqual([]);
    arrive();
    await closed;
    expect(asks().filter(isEnd)).toHaveLength(1);
  });
});
