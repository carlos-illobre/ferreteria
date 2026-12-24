// Tests only (ADR-0046, RF-AN-04): the catalog and the looks with the anomalies module's generic kinds (errors and
// security), with an invented look, so the tests of who sees what have a kind of each permission. For the vi.mock of
// each test file.
import { buildKinds } from "@modules/anomalies/shared/buildKinds";
import { genericKinds } from "@modules/anomalies/shared/genericKinds";
import type * as Catalog from "@shared/anomalies/anomalyCatalog";
import { reviewOnly, type Look } from "./anomalyLook";
import type * as Looks from "./anomalyLooks";

const generic = genericKinds({ errors: "anomalies.errors", security: "anomalies.security" });

export const withGenericKinds = (real: typeof Catalog): typeof Catalog => ({
  ...real,
  anomalyKindsById: {
    ...real.anomalyKindsById,
    ...Object.fromEntries(generic.map((kind) => [kind.id, kind])),
  },
  anomalyCatalog: buildKinds(Object.values(real.anomalyKindsById), generic),
});

const look: Look = ({ subject }) =>
  reviewOnly({ kind: "error", title: "De otro permiso", what: subject, alt: "", origin: "" });

export const withGenericLooks = ({ anomalyLooks }: typeof Looks): typeof Looks => ({
  anomalyLooks: { ...anomalyLooks, ...Object.fromEntries(generic.map(({ id }) => [id, look])) },
});
