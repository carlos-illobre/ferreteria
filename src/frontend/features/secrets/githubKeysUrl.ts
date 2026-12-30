// RF-CF-27: GitHub's page of the person's fine-grained keys, and the one to create another with what this application
// needs already filled in: its name, the project's owner, a year and writing issues. The project itself cannot be put
// in the address: the person chooses it (GitHub's documentation, «Pre-filling fine-grained personal access token
// details using URL parameters»).
export const githubKeysUrl = "https://github.com/settings/personal-access-tokens";

export const newKeyUrl = (repo: string | null): string => {
  const asked = new URLSearchParams({ name: "ferrebress-issues", expires_in: "365", issues: "write" });
  if (repo) asked.set("target_name", repo.replace(/\/.*/, ""));
  return `${githubKeysUrl}/new?${asked}`;
};
