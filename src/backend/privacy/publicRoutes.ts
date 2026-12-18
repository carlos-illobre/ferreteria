// GET /api/privacy/contact without a session (RF-US-13, ADR-0031 §10): the email Privacidad gives to ask for one's
// data. It comes from the server's env (CONTACT_EMAIL), never from the repository, which is public.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import type { PrivacyContact } from "@shared/privacy/types";

const contactOf = (): PrivacyContact => ({ email: process.env["CONTACT_EMAIL"]?.trim() || null });

export const publicRoutes = new Hono<AppEnv>().get("/contact", (c) => c.json(contactOf()));
