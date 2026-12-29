// Tests only (RF-CR-12): an installation on a server, as the installer leaves it: its environment, and listening on its socket. The caller takes off the stubs.
import { vi } from "vitest";

export const onServerAs = (environment: string): void => {
  vi.stubEnv("BACKUP_ENVIRONMENT", environment);
  vi.stubEnv("LISTEN_SOCKET", "/run/web/http.sock");
};
