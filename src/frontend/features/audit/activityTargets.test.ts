// RF-AU-19 (CU-21, ADR-0050 §1.2 §8): a target says its name then and, if it changed, today's; a customer, today's
// name or «Cliente borrado».
import { describe, expect, it } from "vitest";
import type { ActivityTarget } from "@shared/audit/types";
import { targetLabel, targetNamed, targetToday } from "./activityTargets";

const target = (nameThen: string | null, nameNow: string | null, kindName = "Rol"): ActivityTarget => ({
  ...{ kind: "role", id: "r1", kindName, nameThen, nameNow },
});

describe("activityTargets", () => {
  it("RF-AU-19: el nombre de entonces y, si cambió, el de hoy", () => {
    expect([targetLabel(target("Cajero", "Mostrador")), targetToday(target("Cajero", "Mostrador"))]).toEqual([
      "Cajero",
      "Mostrador",
    ]);
    expect(targetToday(target("Mostrador", "Mostrador"))).toBeNull();
  });

  it("RF-AU-14: de un cliente, el nombre de hoy; borrado, lo dice", () => {
    expect(targetLabel(target(null, "Plomería Ruiz", "Cliente"))).toBe("Plomería Ruiz");
    expect(targetToday(target(null, "Plomería Ruiz", "Cliente"))).toBeNull();
    expect(targetLabel(target(null, null, "Cliente"))).toBe("Cliente borrado");
  });

  it("RF-AU-19: con su clase delante, salvo que el nombre ya la diga", () => {
    expect(targetNamed(target("Cajero", "Cajero"))).toBe("Rol Cajero");
    expect(targetNamed(target("venta 0187", "venta 0187", "Venta"))).toBe("Venta 0187");
    expect(targetNamed(target(null, null, "Cliente"))).toBe("Cliente borrado");
  });
});
