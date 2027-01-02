// RF-CF-33 ADR-0048 §20: while a copy is being recovered every open screen says so and waits: what is saved meanwhile is refused. Once the
// server is back, with the copy or as it was, the page opens again. Loaded apart: it almost never shows.
import { render, type JSX } from "preact";
import { Icon } from "@modules/ui-kit/client/ui/index";
import { getIsRecovering, listenRecovering } from "@features/backup/api";
import styles from "./recovering.module.css";

const askEveryMs = 3_000;

const Cover = (): JSX.Element => (
  <div class={styles.cover} role="alertdialog" aria-modal="true" aria-label="Se está recuperando una copia">
    <div class={styles.card}>
      <Icon name="history" size="xl" />
      <h1 class={styles.title}>Se está recuperando una copia</h1>
      <p class={styles.text}>
        En uno o dos minutos el sistema vuelve a andar solo y hay que entrar de nuevo. No hace falta tocar
        nada.
      </p>
    </div>
  </div>
);

let place: HTMLElement | null = null;

const show = (page: Document): void => {
  if (place) return;
  place = page.createElement("div");
  page.body.append(place);
  page.getElementById("app")?.setAttribute("inert", "");
  render(<Cover />, place);
};

const hide = (page: Document): void => {
  if (place) render(null, place);
  place?.remove();
  place = null;
  page.getElementById("app")?.removeAttribute("inert");
};

// While it does not answer it is starting: it is asked again.
const isOver = (): Promise<boolean> =>
  getIsRecovering().then(
    (isOn) => !isOn,
    () => false,
  );

const wait = async (page: Document): Promise<void> => {
  while (place) {
    await new Promise((next) => setTimeout(next, askEveryMs));
    if (place && (await isOver())) return page.location.reload();
  }
};

const follow = (page: Document, isOn: boolean): void => {
  if (!isOn) return hide(page);
  const isShown = place !== null;
  show(page);
  if (!isShown) void wait(page);
};

let isWatching = false;

// Once for the page, however many times a screen opens.
export const watchRecovering = (page: Document): void => {
  if (isWatching) return;
  isWatching = true;
  listenRecovering((isOn) => follow(page, isOn));
};
