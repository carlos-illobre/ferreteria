// The invented anomalies of Anomalías (CU-03) for `pnpm dev:full` and the end-to-end tests: open ones of a count, a
// price by hand, a price that changed while charging, a cost rise and a late order, and a cash close already reviewed.
// Only on the common data; none about a sheet (the seed stores no files).
import type { Insertable, Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { TypedAnomaly } from "@shared/anomalies/anomalyData";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const { products, users } = commonIds;
const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;
const hoursBefore = (clock: Date, hours: number): Date => new Date(clock.getTime() - hours * 60 * 60 * 1000);

type Row = Insertable<Database["anomaly"]>;
// The data as each use case stores it (@shared/anomalies/anomalyData).
type Opened = TypedAnomaly &
  Pick<Row, "subject"> & {
    n: number;
    hours: number;
    userId: string | null;
  };

const opened: Opened[] = [
  {
    n: 1801,
    hours: 1,
    type: "countDifference",
    subject: "Silicona acética Fixnova A300 280 ml transparente",
    data: { productId: products.silicone, stockMilli: 12_000, countedMilli: 10_000 },
    userId: users[1],
  },
  {
    n: 1802,
    hours: 3,
    type: "manualPrice",
    subject: "Disco de corte Norton 115 x 1 mm metal",
    data: { productId: products.cuttingDisc, manualPrice: 1200, suggested: 2400, deviation: -50 },
    userId: users[0],
  },
  {
    n: 1803,
    hours: 20,
    type: "priceChangedAtCharge",
    subject: "Cinta aisladora 3M Temflex 1550 azul 20 m",
    data: { productId: products.tape, chargedPrice: 3600, newPrice: 3780 },
    userId: users[2],
  },
  {
    n: 1804,
    hours: 22,
    type: "costRise",
    subject: "ERPA",
    data: { averageChangeE2: 1250 },
    userId: users[0],
  },
];

// ADR-0037: opened by the daily task, 6 days after it was expected.
const lateOf = (clock: Date): Opened => ({
  n: 1805,
  hours: 30,
  type: "lateOrder",
  subject: "P-0039",
  data: { supplier: "IXNOVA", expectedOn: businessDay(hoursBefore(clock, 24 * 6)) },
  userId: null,
});

const rowOf = (anomaly: Opened, clock: Date): Row => {
  const at = hoursBefore(clock, anomaly.hours);
  return {
    id: id(anomaly.n),
    type: anomaly.type,
    key: `${anomaly.type}:seed-${anomaly.n}`,
    subject: anomaly.subject,
    data: JSON.stringify(anomaly.data),
    origin_id: null,
    user_id: anomaly.userId,
    created_at: at.toISOString(),
    day: businessDay(at),
    closed_at: null,
    reviewed_at: null,
    reviewed_by: null,
    review_comment: null,
  };
};

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const cash: Opened = {
    n: 1806,
    hours: 70,
    type: "cashDifference",
    subject: "Efectivo · faltan $ 2.000",
    data: { day: businessDay(hoursBefore(clock, 70)), expectedCents: 18_400_000, countedCents: 18_200_000 },
    userId: users[1],
  };
  const reviewed = {
    reviewed_at: hoursBefore(clock, 50).toISOString(),
    reviewed_by: users[0],
    review_comment: "Era un vuelto mal dado; quedó anotado.",
  };
  await db
    .insertInto("anomaly")
    .values([
      ...[...opened, lateOf(clock)].map((anomaly) => rowOf(anomaly, clock)),
      { ...rowOf(cash, clock), ...reviewed },
    ])
    .execute();
};
