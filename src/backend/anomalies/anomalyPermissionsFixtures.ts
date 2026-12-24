// Tests only (ADR-0046, RF-AN-04): one open anomaly of each permission (the business, the errors, security); the test
// file mocks the catalog with the generic kinds (genericKindsFixtures).
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { addAnomaly, addStoredAnomaly, ids, type StoredAnomaly } from "./anomaliesFixtures";

export const generic = (type: string, subject: string): StoredAnomaly =>
  ({ type, subject, data: null }) as unknown as StoredAnomaly;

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
    error: await addStoredAnomaly(app, generic("serverError", "Al cobrar")),
    suspicious: await addStoredAnomaly(app, generic("suspiciousRequest", "Cuenta inventada")),
  };
};
