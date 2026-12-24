// The environment of an installation and its copies (ADR-0048 §2 capa 2, ADR-0057 §1 and §5, RF-CF-11, RF-CF-23,
// RF-CF-24): the installer passes it as BACKUP_ENVIRONMENT. Production and tests copy: it names their folder in Drive
// and picks the initial values of the settings (§8). Preproduction makes no copies and restores production's. Without
// one of them the copies are not configured.
export const installEnvironments = ["produccion", "pruebas", "preproduccion"] as const;

export type InstallEnvironment = (typeof installEnvironments)[number];

// The environments that copy: the only ones a folder, a mark or a copy's name may say.
export const backupEnvironments = ["produccion", "pruebas"] as const;

export type BackupEnvironment = (typeof backupEnvironments)[number];

// The installation BACKUP_ENVIRONMENT names, or null when it is missing or is not one of them.
export const installEnvironmentOf = (value: string | undefined): InstallEnvironment | null =>
  installEnvironments.find((environment) => environment === value) ?? null;

// RF-CF-21 (S7 SRV-1): empty, missing or misspelt. It is never taken for production nor for any other: no copies, no
// restore, nothing sent outside at start, the server's log says it and so does the account's answer.
export const isUnknownInstallation = (value: string | undefined): boolean =>
  installEnvironmentOf(value) === null;

// RF-CF-21 RF-CF-23: preproduction makes no copies and every screen shows its band.
export const isPreproduction = (value: string | undefined): boolean =>
  installEnvironmentOf(value) === "preproduccion";

// The environment BACKUP_ENVIRONMENT names when it copies, or null.
export const backupEnvironmentOf = (value: string | undefined): BackupEnvironment | null =>
  backupEnvironments.find((environment) => environment === value) ?? null;

// Whose copies an installation restores: preproduction, production's; every other, its own.
export const restoredEnvironmentOf = (installation: InstallEnvironment): BackupEnvironment =>
  installation === "preproduccion" ? "produccion" : installation;
