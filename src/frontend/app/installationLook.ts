// RF-CF-21 RF-US-12 (S7 UI-4): the browser's tab and the installed app are not the shop's real ones' in preproduction:
// its own title, icon and app to install (the same build serves every installation, so the page decides it once the
// band is known). An installation that does not know its environment says so in the title. The title ends with the
// version this page was built as (RF-GE-12), so it is the loaded page's, not the server's.
import { effect } from "@preact/signals";
import { versionLabel } from "@shared/app-version";
import type { Installation } from "@shared/login/types";
import { environment } from "./environment";

interface Look {
  title: string;
  manifest: string;
  icon: string | null;
}

const usual: Look = { title: "Ferrebress", manifest: "/manifest.webmanifest", icon: null };

const looks: Record<Installation, Look> = {
  usual,
  preproduction: {
    title: "Preproducción · Ferrebress",
    manifest: "/manifest-preproduccion.webmanifest",
    icon: "/icon-preproduccion-192.png",
  },
  unknown: { ...usual, title: "Atención · Ferrebress" },
};

export const lookOf = (band: Installation | null): Look => looks[band ?? "usual"];

// The icon in index.html, kept to put back.
const iconLink = (page: Document): { link: HTMLLinkElement | null; usual: string } => {
  const link = page.querySelector<HTMLLinkElement>('link[rel="icon"]');
  return { link, usual: link?.getAttribute("href") ?? "" };
};

export const watchInstallationLook = (page: Document): void => {
  const icon = iconLink(page);
  const manifest = page.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  effect(() => {
    const look = lookOf(environment.band.value);
    page.title = `${look.title} · ${versionLabel(import.meta.env.VITE_BUILD_NUMBER)}`;
    manifest?.setAttribute("href", look.manifest);
    icon.link?.setAttribute("href", look.icon ?? icon.usual);
  });
};
