// RF-RS-07 RF-RS-09: the businesses and the employees by name, without the logos.
import type { Kysely } from "kysely";
import type { BusinessData, EmployeeData } from "../shared/peopleSchemas";
import type { PayslipTables } from "./tables";

interface Stored {
  id: string;
  version: number;
}
export type StoredBusiness = Stored & BusinessData & { hasLogo: boolean };
export type StoredEmployee = Stored & EmployeeData;

export const readBusinesses = async (db: Kysely<PayslipTables>): Promise<StoredBusiness[]> => {
  const rows = await db
    .selectFrom("payslip_business")
    .selectAll()
    .orderBy("legal_name")
    .orderBy("id")
    .execute();
  return rows.map((row) => ({
    ...{ id: row.id, version: row.version, hasLogo: row.logo !== null },
    ...{ legalName: row.legal_name, tradeName: row.trade_name, taxId: row.tax_id, address: row.address },
  }));
};

export const readEmployees = async (db: Kysely<PayslipTables>): Promise<StoredEmployee[]> => {
  const rows = await db.selectFrom("payslip_employee").selectAll().orderBy("name").orderBy("id").execute();
  return rows.map((row) => ({
    ...{ id: row.id, version: row.version, businessId: row.business_id, file: row.file, name: row.name },
    ...{ taxId: row.tax_id, startedOn: row.started_on, leftOn: row.left_on, email: row.email },
  }));
};
