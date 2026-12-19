// RF-US-14: the public demo's band, on every screen of the GitHub Pages build: the data is invented and nothing is
// kept; «Empezar de nuevo» leaves a clean demo for the next person. Any other build renders nothing.
import type { JSX } from "preact";
import { Banner, Button } from "@lib/ui/index";
import { publicDemo } from "@features/login/publicDemo";

export const PublicDemoBanner = (): JSX.Element | null =>
  publicDemo.isOn() ? (
    <Banner
      isShown
      tone="info"
      icon="info"
      action={
        <Button size="sm" icon="rotate-ccw" onClick={publicDemo.restart}>
          Empezar de nuevo
        </Button>
      }
    >
      <b>Demo con datos inventados:</b> lo que hagas no se guarda.
    </Banner>
  ) : null;
