// RF-US-16 (S4 UI-3): what is typed in a role's name goes without the marks that turn its direction or that do not
// show: the server refuses them (a role could look like another, or turn the phrases of Actividad around it).
import { afterEach, describe, expect, it, vi } from "vitest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { createRoles } from "./createRoles";
import { roleActions } from "./roleActions";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("the name of a role", () => {
  it("S4 UI-3: the marks go before it is sent", async () => {
    const roles = createRoles(await api.getRolesData());
    const store = { ...roles, ...roleActions(roles) };
    store.startNew();
    store.setName("Mos\u200Btrador 2\u202E");
    await store.save();
    expect(api.saveRole).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Mostrador 2" }),
      expect.any(String),
    );
  });
});
