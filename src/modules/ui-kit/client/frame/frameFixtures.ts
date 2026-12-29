// ADR-0055 §6: an invented app for the frame's tests: what opens an entry is the door it is behind.
import type { FrameScreen, FrameSetup, MenuSection } from "./types";

export interface Door {
  door: string;
}

export const testMenu: MenuSection<Door>[] = [
  { id: "home", name: "Inicio", icon: "search", key: "I", door: "home" },
  {
    id: "shelves",
    name: "Estantes",
    icon: "warehouse",
    key: "E",
    tabs: [
      { id: "books", name: "Libros", door: "books" },
      { id: "loans", name: "Préstamos", count: 2, door: "loans" },
    ],
  },
  {
    id: "people",
    name: "Personas",
    icon: "users",
    key: "P",
    isMore: true,
    tabs: [
      { id: "members", name: "Socios", door: "members" },
      {
        id: "staff",
        name: "Empleados",
        tabs: [
          { id: "shifts", name: "Turnos", door: "staff" },
          { id: "holidays", name: "Vacaciones", door: "holidays" },
        ],
      },
    ],
  },
  { id: "help", name: "Ayuda", icon: "settings", key: "A", isMore: true, door: "help" },
];

export const testScreens: FrameScreen[] = [
  { id: "home", path: "/", title: "Inicio" },
  { id: "books", path: "/books", title: "Libros" },
  { id: "book", path: "/book/:id", title: "Libro", parent: "books" },
  { id: "loans", path: "/loans", title: "Préstamos" },
  { id: "members", path: "/members", title: "Socios" },
  { id: "shifts", path: "/shifts", title: "Turnos" },
  { id: "shift", path: "/shift/:id", title: "Turno", parent: "shifts" },
  { id: "holidays", path: "/holidays", title: "Vacaciones" },
  { id: "help", path: "/help", title: "Ayuda" },
];

const Piece = (): string => "a piece of the host's";

// The doors that are open, and the paths gone to.
export const testSetup = (open: Set<string>, gone: string[] = []): FrameSetup<Door> => ({
  menu: testMenu,
  screens: testScreens,
  canOpen: ({ door }) => open.has(door),
  useNavigate: () => (path) => gone.push(path),
  brand: { name: "Biblioteca", mark: { light: "m", dark: "md" }, logo: { light: "l", dark: "ld" } },
  Bands: Piece,
  HeaderButtons: Piece,
  SidebarFoot: Piece,
  useMoreFoot: () => [{ label: "Cerrar", onClick: () => gone.push("closed") }],
  ScreenBody: Piece,
});
