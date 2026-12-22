// Tests only (ADR-0046): a page of «Lista | Tablero» without a browser: items with their place on screen, what scrolls
// them, and the animations played on them, for viewSwap.test.ts.

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FakeAnimation {
  frames: Keyframe[];
  options: KeyframeAnimationOptions;
  onfinish: (() => void) | null;
  oncancel: (() => void) | null;
}

export interface FakeElement {
  dataset: Record<string, string>;
  style: Record<string, string>;
  parentElement: FakeElement | null;
  // What getComputedStyle answers for its overflow-x.
  overflow: string;
  box: Box;
  animations: FakeAnimation[];
  isRemoved: boolean;
  removed: string[];
  getBoundingClientRect: () => DOMRect;
  animate: (frames: Keyframe[], options: KeyframeAnimationOptions) => FakeAnimation;
  cloneNode: () => FakeElement;
  removeAttribute: (name: string) => void;
  remove: () => void;
}

export const rectOf = ({ left, top, width, height }: Box): DOMRect =>
  ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;

export const fakeElement = (
  box: Box,
  data: Record<string, string> = {},
  parent: FakeElement | null = null,
): FakeElement => {
  const el: FakeElement = {
    dataset: data,
    style: {},
    parentElement: parent,
    overflow: "visible",
    box,
    animations: [],
    isRemoved: false,
    removed: [],
    getBoundingClientRect: () => rectOf(el.box),
    animate: (frames, options) => {
      const animation = { frames, options, onfinish: null, oncancel: null };
      el.animations.push(animation);
      return animation;
    },
    cloneNode: () => fakeElement(el.box, { ...el.dataset }),
    removeAttribute: (name) => el.removed.push(name),
    remove: () => {
      el.isRemoved = true;
    },
  };
  return el;
};

export interface FakeViewPage {
  // The [data-view-item] and the [data-view-pane] on the page.
  items: FakeElement[];
  panes: FakeElement[];
  // What was added to the page's body (the flying copies).
  appended: FakeElement[];
  body: FakeElement;
  // The browser's globals viewSwap reads, by name, for vi.stubGlobal.
  globals: Record<string, unknown>;
}

// A 1366 × 768 window (ADR-0009, the computer).
export const fakeViewPage = (): FakeViewPage => {
  const body = fakeElement({ left: 0, top: 0, width: 1366, height: 768 });
  const page: FakeViewPage = { items: [], panes: [], appended: [], body, globals: {} };
  page.globals = {
    innerWidth: 1366,
    innerHeight: 768,
    DOMRect: function FakeDOMRect(...[left = 0, top = 0, width = 0, height = 0]: number[]) {
      return rectOf({ left, top, width, height });
    },
    getComputedStyle: (el: FakeElement) => ({
      overflowX: el.overflow,
      overflowY: "visible",
      borderRadius: "16px",
    }),
    matchMedia: () => ({ matches: false }),
    document: {
      body: Object.assign(body, { appendChild: (el: FakeElement) => page.appended.push(el) }),
      documentElement: { dataset: {} },
      querySelectorAll: (selector: string) => (selector === "[data-view-item]" ? page.items : page.panes),
    },
  };
  return page;
};
