// Drive for one operation of the copies (ADR-0048 §1, §3.3 and §9.3): the access token comes from the refresh token
// of data/secrets/drive-token (saved as it is when Drive is connected) with the sign-in's Google client of the
// server's env, and lives only in memory, in the client it returns. Without the client or the token, Drive is not
// connected.
import * as v from "valibot";
import { readSecret, type SecretName } from "@backend/app/secretFiles";
import { DriveError } from "./driveError";
import { jsonOf, parsedFromDrive } from "./driveSender";
import { driveFetch, type DriveDeps } from "./driveFetch";
import { driveClient, type DriveClient } from "./driveClient";

const tokenUrl = "https://oauth2.googleapis.com/token";

const tokenSchema = v.object({ access_token: v.pipe(v.string(), v.minLength(1)) });

export interface OpenDrive extends DriveDeps {
  env: Record<string, string | undefined>;
  secretsDir: string;
  // Which Drive, by the file of its token (ADR-0048 §16); none, the first.
  token?: SecretName;
}

const accessTokenOf = async (deps: DriveDeps, body: URLSearchParams): Promise<string> => {
  const response = await driveFetch(deps, { url: tokenUrl, init: { method: "POST", body }, ok: [200] });
  return parsedFromDrive(tokenSchema, await jsonOf(response)).access_token;
};

export const openDrive = async ({
  env,
  secretsDir,
  token = "drive-token",
  ...deps
}: OpenDrive): Promise<DriveClient> => {
  const clientId = env["GOOGLE_CLIENT_ID"];
  const clientSecret = env["GOOGLE_CLIENT_SECRET"];
  const refreshToken = await readSecret(secretsDir, token, env);
  if (!clientId || !clientSecret || !refreshToken) throw new DriveError("notConnected");
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  return driveClient({ ...deps, token: await accessTokenOf(deps, body) });
};
