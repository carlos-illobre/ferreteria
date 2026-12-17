// Tests only (ADR-0046): the init of a POST with a JSON body, for testApp's request(); headers add or override.
export const postJson = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...headers },
});
