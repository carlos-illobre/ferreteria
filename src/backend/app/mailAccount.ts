// The business Gmail as the server keeps it (ADR-0062 §2, RF-CR-01, RF-CR-05): the id of its own Google project in the settings, the project's secret and the
// permission to send in data/secrets/, apart from Google Drive's and never in a copy. The mailbox goes in the same file as its permission, so one is never
// there without the other. Nothing here is logged nor answered but the mailbox, and that only to who holds secrets.manage.
import type { Kysely } from "kysely";
import * as v from "valibot";
import type { MailAccount } from "@modules/mailer/server/mailHost";
import { installEnvironmentOf } from "@shared/backup/backupEnvironment";
import type { Database } from "@backend/db/schema";
import { publicSetting } from "./publicSetting";
import { deleteSecret, readSecret, secretFile, secretsDirOf, writeSecret } from "./secretFiles";

export interface MailPlace {
  db: Kysely<Database>;
  filesDir: string;
}

const environment = (): ReturnType<typeof installEnvironmentOf> =>
  installEnvironmentOf(process.env["BACKUP_ENVIRONMENT"]);

const isProduction = (): boolean => environment() === "produccion";

// On a server, as the installer leaves it: only its Quadlet sets the socket. Development and the automatic tests say they are «pruebas» and listen on a port.
const isInstalled = (): boolean => Boolean(process.env["LISTEN_SOCKET"]);

// RF-CR-12: only production and the test installation send, and only on a server. Any other value, or none, does not.
const canSend = (): boolean => isInstalled() && (isProduction() || environment() === "pruebas");

// ADR-0062 §2: with one project shared by mistake, giving a permission back would cut production's mail too.
const givesBack = (): boolean => canSend() && isProduction();

// Preproduction, and an installation that does not know which it is, connect no Gmail (RF-CF-21, RF-CF-23).
const isClosed = (): boolean => environment() === null || environment() === "preproduccion";

const client = async ({ db, filesDir }: MailPlace): Promise<MailAccount["client"] | null> => {
  const id = await publicSetting(db, "gmailClientId");
  const secret = await readSecret(secretsDirOf(filesDir), "mail-client-secret", {});
  return id && secret ? { id, secret } : null;
};

// since: when it was connected (ISO).
const mailboxSchema = v.object({
  address: v.string(),
  refreshToken: v.string(),
  since: v.pipe(v.string(), v.isoTimestamp()),
});

export type ConnectedMail = MailAccount & { since: string };
export type Mailbox = v.InferOutput<typeof mailboxSchema>;

// One that cannot be read is no mailbox: it has to be connected again.
const mailbox = async (filesDir: string): Promise<Mailbox | null> => {
  const file = await secretFile(secretsDirOf(filesDir), "mail-token");
  const kept = v.safeParse(v.pipe(v.string(), v.parseJson(), mailboxSchema), file?.value);
  return kept.success ? kept.output : null;
};

const keep = (filesDir: string, { address, refreshToken, since }: Mailbox): Promise<void> =>
  writeSecret(secretsDirOf(filesDir), "mail-token", JSON.stringify({ address, refreshToken, since }));

// Only the one meant: another may have been connected meanwhile.
const forget = async (filesDir: string, refreshToken: string): Promise<void> => {
  if ((await mailbox(filesDir))?.refreshToken !== refreshToken) return;
  await deleteSecret(secretsDirOf(filesDir), "mail-token");
};

// Whole, or null: without the project's keys the permission is good for nothing.
const read = async (place: MailPlace): Promise<ConnectedMail | null> => {
  const box = await mailbox(place.filesDir);
  const keys = await client(place);
  return box && keys ? { ...box, client: keys } : null;
};

// RF-CR-13: whether a use may offer to send: where nothing is sent for real, always (RF-CR-12).
const isReady = async (place: MailPlace): Promise<boolean> => !canSend() || (await read(place)) !== null;

export const mailAccount = {
  ...{ isProduction, canSend, givesBack, isClosed, isReady },
  ...{ client, mailbox, keep, forget, read },
};
