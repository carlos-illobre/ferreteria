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

  it("RF-US-07: sin «Vender», Reportes si puede verlos, aunque abra otras antes en el menú", () => {
    myPermissions.value = new Set(["lists.view", "sales.view", "invoices.manage", "reports.view"]);
    expect(homeScreen()).toBe("reports");
  });

  it("RF-US-07: sin ninguna de las dos, la primera que puede abrir en el orden del menú", () => {
    myPermissions.value = new Set(["expenses.manage", "invoices.manage"]);
    expect(homeScreen()).toBe("invoices");
    myPermissions.value = new Set(["feedback.manage"]);
    expect(homeScreen()).toBe("feedback");
    myPermissions.value = new Set(["fixed.giveSuperAdmin"]);
    expect(homeScreen()).toBe("users");
  });

  it("RF-EM-07: Sugerencias, que abre cualquiera, es la primera solo de quien las revisa", () => {
    myPermissions.value = new Set(["users.manage"]);
    expect(homeScreen()).toBe("users");
  });

  it("RF-US-23: sin roles no hay primera pantalla: Configuración y Sugerencias las puede abrir cualquiera", () => {
    myPermissions.value = new Set();
    expect(homeScreen()).toBeNull();
  });
});
