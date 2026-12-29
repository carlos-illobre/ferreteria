// The table of the mailer module (ADR-0062 §6, ADR-0022 §6) against the database the app's migrator leaves.
import { expect, it } from "vitest";
import type { MailerTables } from "@modules/mailer/server/tables";
import { columnKinds, type ColumnKinds } from "../columnKinds";

const expected: ColumnKinds<MailerTables> = {
  mail: {
    ...{ id: "text", use_id: "text", target_id: "text null", to_address: "text", subject: "text" },
    ...{ attachment_name: "text null", asked_by: "text", asked_at: "text", state: "text" },
    ...{ failure: "text null", ended_at: "text null" },
  },
};

it("ADR-0022 §6: the table of the mails matches the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
