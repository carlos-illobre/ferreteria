// GET /api/privacy/contact without a session (RF-US-13, ADR-0031 §10): the email Privacidad gives to ask for one's
// data. And whether the photos of documents go to an AI now, and with which kind of account (ADR-0034 §7).
// The email is a public setting of Administración (ADR-0049 §4), never in the repository, which is public.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { publicSetting } from "@backend/app/publicSetting";
import { aiUse } from "@backend/reading/aiInUse";
import type { PrivacyContact } from "@shared/privacy/types";

export const publicRoutes = new Hono<AppEnv>().get("/contact", async (c) => {
  const contact: PrivacyContact = {
    email: await publicSetting(c.var.db, "contactEmail"),
    ai: await aiUse(c.var),
  };
  return c.json(contact);
});
