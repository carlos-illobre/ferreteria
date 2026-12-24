// Tests only (ADR-0046, ADR-0055 §3): a made-up element for the board's pieces, which Vitest runs in Node. It has
// a box, classes, attributes, children found by the few selectors the board uses, animations and listeners.
import { vi } from "vitest";
import { FakeAnimation, FakeRect } from "./boardBoxFixtures";

class FakeClassList extends Set<string> {
  contains(name: string): boolean {
    return this.has(name);
  }
  remove(...names: string[]): void {
    names.forEach((name) => this.delete(name));
  }
  toggle(name: string, isOn: boolean): void {
    if (isOn) this.add(name);
    else this.delete(name);
  }
}

export interface Listener {
  type: string;
  fn: (e: never) => void;
  capture: boolean;
}

// tag, .class and [attr] or [attr="value"], in that order: all the board asks for.
const SELECTOR = /^(\w+)?(?:\.([\w-]+))?(?:\[([\w-]+)(?:="([^"]*)")?\])?$/;

const hasAttr = (el: FakeElement, attr: string | undefined, value: string | undefined): boolean =>
  !attr || (value === undefined ? el.attributes.has(attr) : el.attributes.get(attr) === value);

const hasTagAndClass = (el: FakeElement, tag: string | undefined, cls: string | undefined): boolean =>
  (!tag || el.tagName === tag) && (!cls || el.classList.contains(cls));

const matchesOne = (el: FakeElement, selector: string): boolean => {
  const [, tag, cls, attr, value] = SELECTOR.exec(selector) as RegExpExecArray;
  return hasTagAndClass(el, tag, cls) && hasAttr(el, attr, value);
};

export class FakeElement {
  parentElement: FakeElement | null = null;
  children: FakeElement[] = [];
  style: Record<string, string> = {};
  classList = new FakeClassList();
  attributes = new Map<string, string>();
  box = new FakeRect();
  animations: FakeAnimation[] = [];
  listeners: Listener[] = [];
  offsetHeight = 0;
  offsetWidth = 0;
  offsetLeft = 0;
  clientWidth = 0;
  scrollWidth = 0;
  scrollTo = vi.fn();
  setPointerCapture = vi.fn();
  constructor(readonly tagName = "div") {}
  get dataset(): Record<string, string> {
    const data = [...this.attributes].filter(([name]) => name.startsWith("data-"));
    return Object.fromEntries(data.map(([name, value]) => [name.slice(5), value]));
  }
  set className(name: string) {
    this.classList = new FakeClassList([name]);
  }
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  getAttribute(name: string): string | undefined {
    return this.attributes.get(name);
  }
  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }
  removeAttribute(name: string): void {
    this.attributes.delete(name);
    if (name === "style") this.style = {};
  }
  toggleAttribute(name: string, isOn: boolean): void {
    if (isOn) this.setAttribute(name, "");
    else this.removeAttribute(name);
  }
  append(...kids: FakeElement[]): this {
    kids.forEach((kid) => this.appendChild(kid));
    return this;
  }
  appendChild(kid: FakeElement): void {
    kid.remove();
    kid.parentElement = this;
    this.children.push(kid);
  }
  prepend(kid: FakeElement): void {
    this.appendChild(kid);
    this.children.unshift(...this.children.splice(-1));
  }
  remove(): void {
    const parent = this.parentElement;
    if (parent) parent.children = parent.children.filter((kid) => kid !== this);
    this.parentElement = null;
  }
  cloneNode(): FakeElement {
    const copy = new FakeElement(this.tagName);
    this.attributes.forEach((value, name) => copy.setAttribute(name, value));
    copy.classList = new FakeClassList(this.classList);
    copy.box = this.box;
    return copy;
  }
  matches(selector: string): boolean {
    return selector.split(",").some((one) => matchesOne(this, one.trim()));
  }
  closest(selector: string): FakeElement | null {
    return this.matches(selector) ? this : (this.parentElement?.closest(selector) ?? null);
  }
  querySelectorAll(selector: string): FakeElement[] {
    const [, child] = /^:scope > (.*)$/.exec(selector) ?? [];
    if (child) return this.children.filter((kid) => kid.matches(child));
    return this.children.flatMap((kid) => [
      ...(kid.matches(selector) ? [kid] : []),
      ...kid.querySelectorAll(selector),
    ]);
  }
  querySelector(selector: string): FakeElement | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  getBoundingClientRect(): FakeRect {
    return this.box;
  }
  animate(keyframes: Keyframe[], options: KeyframeAnimationOptions): FakeAnimation {
    const animation = new FakeAnimation(keyframes, options);
    this.animations.push(animation);
    return animation;
  }
  getAnimations(): FakeAnimation[] {
    return this.animations.filter((animation) => !animation.isDone);
  }
  addEventListener(type: string, fn: (e: never) => void, capture: boolean): void {
    this.listeners.push({ type, fn, capture });
  }
  removeEventListener(type: string, fn: (e: never) => void, capture: boolean): void {
    this.listeners = this.listeners.filter((l) => l.type !== type || l.fn !== fn || l.capture !== capture);
  }
}
