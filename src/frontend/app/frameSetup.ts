// ADR-0055 §2: what Ferrebress gives the kit's frame (ADR-0009): its menu and what opens it (RF-US-22), its screens,
// its logo and its own components.
import isoDark from "@domain/Brand/isotipo-chico-oscuro.svg";
import iso from "@domain/Brand/isotipo-chico.svg";
import logoDark from "@domain/Brand/logo-oscuro.svg";
import logo from "@domain/Brand/logo.svg";
import { useNavigate } from "@lib/router/useNavigate";
import type { FrameSetup } from "@modules/ui-kit/client/frame/types";
import { canOpen } from "./canOpen";
import { FrameBanners } from "./frame/FrameBanners";
import { HeaderButtons } from "./frame/HeaderButtons";
import { ScreenBody } from "./frame/ScreenBody";
import { SidebarFoot } from "./frame/SidebarFoot";
import { useMoreFoot } from "./frame/useMoreFoot";
import { menu, type MenuOpener } from "./menu";
import { screens } from "./screens";

export const frameSetup: FrameSetup<MenuOpener> = {
  menu,
  screens,
  canOpen,
  tabShortcut: (at) => `app.tab${at}`,
  useNavigate,
  brand: {
    name: "Ferrebress",
    mark: { light: iso, dark: isoDark },
    logo: { light: logo, dark: logoDark },
  },
  Bands: FrameBanners,
  HeaderButtons,
  SidebarFoot,
  useMoreFoot,
  ScreenBody,
};
