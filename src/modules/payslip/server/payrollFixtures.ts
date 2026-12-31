// Only for tests: an in-memory database with the module's migrations, writes run in a transaction as the host runs them, and an
// invented business with an invented employee.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { expect } from "vitest";
import type { MonthNews } from "../shared/monthTypes";
import { type Contents, type SettingId, settings } from "../shared/settings";
import { allRows } from "../shared/settledFixtures";
import { factoryScale } from "../shared/scaleContent";
import { PayslipError } from "./payslipError";
import type { PayslipWrite } from "./payslipWrite";
import { saveBusiness } from "./saveBusiness";
import { saveEmployee } from "./saveEmployee";
import { saveScale } from "./saveScale";
import { saveSetting } from "./saveSetting";
import { agreementId } from "../shared/agreementId";
import type { PayslipMigration, PayslipTables } from "./tables";

const migrations = import.meta.glob<PayslipMigration>(["../migrations/*.ts", "!**/*.test.ts"], {
  eager: true,
});

// non-portable: SQLite's STRICT, as the host's migrator passes it (PostgreSQL passes nothing).
export const payslipTestDb = async (): Promise<Kysely<PayslipTables>> => {
  const db = new Kysely<PayslipTables>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
  for (const { up } of Object.values(migrations)) await up(db as Kysely<unknown>, sql`strict`);
  return db;
};

// «user-ana» at noon, unless the test says otherwise.
export const inWrite = <T>(
  db: Kysely<PayslipTables>,
  operation: (write: PayslipWrite) => Promise<T>,
  { userId = "user-ana", now = "2026-12-28T12:00:00.000Z" } = {},
): Promise<T> => db.transaction().execute((trx) => operation({ db: trx, userId, now }));

export const refusal = async (operation: Promise<unknown>): Promise<string> => {
  const error = await operation.catch((thrown: unknown) => thrown);
  expect(error).toBeInstanceOf(PayslipError);
  const { status, code } = error as PayslipError;
  return `${status} ${code}`;
};

export const business = {
  ...{ legalName: "Comercio de Prueba S.R.L.", tradeName: "El Tornillo Contento" },
  ...{ taxId: "30-00000001-5", address: "Calle Inventada 123, Ciudad de Ejemplo" },
  paymentPlace: "Acreditación en cuenta sueldo, Banco de Prueba",
  firstMonth: "2026-12",
};
export const employee = {
  ...{ businessId: "shop", file: "001", name: "Ejemplo, Ana", taxId: "27-00000001-4" },
  ...{ startedOn: "2021-12-01", leftOn: null, email: "empleado1@ejemplo.com" },
};

export const ownerOf = (setting: SettingId): string =>
  ({ agreement: agreementId, business: "shop", employee: "ana" })[settings[setting].owner];

export const confirm = <S extends SettingId>(
  db: Kysely<PayslipTables>,
  [setting, content]: readonly [S, Contents[S]],
  more: { ownerId?: string; from?: string; seen?: number | null; until?: string; openFrom?: string } = {},
): Promise<number> => {
  const { openFrom = null, ...asked } = more;
  const change = { ownerId: ownerOf(setting), setting, from: "2026-12", seen: null, content, ...asked };
  return inWrite(db, (write) => saveSetting(write, change, { openFrom }));
};

// A database with the business and the employee; with everything the accountant has to fill in, if it is asked.
export const payrollDb = async ({ isSettled = false } = {}): Promise<Kysely<PayslipTables>> => {
  const db = await payslipTestDb();
  await inWrite(db, (write) => saveBusiness(write, { id: "shop", seen: null, data: business }));
  await inWrite(db, (write) =>
    saveEmployee(write, { id: "ana", seen: null, data: employee }, { openFrom: null, requireMail }),
  );
  if (!isSettled) return db;
  for (const { setting, content } of allRows) await confirm(db, [setting, content as Contents[SettingId]]);
  await inWrite(db, (write) => saveScale(write, { seen: null, content: factoryScale }, { openFrom: null }));
  return db;
};

const news: MonthNews = {
  ...{
    absences: 0,
    extraMinutes50: 0,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};
// Its yearly bonus says «No corresponde».
export const inDecember = { month: "2026-12", news, amounts: { bonus: 0 } };

// Whoever writes may say where receipts go.
export const requireMail = (): void => undefined;
