import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button } from "@lib/ui/index";
import { DrawerSample } from "./DrawerSample";
import { gallerySamples } from "./gallerySamples";
import styles from "./UiGallery.module.css";

// Dev only (app/App.tsx mounts it with import.meta.env.DEV): every lib/ui piece added for the screens
// still to build, in the states of the mockup. ?g=<name>&x=&y=&w=&bg=surface puts one sample where its
// mockup element is, to compare both captures pixel by pixel.
const param = (name: string): string | null => new URLSearchParams(window.location.search).get(name);

const Placed = ({ name }: { name: string }): JSX.Element | null => {
  const Sample = gallerySamples[name];
  if (!Sample) return null;
  const bg = param("bg");
  // ty: a vertical translate, for a mockup element inside a layer centred with a fractional translate.
  const ty = Number(param("ty") ?? 0);
  const top = Number(param("y")) - ty;
  const style = {
    left: `${param("x")}px`,
    top: `${top}px`,
    width: `${param("w")}px`,
    transform: `translateY(${ty}px)`,
  };
  return (
    <div data-g={name} class={`${styles.placed} ${bg ? styles[bg] : ""}`} style={style}>
      <Sample />
    </div>
  );
};

const Index = (): JSX.Element => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  return (
    <div class={styles.index}>
      {Object.entries(gallerySamples).map(([name, Sample]) => (
        <section key={name} class={styles.sample} data-g={name}>
          <span class={styles.name}>{name}</span>
          <Sample />
        </section>
      ))}
      <Button onClick={() => setIsDrawerOpen(true)}>Drawer</Button>
      {isDrawerOpen && <DrawerSample onClose={() => setIsDrawerOpen(false)} />}
    </div>
  );
};

export const UiGallery = (): JSX.Element => {
  const name = param("g");
  if (name === "drawer") return <DrawerSample onClose={() => undefined} />;
  return name ? <Placed name={name} /> : <Index />;
};
