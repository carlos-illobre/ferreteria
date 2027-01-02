// RF-CF-16, ADR-0049 §3, RNF-30: the secrets of the screen, each with its file, its env fallback and a maximum length;
// a declaration that does not close stops the start.
import { describe, expect, it } from "vitest";
import { declareSecrets, type SecretDeclaration, secretCatalog, secretIds } from "./secretCatalog";

const github: SecretDeclaration = {
  file: "github-issues-token",
  env: "GITHUB_ISSUES_TOKEN",
  name: "la clave de GitHub de los pedidos de lectores",
  stops: "no se pueden pedir lectores para planillas nuevas",
  maxLength: 255,
};

describe("secretCatalog", () => {
  it("RF-CF-16: the GitHub token, in its file and with its env fallback (§3.6)", () => {
    expect(secretIds).toEqual([
      ...["githubIssuesToken", "photoGeminiKey", "photoClaudeKey"],
      ...["recipeClaudeKey", "recipeGeminiKey"],
    ]);
    expect(secretCatalog.githubIssuesToken).toEqual(github);
  });

  it("ADR-0034 §2: the keys of the AI come only from the screen, never from env", () => {
    expect(secretCatalog.photoGeminiKey).toMatchObject({ file: "photo-gemini-key", env: null });
    expect(secretCatalog.photoClaudeKey).toMatchObject({ file: "photo-claude-key", env: null });
  });

  it("ADR-0048 §3: the Drive token is not loaded from this screen", () => {
    expect(Object.values(secretCatalog).map(({ file }) => file)).not.toContain("drive-token");
  });

  it.each([
    ["without a maximum length", { ...github, maxLength: undefined }, "has no maximum length"],
    ["with a maximum length of 0", { ...github, maxLength: 0 }, "has no maximum length"],
    ["with a fractional maximum length", { ...github, maxLength: 1.5 }, "has no maximum length"],
    ["with a file name that is a path", { ...github, file: "../env" }, "file name"],
    ["with a lowercase env name", { ...github, env: "github_token" }, "env name"],
    ["without a name", { ...github, name: " " }, "has no name"],
  ])("RNF-30: a secret %s does not pass", (_, declaration, problem) => {
    expect(() => declareSecrets({ one: declaration as SecretDeclaration })).toThrow(problem);
  });

  it("ADR-0049 §3.2: two secrets never share a file", () => {
    expect(() => declareSecrets({ one: github, other: { ...github, env: null } })).toThrow("share a file");
  });

  it("ADR-0049 §3.6: a secret may have no env fallback", () => {
    const declared = { one: { ...github, env: null } };
    expect(declareSecrets(declared)).toBe(declared);
  });
});
