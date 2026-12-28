// S11 NEW-13: an action done by one person never goes with the session of another who came in later on the same browser,
// whichever of the two it is; nothing is done and its key stays free for whoever did it.
import { expect, it } from "vitest";
import { accountHeader } from "@modules/request-guard/shared/protocol";
import { nobodysAccount } from "@shared/login/nobodysAccount";
import { accountMark } from "@shared/login/accountMark";
import { testApp } from "./testApp";

const PATH = "/api/settings/preferences";
const body = JSON.stringify({ isMotionOn: false, palette: "steel", colorMode: "dark" });

it("S11 NEW-13: refused with another account's mark, or nobody's; its own goes on with the same key, and so does one that says nothing", async () => {
  const app = await testApp();
  const { email } = await app.db
    .selectFrom("authorized_user")
    .select("email")
    .where("id", "=", app.userId)
    .executeTakeFirstOrThrow();
  const send = (who?: string): Promise<Response> =>
    app.request(PATH, {
      method: "POST",
      body,
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": "one-key",
        ...(who === undefined ? {} : { [accountHeader]: who }),
      },
    });
  for (const who of [accountMark("usuario9@ejemplo.com"), nobodysAccount]) {
    const refused = await send(who);
    expect([refused.status, await refused.json()]).toMatchObject([409, { code: "account_changed" }]);
  }
  expect(await (await app.request(PATH)).json()).toBeNull();
  expect((await send(accountMark(email))).status).toBe(200);
  expect((await send()).status).toBe(200);
});
