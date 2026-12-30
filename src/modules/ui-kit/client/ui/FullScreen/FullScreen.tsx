// RF-GE-18: a document over the whole window, in the browser's full screen if there is one: its pages one under the other, as wide as fits.
// Esc, «Cerrar», the phone's back or another double click close it. The one piece for it: each screen gives its pages.
import { type ComponentChildren, createPortal, type JSX, type RefObject } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { Button } from "../Button/Button";
import { useLayer } from "../useLayer/useLayer";
import { useViewport } from "../useViewport/useViewport";
import { backCloses } from "./backCloses";
import { fillScreen } from "./fillScreen";
import { type PinchBoxes, usePinch } from "./usePinch";
import { useDoubleTap } from "./useDoubleTap";
import { useSeenWidth } from "./useSeenWidth";
import styles from "./FullScreen.module.css";

export interface FullScreenProps {
  // Read aloud, and said of each page.
  name: string;
  // The addresses of their pictures.
  pages: readonly string[];
  // Before «Cerrar».
  tools?: ComponentChildren;
  pageClass?: string | undefined;
  // How wide the pages are seen, in the screen's own dots, each time it changes: to draw them again at that size.
  onWidth?: (dots: number) => void;
  onClose: () => void;
}

// ADR-0009: the computer's view starts here. A small window that grew over it would change to that view, and close this one.
const phoneMost = 899;

const useWholeScreen = (onClose: () => void): void => {
  const isPhone = useViewport().isPhone;
  useLayoutEffect(() => {
    if (isPhone.peek() !== screen.width <= phoneMost) return undefined;
    return fillScreen(onClose);
  }, []);
};

// The cursor on the document, so the arrows and Page Down move it, and back where it was on closing.
const useCursor = (box: RefObject<HTMLElement | null>): void => {
  const [previous] = useState(() => document.activeElement as HTMLElement | null);
  useLayoutEffect(() => {
    box.current?.focus();
    return () => previous?.focus({ preventScroll: true });
  }, []);
};

// With the cursor on it the arrows scroll the document: nobody else takes them, to walk the buttons.
const keepArrows = (event: KeyboardEvent): void => {
  if (event.key.startsWith("Arrow")) event.stopPropagation();
};

const Pages = ({ name, pages, pageClass = "" }: FullScreenProps): JSX.Element => (
  <>
    {pages.map((page, at) => (
      <img
        key={at}
        class={`${styles.page} ${pageClass}`}
        src={page}
        alt={`${name}, hoja ${at + 1} de ${pages.length}`}
      />
    ))}
  </>
);

export const FullScreen = (props: FullScreenProps): JSX.Element => {
  const { name, tools, onWidth, onClose } = props;
  const boxes: PinchBoxes = { box: useRef(null), paper: useRef(null) };
  // RF-US-10: what it shows may be private: an expired session closes it.
  useLayer(onClose, { isClosedByGate: true });
  useLayoutEffect(() => backCloses(onClose), []);
  useWholeScreen(onClose);
  useCursor(boxes.box);
  usePinch(boxes);
  const close = useDoubleTap(onClose);
  useSeenWidth(boxes, onWidth);
  return createPortal(
    <div class={styles.layer} role="dialog" aria-modal="true" aria-label={name}>
      <div class={styles.bar}>
        {tools}
        <Button icon="x" data-shortcut="window.main" onClick={onClose}>
          Cerrar
        </Button>
      </div>
      <div ref={boxes.box} class={styles.box} tabIndex={0} onClick={close} onKeyDown={keepArrows}>
        <div ref={boxes.paper} class={styles.paper}>
          <Pages {...props} />
        </div>
      </div>
    </div>,
    document.body,
  );
};
