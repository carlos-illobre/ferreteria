// Tests only (ADR-0046, ADR-0055 §3): the boxes and animations of the board's made-up elements in Node.

// The part of DOMRect the board reads.
export class FakeRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  constructor(...box: number[]) {
    const [left = 0, top = 0, width = 0, height = 0] = box;
    this.left = left;
    this.top = top;
    this.width = width;
    this.height = height;
  }
  get right(): number {
    return this.left + this.width;
  }
  get bottom(): number {
    return this.top + this.height;
  }
}

export class FakeAnimation {
  onfinish: (() => void) | null = null;
  oncancel: (() => void) | null = null;
  isDone = false;
  constructor(
    readonly keyframes: Keyframe[],
    readonly options: KeyframeAnimationOptions,
  ) {}
  finish(): void {
    this.isDone = true;
    this.onfinish?.();
  }
  cancel(): void {
    this.isDone = true;
    this.oncancel?.();
  }
}
