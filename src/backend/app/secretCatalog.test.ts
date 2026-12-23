// ADR-0049 §3.2 and §3.6: every secret of the secrets screen is a file app/secretFiles.ts knows, falling back to the
// same env variable the catalogue names, so the screen and the folder never drift apart.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { secretCatalog } from "@shared/secrets/secretCatalog";
import { readSecret, type SecretName, writeSecret } from "./secretFiles";

it.each(Object.entries(secretCatalog))(
  "ADR-0049 §3.6: %s is a known file with its env fallback",
  async (_, declared) => {
    const dir = join(mkdtempSync(join(tmpdir(), "secret-catalog-")), "secrets");
    const name = declared.file as SecretName;
    const env = declared.env === null ? {} : { [declared.env]: "valor-de-env-inventado" };
    expect(await readSecret(dir, name, env)).toBe(
      declared.env === null ? undefined : "valor-de-env-inventado",
    );
    await writeSecret(dir, name, "valor-inventado");
    expect(await readSecret(dir, name, env)).toBe("valor-inventado");
  },
);
