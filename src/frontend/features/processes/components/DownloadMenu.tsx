// CU-22 RF-PN-10 RF-PN-19: «Bajar» what is on screen, saved or not: the BPMN 2.0 file other programs open, a PNG to send
// by message or an SVG to enlarge, with the diagram's name. The images are made here, with the light colors and a
// white background; nothing goes to the server.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { writeBpmn } from "@modules/bpmn/shared/writeBpmn";
import { Button, Menu, showToast, type MenuItem } from "@modules/ui-kit/client/ui/index";
import type { ProcessesStore } from "../ProcessesContext";
import { useProcesses } from "../useProcesses";

export const pngFailedText = "No se pudo hacer la imagen PNG en este dispositivo. Bajá la imagen SVG.";

const fileName = (name: string, extension: string): string =>
  `${name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "diagrama"}.${extension}`;

const hand = (blob: Blob, name: string): void => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
};

const bpmnOf = (store: ProcessesStore): string => {
  const edited = store.edited.value;
  return edited ? writeBpmn(edited, "Ferrebress") : (store.opened.value?.xml ?? "");
};

export const downloadItems = (store: ProcessesStore, name: string): MenuItem[] => [
  {
    icon: "file-text",
    label: "Archivo BPMN",
    sub: "Para abrirlo en otro programa de diagramas",
    onClick: () => hand(new Blob([bpmnOf(store)], { type: "application/xml" }), fileName(name, "bpmn")),
  },
  {
    icon: "image",
    label: "Imagen PNG",
    sub: "Para mandarla por mensaje",
    // S6 UI-6: if the device could not make it, it says so instead of seeming to download.
    onClick: () =>
      void store.canvas.current
        ?.exportPng()
        .then((png) => hand(png, fileName(name, "png")))
        .catch(() => showToast({ text: pngFailedText, icon: "circle-alert" })),
  },
  {
    icon: "image",
    label: "Imagen SVG",
    sub: "Para agrandarla sin perder calidad",
    onClick: () => {
      const svg = store.canvas.current?.exportSvg();
      if (svg) hand(new Blob([svg], { type: "image/svg+xml" }), fileName(name, "svg"));
    },
  },
];

export const DownloadMenu = ({ variant = "plain" }: { variant?: "plain" | "soft" }): JSX.Element => {
  const store = useProcesses();
  const [anchor, setAnchor] = useState<Element | null>(null);
  const name = store.opened.value?.name ?? "";
  return (
    <>
      <Button
        variant={variant}
        size="sm"
        icon="download"
        data-more
        onClick={(event) => setAnchor(event.currentTarget as Element)}
      >
        Bajar
      </Button>
      {anchor && (
        <Menu
          anchor={anchor}
          title="Bajar el diagrama"
          items={downloadItems(store, name)}
          onClose={() => setAnchor(null)}
        />
      )}
    </>
  );
};
