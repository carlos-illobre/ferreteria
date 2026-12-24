// At start (RF-CF-16, ADR-0049 §3.2, S3 SRV-9): a write of a secret cut by a stop leaves its temporary, with the
// value inside, in data/secrets/; nothing writes there before serving, so whatever temporary is there now goes.
import type { StartContext } from "@backend/app/featureModules";
import { forgetCutWrites, secretsDirOf } from "@backend/app/secretFiles";

export const onStart = async ({ filesDir }: StartContext): Promise<void> => {
  await forgetCutWrites(secretsDirOf(filesDir));
};
