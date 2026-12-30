// RF-CF-27, ADR-0049 §3.7: when a token expires, as GitHub tells it in the header of its answers
// («2027-12-29 15:04:05 UTC»); null without it (a token that does not expire) or if nobody can read it.
const header = "github-authentication-token-expiration";
const told = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} (?:UTC|[+-]\d{4})$/;

// As an ISO instant.
const isoOf = (text: string): string =>
  text
    .replace(" ", "T")
    .replace(" UTC", "Z")
    .replace(/ (.{3})(..)$/, "$1:$2");

export const githubExpiry = ({ headers }: Response): string | null => {
  const text = headers.get(header) ?? "";
  if (!told.test(text)) return null;
  const at = new Date(isoOf(text));
  return Number.isNaN(at.getTime()) ? null : at.toISOString();
};
