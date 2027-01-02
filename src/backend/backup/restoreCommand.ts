// The app's restore command (RF-CF-14, ADR-0048 §12), APP_RESTORE_COMMAND in deploy/app.conf: what
// deploy/backup-restore.sh runs inside the container, by SSH only; the screen has its own way (§20). It answers in plain
// words on the terminal and with its exit status: 0 done, 1 refused or failed (nothing was touched), 2 not an order.
// A Drive error says it as the copies say it; anything else, the server's log has the detail. Preproduction has no
// Drive (ADR-0057 §5): what needs it says to bring the copy from production with `bajar`.
import { backupReasons } from "@shared/backup/backupReasons";
import { restoreTargetOf } from "./copyTarget";
import { downloadCopy } from "./downloadCopy";
import { DriveError } from "./drive/driveError";
import { drillRestore } from "./drillRestore";
import { prepareRestore } from "./prepareRestore";
import { copyLines } from "./restoreCopies";
import { restoreOrderOf, restoreUsage, usesDrive, type RestoreOrder } from "./restoreOrder";
import { wholeDirOf } from "./wholeCopy";
import { driveCopiesOf, refuse, type RestoreContext, type RestoreRun } from "./restoreRun";

const list = async (run: RestoreRun): Promise<boolean> => {
  const { copies } = await driveCopiesOf(run);
  const { app, environment } = run.target;
  run.print(`Copias de ${app} en ${environment} en Google Drive, de la más nueva a la más vieja:`);
  for (const line of copyLines(copies)) run.print(line);
  return true;
};

const withoutDrive =
  "Preproducción no tiene Google Drive: bajá la copia en producción con «backup-restore.sh bajar <copia> <carpeta>» y traela acá con «probar-archivo» o «desde-archivo».";

const isWithoutDrive = (run: RestoreRun, order: RestoreOrder): boolean =>
  run.target.installation === "preproduccion" && usesDrive(order);

const runOrder = async (run: RestoreRun, order: RestoreOrder): Promise<boolean> => {
  if (isWithoutDrive(run, order)) return refuse(run, withoutDrive);
  if (order.order === "list") return list(run);
  if (order.order === "drill") return drillRestore(run, order.source);
  if (order.order === "download") return downloadCopy(run, order);
  return prepareRestore(run, order);
};

const failed = (run: RestoreRun, error: unknown): false => {
  if (error instanceof DriveError) return refuse(run, backupReasons[error.reason].text({}));
  console.error("The restore command failed:", error);
  return refuse(run, "No se pudo terminar: el detalle quedó en el registro de arriba. No se tocó nada.");
};

export const restoreCommand = async (args: readonly string[], context: RestoreContext): Promise<number> => {
  const order = restoreOrderOf(args);
  if (!order) {
    context.print(restoreUsage);
    return 2;
  }
  const target = restoreTargetOf(context.env);
  if (!target) {
    context.print(
      "Las copias no están configuradas en este servidor: falta BACKUP_APP o BACKUP_ENVIRONMENT.",
    );
    return 1;
  }
  const run = { ...context, target, wholeDir: wholeDirOf(context.filesDir, "terminal") };
  const isDone = await runOrder(run, order).catch((error: unknown) => failed(run, error));
  return isDone ? 0 : 1;
};
