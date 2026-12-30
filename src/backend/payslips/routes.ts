// Recibos de sueldo (CU-26, RF-RS-07 to RF-RS-11, RF-RS-21, RF-RS-45, RF-RS-46, RF-RS-48, RF-RS-60 to RF-RS-63; ADR-0061 §1, §7): the businesses, the
// employees and what the accountant fills in once. Each write runs the payslip module's operation in one transaction.
import { type Context, Hono } from "hono";
import { accessSetup, allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { newId } from "@backend/app/newId";
import { requirePermission } from "@modules/access/server/requirePermission";
import { changeEmail } from "@modules/payslip/server/changeEmail";
import { openFromOf } from "@modules/payslip/server/openMonths";
import type { OpenMonths } from "@modules/payslip/server/requireOpen";
import { agreementId } from "@modules/payslip/shared/agreementId";
import type { PayslipWrite } from "@modules/payslip/server/payslipWrite";
import { readLogo } from "@modules/payslip/server/readLogo";
import { saveBusiness, type Saving } from "@modules/payslip/server/saveBusiness";
import { saveEmployee } from "@modules/payslip/server/saveEmployee";
import { saveLogo } from "@modules/payslip/server/saveLogo";
import { saveScale } from "@modules/payslip/server/saveScale";
import { saveSetting } from "@modules/payslip/server/saveSetting";
import { workedExtra } from "@modules/payslip/server/workedExtra";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  changeEmailSchema,
  saveBusinessSchema,
  saveEmployeeSchema,
  saveLogoSchema,
  saveScaleSchema,
  saveSettingSchema,
} from "@shared/payslips/schemas";
import type { SavedRef } from "@shared/payslips/types";
import { businessDetail, employeeData, pendingRows, peopleData, scaleData } from "./payslipScreens";
import { phoneRoutes } from "./phoneRoutes";
import { receiptRoutes } from "./receiptRoutes";
import { payslipDb, payslipWrite } from "./payslipWrite";

const business = { edits: ["payslip_business"] };
const employee = { edits: ["payslip_employee"] };
const monthPattern = "month{\\d{4}-(?:0[1-9]|1[0-2])}" as const;

// RF-RS-63: read in the same transaction that writes, so nobody issues a receipt in between.
const openFor = async ({ db }: PayslipWrite, ownerId: string): Promise<OpenMonths> => ({
  openFrom: await openFromOf(db, ownerId),
});

// RF-RS-45: where a receipt goes is of who may send it, also when it comes with other data.
const requireMail = (c: Context<AppEnv>): void =>
  requirePermission(
    accessSetup,
    { userId: c.var.session.userId, permissions: c.var.permissions },
    "payroll.issue",
  );

// Something new gets its id here.
const save = async (
  c: Context<AppEnv>,
  { id: given, ...saving }: Omit<Saving, "id"> & { id: string | null },
  operation: (write: PayslipWrite, saving: Saving) => Promise<number>,
): Promise<SavedRef> => {
  const id = given ?? newId(c.var.clock());
  return { id, version: await payslipWrite(c, (write) => operation(write, { id, ...saving })) };
};

export const routes = new Hono<AppEnv>()
  .route("/", receiptRoutes)
  .route("/", phoneRoutes)
  .get("/people", allow("payroll.review"), async (c) => c.json(await peopleData(c)))
  .get("/employee/:id", allow("payroll.review"), async (c) =>
    c.json(await employeeData(c, c.req.param("id"))),
  )
  .get("/business/:id", allow("payroll.review"), async (c) =>
    c.json(await businessDetail(c, c.req.param("id"))),
  )
  .get("/pending", allow("payroll.review"), async (c) => c.json(await pendingRows(c)))
  .get(`/pending/:${monthPattern}`, allow("payroll.review"), async (c) =>
    c.json(await pendingRows(c, c.req.param("month"))),
  )
  .get("/scale", allow("payroll.review"), async (c) => c.json(await scaleData(c)))
  .get(`/extra/:id/:${monthPattern}`, allow("payroll.review"), async (c) => {
    const { id: employeeId, month: from } = c.req.param();
    return c.json(await workedExtra(payslipDb(c), { employeeId, from }));
  })
  .get("/logo/:id", allow("payroll.review"), async (c) => {
    const logo = await readLogo(payslipDb(c), c.req.param("id"));
    return logo ? c.body(logo, 200, { "Content-Type": "image/png" }) : c.notFound();
  })
  .post("/business", allow("payroll.manage"), audit("payslips.businessSaved", business), async (c) =>
    c.json(await save(c, await validBody(c, saveBusinessSchema), saveBusiness)),
  )
  .post("/employee", allow("payroll.manage"), audit("payslips.employeeSaved", employee), async (c) =>
    c.json(
      await save(c, await validBody(c, saveEmployeeSchema), async (write, saving) =>
        saveEmployee(write, saving, {
          ...(await openFor(write, saving.id)),
          requireMail: () => requireMail(c),
        }),
      ),
    ),
  )
  .post("/email", allow("payroll.issue"), audit("payslips.emailChanged", employee), async (c) => {
    const change = await validBody(c, changeEmailSchema);
    const version = await payslipWrite(c, (write) => changeEmail(write, change));
    return c.json({ id: change.id, version });
  })
  .post("/logo", allow("payroll.manage"), audit("payslips.logoSaved", business), async (c) => {
    const { id, seen, logo } = await validBody(c, saveLogoSchema);
    const png = logo === null ? null : new Uint8Array(Buffer.from(logo, "base64"));
    return c.json({
      id,
      version: await payslipWrite(c, (write) => saveLogo(write, { id, seen, logo: png })),
    });
  })
  .post(
    "/setting",
    allow("payroll.review"),
    audit("payslips.settingSaved", { edits: ["payslip_setting"] }),
    async (c) => {
      const change = await validBody(c, saveSettingSchema);
      return c.json({
        version: await payslipWrite(c, async (write) =>
          saveSetting(write, change, await openFor(write, change.ownerId)),
        ),
      });
    },
  )
  .post(
    "/scale",
    allow("payroll.review"),
    audit("payslips.scaleSaved", { edits: ["payslip_scale"] }),
    async (c) => {
      const asked = await validBody(c, saveScaleSchema);
      return c.json({
        version: await payslipWrite(c, async (write) =>
          saveScale(write, asked, await openFor(write, agreementId)),
        ),
      });
    },
  );
