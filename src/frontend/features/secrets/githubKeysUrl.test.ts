// RF-CF-27: the page to create a key opens with a year, writing issues and nothing else, for the project's owner.
import { expect, it } from "vitest";
import { newKeyUrl } from "./githubKeysUrl";

it.each([
  ["dueno/pedidos", "&target_name=dueno"],
  [null, ""],
])("RF-CF-27: for the project %s", (repo, owner) => {
  expect(newKeyUrl(repo)).toBe(
    `https://github.com/settings/personal-access-tokens/new?name=ferrebress-issues&expires_in=365&issues=write${owner}`,
  );
});
