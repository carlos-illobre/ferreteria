// The secrets the secrets screen loads (RF-CF-16, ADR-0049 §1 group 2, §3): each with its file in data/secrets/ (the
// name app/secretFiles.ts knows), the env variable an old install still reads it from (§3.6), how a sentence names it
// (a notice, the audit: «… cargó <name>.», in plain words as the screen does) and its maximum length (RNF-30). The Drive token is not here: it comes from connecting Drive (ADR-0048 §3). A new
// secret is one entry; declareSecrets throws at start if one does not close.
export interface SecretDeclaration {
  file: string;
  env: string | null;
  // In a sentence, with its article: «la clave de … de …».
  name: string;
  // What stops working without it (RF-CF-27), to go on a sentence.
  stops: string;
  maxLength: number;
}

const filePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const envPattern = /^[A-Z][A-Z0-9_]*$/;

// Each rule a declaration must meet, with what is wrong when it does not.
const rules: [(declaration: SecretDeclaration) => boolean, string][] = [
  [({ maxLength }) => Number.isInteger(maxLength) && maxLength >= 1, "has no maximum length"],
  [({ file }) => filePattern.test(file), "has a file name that is not lowercase words joined by hyphens"],
  [({ env }) => env === null || envPattern.test(env), "has an env name that is not uppercase"],
  [({ name }) => name.trim() !== "", "has no name"],
];

const problemsOf = (id: string, declaration: SecretDeclaration): string[] =>
  rules.filter(([meets]) => !meets(declaration)).map(([, problem]) => `${id} ${problem}`);

export const declareSecrets = <T extends Record<string, SecretDeclaration>>(declarations: T): T => {
  const entries = Object.entries(declarations);
  const problems = entries.flatMap(([id, declaration]) => problemsOf(id, declaration));
  const files = entries.map(([, { file }]) => file);
  if (new Set(files).size !== files.length) problems.push("two secrets share a file");
  if (problems.length > 0) throw new Error(`The secrets do not close: ${problems.join("; ")}.`);
  return declarations;
};

export const secretCatalog = declareSecrets({
  // RF-LP-02, RF-LP-04: the token that opens and reads the parser requests' issues. A classic token has 40
  // characters and a fine-grained one 93; the rest is room for a longer format.
  githubIssuesToken: {
    file: "github-issues-token",
    env: "GITHUB_ISSUES_TOKEN",
    name: "la clave de GitHub de los pedidos de lectores",
    stops: "no se pueden pedir lectores para planillas nuevas",
    maxLength: 255,
  },
  // ADR-0034 §1: the keys of the AI that may read the photos, one per provider (aiProviders). Only ever loaded from the
  // screen.
  photoGeminiKey: {
    file: "photo-gemini-key",
    env: null,
    name: "la clave de Google de la lectura de fotos",
    stops: "las fotos no se leen y los datos se cargan a mano",
    maxLength: 255,
  },
  photoClaudeKey: {
    file: "photo-claude-key",
    env: null,
    name: "la clave de Anthropic de la lectura de fotos",
    stops: "las fotos no se leen y los datos se cargan a mano",
    maxLength: 255,
  },
  // ADR-0067 §9: the ones of the AI that writes how a new supplier's list is read: each task has its own keys.
  recipeClaudeKey: {
    file: "recipe-claude-key",
    env: null,
    name: "la clave de Anthropic de las listas de proveedores",
    stops: "las planillas con un formato nuevo quedan esperando",
    maxLength: 255,
  },
  recipeGeminiKey: {
    file: "recipe-gemini-key",
    env: null,
    name: "la clave de Google de las listas de proveedores",
    stops: "las planillas con un formato nuevo quedan esperando",
    maxLength: 255,
  },
});

export type SecretId = keyof typeof secretCatalog;

export const secretIds = Object.keys(secretCatalog) as SecretId[];
