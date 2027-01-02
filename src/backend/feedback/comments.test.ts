// RF-EM-05, RF-EM-08: the conversation under a report, and what is new in it for each person, on the real server.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { newId } from "@backend/app/newId";
import { securityLimits } from "@shared/security/securityLimits";
import { textLimits } from "@shared/bounds/textLimits";
import type { Report } from "@shared/feedback/types";
import { codeOf, twoPeople, type Asker } from "./feedbackFixtures";

const comment = async (who: Asker, reportId: string, text: string): Promise<Report> =>
  (await (await who.post("comment", { reportId, text })).json()) as Report;

describe("the comments of a report (RF-EM-05)", () => {
  it("RF-EM-05: who, when and what, oldest first, written by anyone who sees it", async () => {
    const { app, reviewer, bruno } = await twoPeople();
    const { id } = await bruno.send();
    await comment(reviewer, id, "  ¿Con qué medio de pago?  ");
    app.setNow("2026-12-16T16:30:00.000Z");
    const answered = await comment(bruno, id, "Con <b>Mercado Pago</b>");
    expect(answered.comments).toEqual([
      {
        ...{
          id: expect.any(String),
          who: "Ana Inventada",
          when: "Hoy, 12:00",
          text: "¿Con qué medio de pago?",
        },
        ...{ isMine: false, isEdited: false },
      },
      {
        ...{
          id: expect.any(String),
          who: "Bruno Inventado",
          when: "Hoy, 13:30",
          text: "Con <b>Mercado Pago</b>",
        },
        ...{ isMine: true, isEdited: false },
      },
    ]);
    expect((await reviewer.list())[0]?.comments.map(({ isMine }) => isMine)).toEqual([true, false]);
  });

  it("RF-EM-05: its author corrects it, and it says so; the same words again change nothing", async () => {
    const { bruno } = await twoPeople();
    const { id } = await bruno.send();
    const [first] = (await comment(bruno, id, "Pasó dos vezes")).comments;
    const correct = async (text: string) =>
      (await (await bruno.post("editComment", { commentId: first?.id, text })).json()) as Report;
    expect((await correct("Pasó dos vezes")).comments).toMatchObject([{ isEdited: false }]);
    expect((await correct("Pasó dos veces")).comments).toMatchObject([
      { text: "Pasó dos veces", isEdited: true },
    ]);
  });

  it("RF-EM-05: its author deletes it; deleted already, it says it is no longer there", async () => {
    const { bruno } = await twoPeople();
    const { id } = await bruno.send();
    const [first] = (await comment(bruno, id, "Nada, ya anda")).comments;
    const body = { commentId: first?.id };
    expect(((await (await bruno.post("deleteComment", body)).json()) as Report).comments).toEqual([]);
    expect(await codeOf(await bruno.post("deleteComment", body))).toEqual([404, "comment_not_found"]);
  });

  it.each([
    ["an empty one", "   "],
    ["one too long", "x".repeat(textLimits.reportComment + 1)],
  ])("RF-EM-05, RNF-30: %s is refused", async (_, text) => {
    const { bruno } = await twoPeople();
    const { id } = await bruno.send();
    expect(await codeOf(await bruno.post("comment", { reportId: id, text }))).toEqual([400, "invalid_value"]);
  });

  it("RF-EM-05: a report that is not there takes none", async () => {
    const { bruno } = await twoPeople();
    expect(await codeOf(await bruno.post("comment", { reportId: "nope", text: "Hola" }))).toEqual([
      404,
      "report_not_found",
    ]);
  });

  it("RF-EM-05, RNF-30: a report takes so many and no more", async () => {
    const { app, bruno } = await twoPeople();
    const { id } = await bruno.send();
    const rows = Array.from({ length: securityLimits.commentsPerReport - 1 }, (_, n) => ({
      ...{ id: newId(new Date()), report_id: id, user_id: "bruno", text: String(n), turn: 0 },
      ...{ created_at: "2026-12-16T15:00:00.000Z", edited_at: null },
    }));
    await app.db.insertInto("feedback_comment").values(rows).execute();
    expect((await bruno.post("comment", { reportId: id, text: "La última" })).status).toBe(200);
    expect(await codeOf(await bruno.post("comment", { reportId: id, text: "Otra" }))).toEqual([
      409,
      "too_many_comments",
    ]);
  });

  it("ADR-0028 §6: sent twice with the same Idempotency-Key, it is written once", async () => {
    const { bruno } = await twoPeople();
    const { id } = await bruno.send();
    const key = { "Idempotency-Key": "one-comment" };
    for (let n = 0; n < 2; n += 1) await bruno.post("comment", { reportId: id, text: "Una vez" }, key);
    expect((await bruno.list())[0]?.comments).toHaveLength(1);
  });

  it("RF-AU-05, RF-AU-14: each leaves its entry, about the report, without what it says", async () => {
    const { app, bruno } = await twoPeople();
    const { id } = await bruno.send();
    const [first] = (await comment(bruno, id, "Lo dijo Cliente Inventado")).comments;
    await bruno.post("editComment", { commentId: first?.id, text: "Lo dijo otro Inventado" });
    await bruno.post("deleteComment", { commentId: first?.id });
    const entries = (await entriesOf(app.db)).slice(1);
    const targets = [{ kind: "feedback", id, name: "Sugerencia" }];
    expect(entries).toMatchObject([
      { type: "feedback.commented", targets, changes: [{ kind: "insert" }] },
      { type: "feedback.commentEdited", targets, changes: [{ fields: { text: { changed: true } } }] },
      { type: "feedback.commentDeleted", targets, changes: [{ kind: "delete" }] },
    ]);
    expect(JSON.stringify(entries)).not.toContain("Inventado");
  });
});

describe("what is new for each person (RF-EM-08)", () => {
  const isNew = async (who: Asker): Promise<boolean | undefined> => (await who.list())[0]?.hasNews;

  it("RF-EM-08: somebody else's comment is new until they open the report; their own never is", async () => {
    const { reviewer, bruno } = await twoPeople();
    const { id } = await bruno.send();
    expect([await isNew(reviewer), await isNew(bruno)]).toEqual([false, false]);
    await comment(reviewer, id, "¿Cuándo?");
    expect([await isNew(reviewer), await isNew(bruno)]).toEqual([false, true]);
    const seen = (await (await bruno.post("seen", { reportId: id })).json()) as Report;
    expect([seen.hasNews, seen.comments.length, await isNew(bruno)]).toEqual([false, 1, false]);
    await comment(reviewer, id, "¿Seguís ahí?");
    expect(await isNew(bruno)).toBe(true);
  });

  it("RF-EM-08: whoever answers saw what was there; a comment after one deleted is new too", async () => {
    const { reviewer, bruno } = await twoPeople();
    const { id } = await bruno.send();
    const [first] = (await comment(reviewer, id, "Me equivoqué")).comments;
    await comment(bruno, id, "¿Qué?");
    expect(await isNew(bruno)).toBe(false);
    await reviewer.post("deleteComment", { commentId: first?.id });
    await comment(reviewer, id, "Era para otro");
    expect(await isNew(bruno)).toBe(true);
  });

  it("RF-EM-08: an edit by somebody else is new as well, for everybody but them", async () => {
    const { reviewer, bruno } = await twoPeople();
    const { id } = await bruno.send();
    await reviewer.post("edit", { reportId: id, version: 0, kind: "idea", message: "Mejor así", shots: [] });
    expect([await isNew(reviewer), await isNew(bruno)]).toEqual([false, true]);
  });
});
