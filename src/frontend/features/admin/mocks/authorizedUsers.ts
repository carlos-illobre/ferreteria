import type { AuthorizedUser } from "@shared/admin/types";

// Invented accounts (docs/ux/maqueta/desktop/admin USERS).
export const authorizedUsers: AuthorizedUser[] = [
  { email: "usuario1@ejemplo.com", lastSeen: "Hoy, 09:02" },
  { email: "usuario2@ejemplo.com", lastSeen: "Ayer, 19:40" },
  { email: "usuario3@ejemplo.com", lastSeen: "Hoy, 08:55" },
  { email: "usuario-de-prueba-con-nombre-largo@ejemplo.com", lastSeen: "Nunca entró" },
];
