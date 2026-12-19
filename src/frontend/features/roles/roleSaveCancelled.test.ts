// RF-US-29 in Roles: changing the Administrador asks to confirm who acts; not confirmed, what is typed stays on
// screen and nothing says it failed.
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { toastList } from "@lib/ui/Toast/toastList";
import * as api from "./api";
import { createRoles } from "./createRoles";
import { roleActions } from "./roleActions";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("a role save not confirmed (RF-US-29)", () => {
  it("RF-US-29: what is typed stays, nothing is saved and no notice shows", async () => {
    const roles = createRoles(await api.getRolesData());
    const store = { ...roles, ...roleActions(roles) };
    store.setDescription("Otra");
    vi.mocked(api.saveRole).mockRejectedValueOnce(httpFailure("cancelled"));
    await store.save();
    expect(store.isSaving.value).toBe(false);
    expect(store.draft.value.description).toBe("Otra");
    expect(toastList.value).toEqual([]);
  });
});
