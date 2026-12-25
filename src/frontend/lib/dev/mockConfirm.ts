// RF-US-29 in the previews: a mock action that the server would keep until the person confirms who acts asks for it
// only with ?confirmar=<how it goes> in the address (features/login/mocks/api.ts), so nobody gets stuck in the demo.
import { HttpError } from "@lib/http/HttpError";
import { httpSettings } from "@lib/http/httpSettings";

export const mockConfirm = async (): Promise<void> => {
  if (!new URLSearchParams(globalThis.location?.search).has("confirmar")) return;
  if (!(await httpSettings.confirmAgain?.()))
    throw new HttpError({ kind: "cancelled", status: 403, code: "confirm_needed", message: "cancelled" });
};
