// Tests only (ADR-0048 §17): a list of a Google Drive that does not show yet one of its files, which is there when asked for by its id.
import type { CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";

// Until what it returns is called.
export const hideFromLists = ({ context }: CopyBench, file: FakeDriveFile): (() => void) => {
  const { fetch } = context.google;
  context.google.fetch = (input, init) => {
    file.trashed = String(input).includes("in+parents");
    return fetch(input, init).finally(() => (file.trashed = false));
  };
  return () => (context.google.fetch = fetch);
};
