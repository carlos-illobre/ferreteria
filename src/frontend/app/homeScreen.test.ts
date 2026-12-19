// RF-US-07 RF-US-23: the first screen on entering.
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { homeScreen } from "./homeScreen";

afterEach(() => (myPermissions.value = null));

describe("homeScreen", () => {
  it("RF-US-07: con «Vender», Vender", () => {
    myPermissions.value = new Set(["sell.charge", "reports.view"]);
    expect(homeScreen()).toBe("sell");
  });

  it("RF-US-07: sin «Vender», la primera que puede abrir en el orden del menú", () => {
    myPermissions.value = new Set(["reports.view", "invoices.manage"]);
    expect(homeScreen()).toBe("invoices");
    myPermissions.value = new Set(["feedback.manage"]);
    expect(homeScreen()).toBe("feedback");
    myPermissions.value = new Set(["fixed.giveSuperAdmin"]);
    expect(homeScreen()).toBe("admin");
  });

  it("RF-US-23: sin roles no hay primera pantalla: Configuración la puede abrir cualquiera", () => {
    myPermissions.value = new Set();
    expect(homeScreen()).toBeNull();
  });
});
