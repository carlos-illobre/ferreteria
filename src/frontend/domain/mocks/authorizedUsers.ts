// CU-02 CU-19: who may sign in, for the mocks of Administración and Roles.
// Invented accounts; the first one is the session's (app/session.ts).
import type { AuthorizedUser } from "@shared/admin/types";

export const authorizedUsers: AuthorizedUser[] = [
  { email: "usuario1@ejemplo.com", lastSeen: "Hoy, 09:02", isYou: true },
  { email: "usuario2@ejemplo.com", lastSeen: "Ayer, 19:40" },
  { email: "usuario3@ejemplo.com", lastSeen: "Hoy, 08:55" },
  { email: "usuario-de-prueba-con-nombre-largo@ejemplo.com", lastSeen: "Nunca entró" },
];
