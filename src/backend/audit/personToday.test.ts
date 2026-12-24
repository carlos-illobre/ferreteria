// RF-AU-19 (S4 UI-12): a person touched by an entry shows «(hoy: …)» only when their name really changed since: the
// name then is compared with the name of today (the email when they have none yet), never with their email.
import { describe, expect, it } from "vitest";
import { commonIds } from "@backend/db/seed/commonIds";
import { activityApp, pageOf } from "./activityFixtures";

const other = commonIds.users[1] as string;
const named = (name: string | null) => ({
  id: "g1",
  type: "admin.roleGiven",
  group: "Personas",
  targets: [{ kind: "person", id: other, name }],
});

describe("a person's name today", () => {
  it("S4 UI-12: the same name, no «(hoy: …)»; a new one, it says so; without a name yet, their email", async () => {
    const app = await activityApp([named("Usuario de prueba 2")]);
    const shownNow = async (): Promise<string | null | undefined> =>
      (await pageOf(app)).items[0]?.shown[0]?.nameNow;
    await app.db
      .updateTable("authorized_user")
      .set({ name: "Usuario de prueba 2" })
      .where("id", "=", other)
      .execute();
    expect(await shownNow()).toBe("Usuario de prueba 2");
    await app.db.updateTable("authorized_user").set({ name: "Usuaria 2" }).where("id", "=", other).execute();
    expect(await shownNow()).toBe("Usuaria 2");
    await app.db.updateTable("authorized_user").set({ name: null }).where("id", "=", other).execute();
    expect(await shownNow()).toBe("usuario2@ejemplo.com");
  });

  it("S4 UI-12: a person with a name brings their email too, to tell two of the same name apart; one without, not", async () => {
    const app = await activityApp([named("Usuario de prueba 2")]);
    const shown = async () => (await pageOf(app)).items[0]?.shown[0];
    await app.db
      .updateTable("authorized_user")
      .set({ name: "Usuario de prueba 2" })
      .where("id", "=", other)
      .execute();
    expect(await shown()).toMatchObject({ nameNow: "Usuario de prueba 2", email: "usuario2@ejemplo.com" });
    await app.db.updateTable("authorized_user").set({ name: null }).where("id", "=", other).execute();
    expect((await shown())?.email).toBeUndefined();
  });
});
