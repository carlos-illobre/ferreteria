// CU-28, RF-CR-13: «Google cortó el permiso para mandar correos» as Anomalías shows it: what to do, and the way to the screen where it is connected.
import { expect, it } from "vitest";
import { mailLooks } from "./mailLooks";

it("RF-CR-13: says what stopped and where to connect it again, without the mailbox", () => {
  const look = mailLooks.mailCut({} as Parameters<typeof mailLooks.mailCut>[0]);
  expect(look).toMatchObject({
    ...{ kind: "security", title: "Google cortó el permiso para mandar correos", what: "Gmail del negocio" },
    ...{ fix: "Marcar revisada", origin: "/secrets", alt: "Ver las claves" },
  });
  expect(JSON.stringify(look.detail)).not.toContain("@");
});
