// Tests only (ADR-0062, RF-CR-03): an invented Gmail that answers as asked and keeps what it got, and the module's table on its own. Nothing here
// reaches Google. Every address, key and token is made up.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import type { MailUse } from "../shared/types";
import { up } from "../migrations/202612311200_mailer_mail";
import type { MailOrder, MailSender } from "./sendMail";
import type { MailerTables } from "./tables";

export const madeUpAccount = {
  address: "negocio@ejemplo.com",
  refreshToken: "refresco-de-prueba",
  client: { id: "cliente-de-prueba.apps.googleusercontent.com", secret: "secreto-de-prueba" },
};
export const madeUpAccess = "acceso-de-prueba";

// What each of the two requests answers: a response, or no answer.
export interface GmailAnswers {
  token?: () => Response | Promise<Response>;
  send?: () => Response | Promise<Response>;
}

export interface FakeGmail {
  fetch: typeof fetch;
  // The messages handed over, and every address asked.
  messages: string[];
  asked: string[];
  tokenBodies: string[];
}

export const noAnswer = (): Promise<Response> => Promise.reject(new TypeError("fetch failed"));

const given = (
  answer: (() => Response | Promise<Response>) | undefined,
  usual: object,
): Response | Promise<Response> => (answer ? answer() : Response.json(usual));

export const fakeGmail = ({ token, send }: GmailAnswers = {}): FakeGmail => {
  const gmail: FakeGmail = {
    ...{ messages: [], asked: [], tokenBodies: [] },
    fetch: async (input, init) => {
      const url = String(input);
      gmail.asked.push(url);
      const isToken = url === "https://oauth2.googleapis.com/token";
      (isToken ? gmail.tokenBodies : gmail.messages).push(String(init?.body));
      return isToken
        ? given(token, { access_token: madeUpAccess, expires_in: 3599 })
        : given(send, { id: "mensaje-de-prueba", labelIds: ["SENT"] });
    },
  };
  return gmail;
};

export const noteUse: MailUse<{ title: string }> = {
  id: "note",
  name: "Una nota",
  permission: "notes.send",
  subject: ({ title }) => `Nota: ${title}`,
  text: ({ title }) => `Te mandamos «${title}».\nSaludos.`,
  attachment: "pdf",
};

export const aPdf = {
  name: "Nota de prueba",
  type: "application/pdf",
  bytes: Buffer.from("%PDF-1.7 é"),
} as const;

export const noteOrder = (
  changes: Partial<MailOrder<{ title: string }>> = {},
): MailOrder<{ title: string }> => ({
  ...{ use: noteUse, params: { title: "Año nuevo" }, to: "usuario1@ejemplo.com", targetId: "n1" },
  ...{ attachment: aPdf, askedBy: "user-ana", ...changes },
});

export const mailerTestDb = async (): Promise<Kysely<MailerTables>> => {
  const db = new Kysely<MailerTables>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
  await up(db as Kysely<unknown>, sql`strict`);
  return db;
};

export interface MailBench {
  sender: MailSender;
  setNow: (instant: string) => void;
}

export const mailBench = async (gmail: FakeGmail, changes: Partial<MailSender> = {}): Promise<MailBench> => {
  let now = "2026-12-16T15:00:00.000Z";
  let made = 0;
  const sender: MailSender = {
    db: await mailerTestDb(),
    fetch: gmail.fetch,
    clock: () => new Date(now),
    newId: () => `m${String((made += 1)).padStart(3, "0")}`,
    dayStart: (at) => new Date(`${at.toISOString().slice(0, 10)}T00:00:00.000Z`),
    limits: { mailsPerDay: 3, seconds: 20, attachmentBytes: 100 },
    ...{ canSend: true, account: madeUpAccount, ...changes },
  };
  return { sender, setNow: (instant) => (now = instant) };
};

export interface ReadPart {
  headers: Record<string, string>;
  body: Buffer;
}

const headersOf = (text: string): Record<string, string> =>
  Object.fromEntries(
    text
      .replace(/\r\n /g, " ")
      .split("\r\n")
      .map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 2)]),
  );

const partOf = (text: string): ReadPart => {
  const cut = text.indexOf("\r\n\r\n");
  return { headers: headersOf(text.slice(0, cut)), body: Buffer.from(text.slice(cut + 4), "base64") };
};

const partsIn = (text: string, boundary: string): string[] =>
  text
    .split(`--${boundary}`)
    .slice(1, -1)
    .map((part) => part.slice(2));

// The plain text and the HTML come together in one part.
const textsOf = (part: string): ReadPart[] => {
  const inside = /^Content-Type: multipart\/alternative; boundary="([^"]+)"/.exec(part)?.[1];
  return inside ? partsIn(part, inside).map(partOf) : [partOf(part)];
};

// A message read back as a mail program does: its headers, decoded, and its parts: the plain text, the HTML and the attachment.
export const readMessage = (message: string): { headers: Record<string, string>; parts: ReadPart[] } => {
  const whole = partOf(message);
  const boundary = String(whole.headers["Content-Type"]).replace(/^.*boundary="|"$/g, "");
  // Without an attachment, the two texts are the whole message.
  const isOnlyText = String(whole.headers["Content-Type"]).startsWith("multipart/alternative");
  const parts = isOnlyText
    ? partsIn(message, boundary).map(partOf)
    : partsIn(message, boundary).flatMap(textsOf);
  const decoded = (name: string): string =>
    String(whole.headers[name]).replace(/=\?UTF-8\?B\?([^?]*)\?=( (?==\?))?/g, (_, word: string) =>
      Buffer.from(word, "base64").toString(),
    );
  return { headers: { ...whole.headers, From: decoded("From"), Subject: decoded("Subject") }, parts };
};
