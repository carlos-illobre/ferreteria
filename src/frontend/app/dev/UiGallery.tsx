// Dev gallery (/dev/ui): the ui-kit/client/ui and domain pieces in their states.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button } from "@modules/ui-kit/client/ui/index";
import { DrawerSample } from "./DrawerSample";
import { gallerySamples } from "./gallerySamples";
import styles from "./UiGallery.module.css";

// Dev only (app/App.tsx mounts it with import.meta.env.DEV): a catalog of the ui-kit/client/ui and domain pieces
// in their states. ?g=<name> shows just that sample; ?g=drawer, the drawer open.
const sampleName = (): string | null => new URLSearchParams(window.location.search).get("g");

const One = ({ name }: { name: string }): JSX.Element | null => {
  const Sample = gallerySamples[name];
  if (!Sample) return null;
  return (
    <section class={styles.sample} data-g={name}>
      <Sample />
    </section>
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
  const name = sampleName();
  if (name === "drawer") return <DrawerSample onClose={() => undefined} />;
  return name ? <One name={name} /> : <Index />;
};
