// Tests only (ADR-0046, CU-17): Sugerencias with two people: the test's own user, who reviews the reports, and Bruno, who
// sells and only sends them; and what each asks of the server.
import { addSession } from "@backend/app/eventsFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { Report } from "@shared/feedback/types";

let made = 0;

// A capture nobody uploaded before.
export const webp = (size = 64): Uint8Array<ArrayBuffer> => {
  const file = new Uint8Array(size);
  file.set(new TextEncoder().encode(`RIFF0000WEBP${(made += 1)}`));
  return file;
};

export interface Asker {
  get: (path: string) => Promise<Response>;
  post: (action: string, body: unknown, headers?: Record<string, string>) => Promise<Response>;
  upload: (file?: Uint8Array<ArrayBuffer>) => Promise<string>;
  send: (said?: object) => Promise<Report>;
  list: () => Promise<Report[]>;
}

export const askerOf = ({ request }: TestApp, session: Record<string, string> = {}): Asker => {
  const get: Asker["get"] = async (path) => request(path, { headers: session });
  const post: Asker["post"] = async (action, body, headers) =>
    request(`/api/feedback/${action}`, postJson(body, { ...session, ...headers }));
  return {
    get,
    post,
    upload: async (body = webp()) => {
      const headers = { "Content-Type": "image/webp", ...session };
      const response = await request("/api/feedback/shot", { method: "POST", body, headers });
      return ((await response.json()) as { file: string }).file;
    },
    send: async (said = {}) => {
      const report = { kind: "error", message: "El total no cambió", from: "Vender", fromPath: "/sell" };
      return (await (await post("send", { ...report, shots: [], ...said })).json()) as Report;
    },
    list: async () => (await (await get("/api/feedback/feedback")).json()) as Report[],
  };
};

export interface TwoPeople {
  app: TestApp;
  reviewer: Asker;
  bruno: Asker;
  // Somebody else who only sends them.
  carla: Asker;
}

export const twoPeople = async (): Promise<TwoPeople> => {
  const app = await testApp();
  await app.db
    .updateTable("authorized_user")
    .set({ name: "Ana Inventada" })
    .where("id", "=", app.userId)
    .execute();
  await holdOnly(app, ["feedback.manage"]);
  const person = async (id: string, name: string): Promise<Asker> => {
    await addPerson(app, { id, name });
    await holdOnly(app, ["sell.charge"], id);
    return askerOf(app, await addSession(app, "computer", id));
  };
  return {
    app,
    reviewer: askerOf(app),
    bruno: await person("bruno", "Bruno Inventado"),
    carla: await person("carla", "Carla Inventada"),
  };
};

export const codeOf = async (response: Response): Promise<[number, string]> => [
  response.status,
  ((await response.json()) as { code: string }).code,
];
