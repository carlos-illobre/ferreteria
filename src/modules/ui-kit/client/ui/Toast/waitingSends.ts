// ADR-0027 §3: the operations of sendWithUndo not saved yet: waiting for their 5 s, or on their way. The host sends the
// waiting ones at once when the page is hidden (it may be closing) or the person leaves (sendWaiting), and drops them
// when what they would send is no longer the person's (dropWaiting).
export interface WaitingSend {
  // Sends it now, without its «Deshacer»; settles once it was saved, failed (and said so) or was not confirmed.
  send: () => Promise<void>;
  // Takes it away unsent, with its «Deshacer», without touching the screen.
  drop: () => void;
  // Where it was done (toastSettings.placeOf, S5 UI-1).
  place: string;
  // As in Unsaved.
  id: string;
  text: string;
  kind?: string | undefined;
}

// Something not saved, as its notice says it; kind, the host's word for what it is (a sale).
export interface Unsaved {
  id: string;
  text: string;
  kind?: string | undefined;
  // It was not saved; nobody knows (S11 NEW-20); it is on its way.
  state: "failed" | "unsure" | "waiting";
}

export interface SendingNow extends Omit<Unsaved, "state"> {
  // Settles as send does.
  settled: Promise<void>;
}

export const waitingSends = new Set<WaitingSend>();
export const sendingNow = new Set<SendingNow>();
