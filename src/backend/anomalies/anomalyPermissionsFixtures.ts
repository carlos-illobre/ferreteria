// Tests only (ADR-0046, RF-AN-04): one open anomaly of each permission (the business, the errors, security).
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { openAnomaly as openKind } from "@modules/anomalies/server/openAnomaly";
import type { AnomalyKindDeclaration } from "@modules/anomalies/shared/types";
import { anomalyCatalog } from "@shared/anomalies/anomalyCatalog";
import { anomalySetup } from "@backend/app/anomalies";
import { addAnomaly, ids } from "./anomaliesFixtures";
import type { genericLooks } from "./genericLooks";

// One of the anomalies module's kinds, as the module opens it, with data an older version could have stored.
export const addGeneric = async (
  app: TestApp,
  kindId: keyof typeof genericLooks,
  subject: string,
): Promise<string> => {
  await openKind(app.db, anomalySetup, {
    kind: anomalyCatalog.get(kindId) as AnomalyKindDeclaration,
    key: subject,
    data: null,
    subject,
    originId: null,
    userId: null,
    now: new Date("2026-12-16T13:42:00.000Z"),
  });
  const added = app.db.selectFrom("anomaly").select("id").where("open_key", "=", `${kindId}:${subject}`);
  return (await added.executeTakeFirstOrThrow()).id;
};

const counted = { productId: ids.contactCement, stockMilli: 9000, countedMilli: 7000 };
interface World {
  app: TestApp;
  business: string;
  error: string;
  suspicious: string;
}

// One open anomaly of each permission.
export const world = async (): Promise<World> => {
  const app = await seededApp();
  return {
    app,
    business: await addAnomaly(app, { type: "countDifference", subject: "Cemento", data: counted }),
    error: await addGeneric(app, "serverError", "POST /api/sell/charge"),
    suspicious: await addGeneric(app, "suspiciousRequest", "Cuenta inventada"),
  };
};
