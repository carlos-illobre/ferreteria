// The environment a server copies for (ADR-0048 §2, capa 2): the installer passes it as BACKUP_ENVIRONMENT. It names
// the folder in Drive and picks the initial values of the settings (§8); without it the copies are not configured.
export const backupEnvironments = ["produccion", "pruebas"] as const;

export type BackupEnvironment = (typeof backupEnvironments)[number];

// The environment BACKUP_ENVIRONMENT names, or null when it is missing or is not one of them.
export const backupEnvironmentOf = (value: string | undefined): BackupEnvironment | null =>
  backupEnvironments.find((environment) => environment === value) ?? null;
