// CU-19 RF-US-38: Roles opened from one of the roles of a person, in «Qué puede hacer».
import { describe, expect, it } from "vitest";
import * as api from "./api";
import { createRoles } from "./createRoles";

describe("the role Roles opens with", () => {
  it("RF-US-38: opened from what a person can do, it shows that role, also in its page; one that is gone, the first", async () => {
    const data = await api.getRolesData();
    const asked = createRoles(data, "deposito");
    expect([asked.openId.value, asked.isPageOpen.value]).toEqual(["deposito", true]);
    const gone = createRoles(data, "borrado");
    expect([gone.openId.value, gone.isPageOpen.value]).toEqual([createRoles(data).openId.value, false]);
  });
});
