// At start (RF-CF-16, ADR-0049 §3.2, S3 SRV-9): a write of a secret cut by a stop leaves its temporary, with the
// value inside, in data/secrets/; nothing writes there before serving, so whatever temporary is there now goes.
// RF-CF-27: once the server listens, whether the GitHub key is about to expire.
import { checkSecretExpiry } from "@backend/app/checkSecretExpiry";
import type { AfterListen, StartContext } from "@backend/app/featureModules";
import { forgetCutWrites, secretsDirOf } from "@backend/app/secretFiles";

export const onStart = async (start: StartContext): Promise<AfterListen> => {
  await forgetCutWrites(secretsDirOf(start.filesDir));
  return () => checkSecretExpiry(start);
};
