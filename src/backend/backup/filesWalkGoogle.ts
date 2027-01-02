// Tests only (RF-CF-32): what goes wrong at the invented Google of the random walk beyond what each Drive does by itself: a list that
// does not show yet the last file or copy that got there, and a Drive that refuses the copies and takes the files.
import type { CopyBench } from "./copyFixtures";
import type { FakeDrive } from "./drive/driveFixtures";

export interface WalkGoogle {
  // The next list, of files or of copies, is an old one.
  old: { isNext: boolean };
  refusing: Set<FakeDrive>;
  // The Drive that does not answer about its full copies.
  silent: Set<FakeDrive>;
}

const withoutLast = async (response: Response): Promise<Response> => {
  const { files } = (await response.json()) as { files: { name: string }[] };
  const last = files.findLastIndex(({ name }) => /\.(?:webp|(?:db|inc)\.gz)$/.test(name));
  return Response.json({ files: files.filter((_, at) => at !== last) });
};

const isListOfFiles = async (url: string, response: Response): Promise<boolean> =>
  url.includes("in+parents") &&
  response.ok &&
  /\.(?:webp|(?:db|inc)\.gz)"/.test(await response.clone().text());

export const walkGoogle = ({ context }: CopyBench): WalkGoogle => {
  const old = { isNext: false };
  const refusing = new Set<FakeDrive>();
  const silent = new Set<FakeDrive>();
  const { fetch } = context.google;
  const isRefused = (init: RequestInit | undefined): boolean => {
    const signed = new Headers(init?.headers).get("authorization");
    const isCopy = /\.(?:db|inc)\.gz/.test(String(init?.body));
    return isCopy && [...refusing].some(({ accessToken }) => signed === `Bearer ${accessToken}`);
  };
  const isSilent = (url: string, init: RequestInit | undefined): boolean => {
    const signed = new Headers(init?.headers).get("authorization");
    const id = /files\/([^/?]+)\?/.exec(url)?.[1] ?? "";
    return [...silent].some(
      ({ accessToken, files }) =>
        signed === `Bearer ${accessToken}` && Boolean(files.get(id)?.name.endsWith(".db.gz")),
    );
  };
  context.google.fetch = async (input, init) => {
    if (isSilent(String(input), init)) return Response.json({}, { status: 500 });
    if (isRefused(init)) return Response.json({}, { status: 403 });
    const response = await fetch(input, init);
    if (!old.isNext || !(await isListOfFiles(String(input), response))) return response;
    old.isNext = false;
    return withoutLast(response);
  };
  return { old, refusing, silent };
};
