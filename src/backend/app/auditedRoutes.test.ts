// No action of a person is left out of the audit (RF-AU-01, RF-AU-20, ADR-0050 §1): walking every route of every
// routes.ts and publicRoutes.ts, one that is not GET has its audit(...) right after its allow (a public one, first),
// unless it is a step listed here with why; and the GETs that act keep theirs. Also shown on invented routes.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { isRead } from "@modules/request-guard/server/isRead";
import { allow, isAllowGuard } from "./access";
import type { AppEnv } from "./appEnv";
import { audit, isAuditGuard } from "./audit";
import { featureModules } from "./featureModules";
import { featureRoutes, type FeatureRoute } from "./featureRoutes";

// Not an action: it only prepares one, which has its own audit, or changes nothing. A new route is audited, or added
// here on purpose.
const steps: Record<string, string> = {
  "POST /api/backup/drive/connect": "Google's address; connected on its return",
  "POST /api/catalog/askProductPhoto": "opens the camera of the person's own phone",
  "POST /api/catalog/phoneScan": "opens the camera of the person's own phone",
  "POST /api/catalog/photo": "a file uploaded; catalog/savePhoto uses it",
  "POST /api/catalog/productPhoto": "the phone's photo for the computer; catalog/savePhoto saves it",
  "POST /api/catalog/scan": "a code read by the person's own phone, for their computer",
  "POST /api/customers/logo": "a file uploaded; saving the customer uses it",
  "POST /api/expenses/read": "a photo read; expenses/add or reading/discard ends it",
  "POST /api/feedback/shot": "a capture uploaded; feedback/send uses it",
  "POST /api/invoices/read": "a photo read; invoices/add or reading/discard ends it",
  "POST /api/lists/sheet": "a file uploaded; lists/import uses it",
  "POST /api/login/confirm/code": "the computer's code; login/qr/confirm approves it on the phone",
  "POST /api/login/connect/code": "a step: the phone it connects is audited where it is approved",
  "POST /api/login/confirm/options": "a challenge; login/confirm/fingerprint answers it",
  "POST /api/login/fingerprint/new": "a challenge; login/fingerprint/save answers it",
  "POST /api/login/fingerprint/options": "a challenge; login/fingerprint/unlock answers it",
  "POST /api/login/qr/new": "the computer's code; login/qr/enter uses it",
  "POST /api/login/qr/options": "a challenge; login/qr/approve answers it",
  "POST /api/login/qr/read": "the phone looks at the code; login/qr/approve or qr/confirm decides",
  "POST /api/login/qr/wait": "the computer waits; login/qr/enter goes in",
  "POST /api/mail/connect": "Google's address; connected on its return",
  "POST /api/offline/close": "the device says it has nothing left to send; what is missing goes to Anomalías",
  "POST /api/payslips/page/challenge": "a challenge; payslips/page/open answers it",
  "POST /api/payslips/page/open": "a read by whom has no account: the receipt keeps when it was first opened",
  "POST /api/payslips/page/phone/read": "the phone looks at the code; payslips/page/phone/save links it",
  "POST /api/payslips/phone/close": "ends a QR nobody used; it saves nothing",
  "POST /api/payslips/phone/new": "the QR; payslips/page/phone/save links the phone",
  "POST /api/receive/askPhoto": "opens the camera of the person's own phone",
  "POST /api/receive/phonePhoto": "the phone's photo for the computer; receive/read reads it",
  "POST /api/receive/read": "a photo read; receive/save or reading/discard ends it",
  "POST /api/sales/readNotebook": "a photo read; sales/paper or reading/discard ends it",
  "POST /api/secrets/prepare": "asks to confirm who acts; secrets/save saves",
  "POST /api/sell/checkPrices": "only compares the prices; sell/charge charges",
};

// The returns from Google: a GET that signs in or connects Drive or the business Gmail.
const actingReads = [
  "GET /api/backup/drive/callback",
  "GET /api/login/google/callback",
  "GET /api/mail/callback",
];

const publicModules = Object.fromEntries(
  Object.entries(featureModules.publicRoutes).map(([path, { publicRoutes }]) => [
    path,
    { routes: publicRoutes },
  ]),
);
const everyRoute = [...featureRoutes(featureModules.routes), ...featureRoutes(publicModules)];

const isAudited = ({ handlers: [first, second] }: FeatureRoute): boolean =>
  isAuditGuard(isAllowGuard(first) ? second : first);

const namesOf = (routes: FeatureRoute[]): string[] =>
  routes.map(({ method, path }) => `${method} ${path}`).sort();

// The actions without an audit in its place, and the reads with one.
const walk = (routes: FeatureRoute[]): { unaudited: string[]; auditedReads: string[] } => ({
  unaudited: namesOf(routes.filter((route) => !isRead(route.method) && !isAudited(route))),
  auditedReads: namesOf(routes.filter((route) => isRead(route.method) && isAudited(route))),
});

describe("the audit of every route", () => {
  it("RF-AU-01, RF-AU-20: every route that is not GET has its audit, but the steps listed; none listed is left over", () => {
    expect(walk(everyRoute).unaudited).toEqual(Object.keys(steps).sort());
  });

  it("RF-AU-09, ADR-0050 §1: the GETs that do an action keep their audit, and no other GET has one (RF-AU-03)", () => {
    expect(walk(everyRoute).auditedReads).toEqual(actingReads);
  });
});

describe("the walk, on invented routes", () => {
  const done = (): Response => new Response();
  const found = (routes: Hono<AppEnv>) => walk(featureRoutes({ "../invented/routes.ts": { routes } }));

  it("RF-AU-20: it finds an action without audit, or with it anywhere but right after its allow", () => {
    const routes = new Hono<AppEnv>()
      .post("/audited", allow("params.edit"), audit("admin.paramsSaved"), done)
      .post("/public", audit("login.unlocked"), done)
      .post("/forgotten", allow("params.edit"), done)
      .delete("/other-method", allow.signedIn, done)
      .post("/late", allow("params.edit"), async (_, next) => next(), audit("admin.paramsSaved"), done);
    expect(found(routes).unaudited).toEqual([
      "DELETE /api/invented/other-method",
      "POST /api/invented/forgotten",
      "POST /api/invented/late",
    ]);
  });

  it("ADR-0050 §1: it finds a GET that lost its audit", () => {
    const kept = new Hono<AppEnv>().get("/callback", allow.signedIn, audit("backup.driveConnected"), done);
    const lost = new Hono<AppEnv>().get("/callback", allow.signedIn, done);
    expect([found(kept).auditedReads, found(lost).auditedReads]).toEqual([
      ["GET /api/invented/callback"],
      [],
    ]);
  });
});
