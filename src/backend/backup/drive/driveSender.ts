// Requests to Drive v3 with the access token (ADR-0048 §9.3): the token goes only in the Authorization header, never
// in an address; an answer that is not what Drive promises is a refusal. Shared by the client and the upload.
import * as v from "valibot";
import { DriveError } from "./driveError";
import { driveFetch, type DriveCall, type DriveDeps } from "./driveFetch";

export const driveApi = "https://www.googleapis.com/drive/v3";

export const jsonHeaders = { "content-type": "application/json; charset=UTF-8" };

export interface DriveSender {
  deps: DriveDeps;
  send(call: DriveCall): Promise<Response>;
  // The 200 answer, as the schema reads it.
  json<S extends v.GenericSchema>(schema: S, url: string, init?: RequestInit): Promise<v.InferOutput<S>>;
}

// An answer that is not JSON reads as nothing, which no schema takes.
export const jsonOf = (response: Response): Promise<unknown> => response.json().catch(() => null);

export const parsedFromDrive = <S extends v.GenericSchema>(schema: S, value: unknown): v.InferOutput<S> => {
  const result = v.safeParse(schema, value);
  if (!result.success) throw new DriveError("driveRefused");
  return result.output;
};

// Drive's ids are letters, digits, - and _: anything else never reaches a query nor an address.
export const validDriveId = (id: string): string =>
  parsedFromDrive(v.pipe(v.string(), v.regex(/^[\w-]{1,200}$/)), id);

export const filesUrl = (path: string, query: Record<string, string>): string =>
  `${driveApi}/files${path}?${new URLSearchParams(query)}`;

export const driveSender = (deps: DriveDeps, token: string): DriveSender => {
  const authorization = { authorization: `Bearer ${token}` };
  const withToken = (init: RequestInit): RequestInit => ({
    ...init,
    headers: { ...authorization, ...(init.headers as Record<string, string> | undefined) },
  });
  const send = (call: DriveCall): Promise<Response> =>
    driveFetch(deps, {
      ...call,
      init: withToken(call.init),
      retryInit: call.retryInit && withToken(call.retryInit),
    });
  return {
    deps,
    send,
    json: async (schema, url, init = {}) =>
      parsedFromDrive(schema, await jsonOf(await send({ url, init, ok: [200] }))),
  };
};
