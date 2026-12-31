// RF-EM-04: drawing over a picture: what each press, move and release does with the tool chosen, and the text being written. In the picture's
// own dots; nothing here knows of the page.
import { computed, type ReadonlySignal, type Signal, signal } from "@preact/signals";
import { type Drawing, drawings, type PictureMark, type PictureSpot, type TextMark } from "./drawing";
import { type Gesture, type MarkingSetup, markGestures, type MarkTool, type Press } from "./markGestures";

export interface Marking {
  tool: ReadonlySignal<MarkTool>;
  // What is seen: with the one being drawn, moved or written.
  shown: ReadonlySignal<readonly PictureMark[]>;
  // The text with the cursor in it.
  writing: ReadonlySignal<TextMark | null>;
  choose: (tool: MarkTool) => void;
  down: (press: Press) => void;
  move: (spots: readonly PictureSpot[]) => void;
  up: () => void;
  // The browser took the finger away: nothing is drawn.
  cancel: () => void;
  write: (text: string) => void;
  leaveText: () => void;
  undo: () => void;
  clear: () => void;
}

// The one on its way: as it is now, and the one in the drawing it takes the place of.
interface Going {
  mark: PictureMark;
  of: TextMark | null;
  isWritten: boolean;
}

// What is seen, with the one on its way in its place.
const withGoing = ({ marks }: Drawing, going: Going | null): readonly PictureMark[] => {
  if (!going) return marks;
  const { of, mark } = going;
  return of ? marks.map((each) => (each === of ? mark : each)) : [...marks, mark];
};
const writtenIn = (going: Going | null): TextMark | null =>
  going?.isWritten && going.mark.kind === "text" ? going.mark : null;

// The drawing with a text as it was left; with nothing written, it goes.
const withText = (drawing: Drawing, { of, mark }: Going, text: string): Drawing => {
  const left = text ? ({ ...mark, text } as TextMark) : null;
  if (of) return of.text === text ? drawing : drawings.change(drawing, of, left);
  return left ? drawings.add(drawing, left) : drawing;
};

// The press that goes on, and what is made of it when it ends.
const createHand = (setup: MarkingSetup, going: Signal<Going | null>) => {
  const { drawing } = setup;
  const gestures = markGestures(setup);
  let gesture: Gesture | null = null;
  const ends = {
    keep: ({ of, mark }: Going): void => {
      drawing.value = of ? drawings.change(drawing.peek(), of, mark) : drawings.add(drawing.peek(), mark);
      going.value = null;
    },
    drop: (): void => void (going.value = null),
    write: (now: Going): void => void (going.value = { ...now, isWritten: true }),
  };
  return {
    press: (tool: MarkTool, press: Press): void => {
      gesture = gestures[tool](press);
      going.value = { ...gesture.start, isWritten: false };
    },
    move: (spots: readonly PictureSpot[]): void => {
      const now = going.peek();
      if (gesture && now) going.value = { ...now, mark: gesture.move(spots) };
    },
    up: (): void => {
      const now = going.peek();
      if (gesture && now) ends[gesture.end()](now);
      gesture = null;
    },
    cancel: (): void => {
      if (gesture) going.value = null;
      gesture = null;
    },
  };
};

export const createMarking = (setup: MarkingSetup): Marking => {
  const { drawing } = setup;
  const tool = signal<MarkTool>("line");
  const going = signal<Going | null>(null);
  const writing = computed(() => writtenIn(going.value));
  const hand = createHand(setup, going);
  const leaveText = (): void => {
    const [now, text] = [going.peek(), writing.peek()?.text.trim()];
    if (!now || text === undefined) return;
    going.value = null;
    drawing.value = withText(drawing.peek(), now, text);
  };
  const change = (next: (now: Drawing) => Drawing) => (): void => {
    leaveText();
    drawing.value = next(drawing.peek());
  };
  return {
    tool,
    writing,
    shown: computed(() => withGoing(drawing.value, going.value)),
    choose: (next) => {
      leaveText();
      tool.value = next;
    },
    // A touch outside only leaves the text.
    down: (press) => (writing.peek() ? leaveText() : hand.press(tool.peek(), press)),
    move: hand.move,
    up: hand.up,
    cancel: hand.cancel,
    write: (text) => {
      const [now, mark] = [going.peek(), writing.peek()];
      if (now && mark) going.value = { ...now, mark: { ...mark, text } };
    },
    leaveText,
    undo: change(drawings.undo),
    clear: change(drawings.clear),
  };
};
